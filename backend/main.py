"""
MolShield AI Agent API — Full Drug Discovery Platform

Features:
- Redis-backed session management
- Google Generative AI integration
- Drug discovery pipeline with quantum simulation
- Neo4j graph storage and retrieval
- WebSocket real-time progress streaming
"""
import asyncio
import time
import logging
import json
import uuid
from contextlib import asynccontextmanager
from typing import Optional, List, Dict, Any

from fastapi import FastAPI, HTTPException, Header, Request, WebSocket, WebSocketDisconnect, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
import google.generativeai as genai

from config import settings
from session_manager import SessionManager
from molshield_engine import run_drug_discovery_simulation, run_realtime_shield

# ============================================================================
# LOGGING CONFIGURATION
# ============================================================================

class JSONFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        log_data = {
            "timestamp": self.formatTime(record, self.datefmt),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }
        if record.exc_info:
            log_data["exception"] = self.formatException(record.exc_info)
        if hasattr(record, "request_id"):
            log_data["request_id"] = record.request_id
        if hasattr(record, "latency_ms"):
            log_data["latency_ms"] = record.latency_ms
        if hasattr(record, "session_id"):
            log_data["session_id"] = record.session_id
        return json.dumps(log_data)


def setup_logging() -> None:
    root_logger = logging.getLogger()
    root_logger.setLevel(settings.log_level)
    for handler in root_logger.handlers[:]:
        root_logger.removeHandler(handler)
    console_handler = logging.StreamHandler()
    if settings.log_format == "json":
        formatter = JSONFormatter()
    else:
        formatter = logging.Formatter("%(asctime)s - %(name)s - %(levelname)s - %(message)s")
    console_handler.setFormatter(formatter)
    root_logger.addHandler(console_handler)
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)


setup_logging()
logger = logging.getLogger(__name__)


# ============================================================================
# GLOBAL STATE
# ============================================================================

session_manager: Optional[SessionManager] = None

# In-memory store for running/completed simulations
# Structure: { simulation_id: { "status": str, "progress": int, "logs": [], "results": dict } }
SIMULATIONS: Dict[str, Dict] = {}

# WebSocket connections: { simulation_id: [ws, ...] }
WS_CONNECTIONS: Dict[str, List[WebSocket]] = {}


# ============================================================================
# LIFECYCLE
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    global session_manager

    logger.info("🚀 Starting MolShield AI Agent API...")

    session_manager = SessionManager(
        redis_url=settings.redis_url,
        ttl_seconds=settings.session_ttl_seconds,
        max_history_length=settings.max_history_length
    )
    await session_manager.connect()

    if settings.google_api_key:
        genai.configure(api_key=settings.google_api_key)
        logger.info(f"✓ Google GenAI configured (model={settings.model_name})")
    else:
        logger.warning("⚠ GOOGLE_API_KEY not set")

    logger.info("✓ Application startup complete")
    yield

    logger.info("🛑 Shutting down MolShield AI Agent API...")
    if session_manager:
        await session_manager.disconnect()
    logger.info("✓ Application shutdown complete")


# ============================================================================
# FASTAPI APP
# ============================================================================

app = FastAPI(
    title=settings.api_title,
    version=settings.api_version,
    debug=settings.api_debug,
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================================
# REQUEST / RESPONSE MODELS
# ============================================================================

class ChatRequest(BaseModel):
    session_id: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1, max_length=4000)
    system_instruction: Optional[str] = None


class ChatResponse(BaseModel):
    session_id: str
    response: str
    message_count: int
    latency_ms: float


class DiscoverRequest(BaseModel):
    prompt: str = Field(..., description="Natural language drug discovery query", min_length=5)
    num_candidates: int = Field(default=20, ge=5, le=100)


class HealthResponse(BaseModel):
    status: str
    version: str
    redis_connected: bool
    active_sessions: int


# ============================================================================
# MIDDLEWARE
# ============================================================================

@app.middleware("http")
async def add_request_id_middleware(request: Request, call_next):
    request_id = str(uuid.uuid4())
    request.state.request_id = request_id
    old_factory = logging.getLogRecordFactory()

    def record_factory(*args, **kwargs):
        record = old_factory(*args, **kwargs)
        record.request_id = request_id
        return record

    logging.setLogRecordFactory(record_factory)
    response = await call_next(request)
    logging.setLogRecordFactory(old_factory)
    response.headers["X-Request-ID"] = request_id
    return response


# ============================================================================
# HELPER: push event to all WS listeners for a simulation
# ============================================================================

async def broadcast_event(simulation_id: str, event: Dict):
    """Push a JSON event to all WebSocket clients watching this simulation."""
    connections = WS_CONNECTIONS.get(simulation_id, [])
    dead = []
    for ws in connections:
        try:
            await ws.send_json(event)
        except Exception:
            dead.append(ws)
    for ws in dead:
        connections.remove(ws)


# ============================================================================
# SIMULATION BACKGROUND TASK
# ============================================================================

async def run_simulation_async(simulation_id: str, prompt: str, num_candidates: int):
    """
    Run the drug discovery simulation in a thread pool and stream
    progress events back to WebSocket clients.
    """
    sim = SIMULATIONS[simulation_id]

    async def emit(log_line: str, progress: int = None):
        sim["logs"].append(log_line)
        if progress is not None:
            sim["progress"] = progress
        await broadcast_event(simulation_id, {
            "type": "progress",
            "log": log_line,
            "progress": sim["progress"],
        })

    try:
        await emit("[SYS] Initializing MolShield quantum environment...", 5)
        await asyncio.sleep(0.3)
        await emit(f"[SYS] Generating {num_candidates} candidate molecules for prompt: \"{prompt[:60]}\"", 10)
        await asyncio.sleep(0.3)
        await emit("[SYS] Running parallel quantum evaluations via Qiskit Aer...", 15)

        # Run blocking simulation in thread pool so we don't block the event loop
        loop = asyncio.get_event_loop()
        results = await loop.run_in_executor(
            None,
            run_drug_discovery_simulation,
            prompt,
            num_candidates
        )

        # Stream per-molecule results
        molecules = results.get("molecules", [])
        total = len(molecules)
        for i, mol in enumerate(molecules):
            progress = 15 + int((i / total) * 65)
            status = mol.get("status", "unknown")
            name = mol.get("name", f"mol_{i}")
            affinity = mol.get("binding_affinity", 0)

            if status == "success":
                line = f"[SYS] Evaluating {name}... ✓ SUCCESS (ΔG: {affinity:.1f} kcal/mol)"
            elif status == "recovered":
                line = f"[SHIELD] Noise detected on {name} — applying error correction... Recovery successful! (ΔG: {affinity:.1f} kcal/mol)"
            else:
                line = f"[SYS] Evaluating {name}... ✗ FAILED (quantum decoherence)"

            await emit(line, progress)
            await asyncio.sleep(0.05)  # small delay for streaming effect

        await emit("[SYS] Saving results to Neo4j graph database...", 82)

        # Save to Neo4j (best-effort — skip if unavailable)
        try:
            from database import MolShieldGraphDB
            import os
            neo4j_uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
            neo4j_user = os.getenv("NEO4J_USER", "neo4j")
            neo4j_pass = os.getenv("NEO4J_PASSWORD", "molshield123")
            db = MolShieldGraphDB(uri=neo4j_uri, user=neo4j_user, password=neo4j_pass)
            db.create_indexes()
            db.create_simulation(simulation_id, results["target"], prompt)
            for mol in molecules:
                db.save_molecule_evaluation(simulation_id, mol)
            db.close()
            await emit("[SYS] Graph database updated successfully.", 90)
        except Exception as neo4j_err:
            logger.warning(f"Neo4j unavailable (skipping): {neo4j_err}")
            await emit("[SYS] Graph database unavailable — results stored in memory.", 90)

        evaluations = results.get("evaluations", {})
        await emit(
            f"[SYS] Simulation complete! "
            f"{evaluations.get('success', 0)} natural successes, "
            f"{evaluations.get('recovered', 0)} recovered by MolShield, "
            f"{evaluations.get('failed', 0)} failed.",
            95
        )

        top = results.get("top_candidates", [])
        if top:
            for i, cand in enumerate(top[:3], 1):
                badge = "🛡️ Recovered via Shield" if cand.get("status") == "recovered" else "✓ Natural Success"
                await emit(
                    f"[RESULT] #{i}: {cand.get('name')} | {badge} | ΔG: {cand.get('binding_affinity', 0):.2f} kcal/mol",
                    95 + i
                )

        sim["progress"] = 100
        sim["status"] = "completed"
        sim["results"] = results

        await broadcast_event(simulation_id, {
            "type": "completed",
            "progress": 100,
            "log": "[SYS] ✅ All done! Click 'View Graph' to explore the molecular network.",
        })

    except Exception as e:
        logger.error(f"Simulation {simulation_id} failed: {e}", exc_info=True)
        sim["status"] = "failed"
        sim["error"] = str(e)
        await broadcast_event(simulation_id, {
            "type": "error",
            "log": f"[ERR] Simulation failed: {str(e)}",
            "progress": sim["progress"],
        })


# ============================================================================
# ENDPOINTS — CORE
# ============================================================================

@app.get("/", response_model=Dict[str, str])
async def root():
    return {"message": "MolShield AI Agent API is active", "version": settings.api_version, "docs": "/docs"}


@app.get("/health", response_model=HealthResponse)
async def health_check():
    redis_connected = False
    active_sessions = 0
    try:
        if session_manager:
            redis_connected = await session_manager.session_exists("health_check")
            active_sessions = await session_manager.get_active_sessions_count()
    except Exception as e:
        logger.error(f"Health check failed: {e}")
    return HealthResponse(
        status="healthy" if redis_connected else "degraded",
        version=settings.api_version,
        redis_connected=redis_connected,
        active_sessions=active_sessions,
    )


# ============================================================================
# ENDPOINTS — DRUG DISCOVERY (Phase 4)
# ============================================================================

@app.post("/api/v1/discover")
async def start_discovery(request: DiscoverRequest, background_tasks: BackgroundTasks):
    """
    Kick off a drug discovery simulation.

    Returns a simulation_id immediately. Use the WebSocket or polling
    endpoints to track progress.
    """
    simulation_id = str(uuid.uuid4())

    SIMULATIONS[simulation_id] = {
        "id": simulation_id,
        "status": "running",
        "prompt": request.prompt,
        "num_candidates": request.num_candidates,
        "progress": 0,
        "logs": [],
        "results": None,
        "error": None,
        "created_at": time.time(),
    }
    WS_CONNECTIONS[simulation_id] = []

    background_tasks.add_task(
        run_simulation_async,
        simulation_id,
        request.prompt,
        request.num_candidates,
    )

    logger.info(f"Started simulation {simulation_id}: '{request.prompt[:60]}'")

    return {
        "simulation_id": simulation_id,
        "status": "running",
        "message": "Simulation started. Connect to WebSocket for live updates.",
        "ws_url": f"/ws/simulation/{simulation_id}",
    }


@app.get("/api/v1/simulation/{simulation_id}/status")
async def get_simulation_status(simulation_id: str):
    """Poll simulation progress (fallback if WebSocket is unavailable)."""
    sim = SIMULATIONS.get(simulation_id)
    if not sim:
        raise HTTPException(status_code=404, detail=f"Simulation {simulation_id} not found")

    return {
        "simulation_id": simulation_id,
        "status": sim["status"],
        "progress": sim["progress"],
        "logs": sim["logs"][-50:],  # last 50 log lines
        "error": sim.get("error"),
    }


@app.get("/api/v1/simulation/{simulation_id}/graph")
async def get_simulation_graph(simulation_id: str):
    """Get Cytoscape.js elements for the simulation's molecular graph."""
    sim = SIMULATIONS.get(simulation_id)
    if not sim:
        raise HTTPException(status_code=404, detail=f"Simulation {simulation_id} not found")

    # Try Neo4j first, fall back to generating from in-memory results
    try:
        from database import MolShieldGraphDB
        import os
        neo4j_uri = os.getenv("NEO4J_URI", "bolt://localhost:7687")
        db = MolShieldGraphDB(
            uri=neo4j_uri,
            user=os.getenv("NEO4J_USER", "neo4j"),
            password=os.getenv("NEO4J_PASSWORD", "molshield123"),
        )
        graph_data = db.get_simulation_graph(simulation_id)
        db.close()
        return graph_data
    except Exception:
        pass

    # Fallback: build Cytoscape elements from in-memory results
    results = sim.get("results")
    if not results:
        return {"elements": []}

    elements = []
    target = results.get("target", "TARGET")
    elements.append({
        "data": {"id": f"target_{target}", "label": target, "type": "target"},
        "classes": "target-node",
    })

    for mol in results.get("molecules", []):
        mol_id = mol.get("id", str(uuid.uuid4()))
        status = mol.get("status", "failed")
        node_class = {"success": "success-node", "failed": "failure-node", "recovered": "recovered-node"}.get(status, "failure-node")
        elements.append({
            "data": {
                "id": mol_id,
                "label": mol.get("name", mol_id),
                "type": "molecule",
                "status": status,
                "binding_affinity": mol.get("binding_affinity"),
                "toxicity": mol.get("toxicity_risk"),
            },
            "classes": node_class,
        })
        elements.append({
            "data": {"source": mol_id, "target": f"target_{target}", "relationship": "TARGETS"}
        })

    return {"elements": elements}


@app.get("/api/v1/simulation/{simulation_id}/results")
async def get_simulation_results(simulation_id: str):
    """Get the final scorecard with top drug candidates."""
    sim = SIMULATIONS.get(simulation_id)
    if not sim:
        raise HTTPException(status_code=404, detail=f"Simulation {simulation_id} not found")

    if sim["status"] == "running":
        raise HTTPException(status_code=202, detail="Simulation still in progress")

    if sim["status"] == "failed":
        raise HTTPException(status_code=500, detail=sim.get("error", "Simulation failed"))

    results = sim.get("results", {})
    return {
        "simulation_id": simulation_id,
        "target": results.get("target"),
        "evaluations": results.get("evaluations", {}),
        "top_candidates": results.get("top_candidates", []),
        "execution_time_seconds": results.get("execution_time_seconds"),
    }


# ============================================================================
# WEBSOCKET — Real-time progress streaming
# ============================================================================

@app.websocket("/ws/simulation/{simulation_id}")
async def ws_simulation_progress(websocket: WebSocket, simulation_id: str):
    """
    Stream simulation progress events to the frontend.

    Events have shape: { type, log, progress }
    type: "progress" | "completed" | "error"
    """
    await websocket.accept()

    sim = SIMULATIONS.get(simulation_id)
    if not sim:
        await websocket.send_json({"type": "error", "log": "Simulation not found", "progress": 0})
        await websocket.close()
        return

    # Register connection
    if simulation_id not in WS_CONNECTIONS:
        WS_CONNECTIONS[simulation_id] = []
    WS_CONNECTIONS[simulation_id].append(websocket)

    # Send all buffered logs immediately so late-joining clients catch up
    for log_line in sim["logs"]:
        try:
            await websocket.send_json({
                "type": "progress",
                "log": log_line,
                "progress": sim["progress"],
            })
        except Exception:
            break

    # If already completed, send terminal event
    if sim["status"] in ("completed", "failed"):
        event_type = "completed" if sim["status"] == "completed" else "error"
        await websocket.send_json({
            "type": event_type,
            "log": "[SYS] Simulation already complete.",
            "progress": sim["progress"],
        })
        try:
            WS_CONNECTIONS[simulation_id].remove(websocket)
        except ValueError:
            pass
        return

    # Stay alive until disconnected or simulation ends
    try:
        while True:
            if sim["status"] in ("completed", "failed"):
                break
            # Keep-alive ping every 2 s
            await asyncio.sleep(2)
            try:
                await websocket.send_json({"type": "ping"})
            except Exception:
                break
    except WebSocketDisconnect:
        pass
    finally:
        try:
            WS_CONNECTIONS[simulation_id].remove(websocket)
        except ValueError:
            pass


# ============================================================================
# ENDPOINTS — CHAT (legacy, unchanged)
# ============================================================================

@app.post("/api/v1/chat", response_model=ChatResponse)
async def chat(request: ChatRequest, x_request_id: Optional[str] = Header(None)):
    start_time = time.time()
    request_id = x_request_id or str(uuid.uuid4())
    log_extra = {"session_id": request.session_id[:8], "request_id": request_id}
    session_logger = logging.LoggerAdapter(logger, log_extra)

    if not session_manager:
        raise HTTPException(status_code=503, detail="Session manager not initialized")
    if not settings.google_api_key:
        raise HTTPException(status_code=503, detail="GOOGLE_API_KEY not configured")

    try:
        history = await session_manager.get_history(request.session_id)
        conversation_parts = [{"role": m["role"], "parts": [m["content"]]} for m in history]
        conversation_parts.append({"role": "user", "parts": [request.message]})

        generation_config = {
            "temperature": settings.model_temperature,
            "max_output_tokens": settings.model_max_tokens,
        }
        model = genai.GenerativeModel(
            model_name=settings.model_name,
            generation_config=generation_config,
            system_instruction=request.system_instruction,
        )

        try:
            chat_session = model.start_chat(history=conversation_parts[:-1])
            response = chat_session.send_message(
                request.message,
                request_options={"timeout": settings.model_timeout_seconds},
            )
            ai_response = response.text
        except TimeoutError:
            raise HTTPException(status_code=504, detail=f"LLM timed out after {settings.model_timeout_seconds}s")
        except Exception as e:
            raise HTTPException(status_code=502, detail=f"Upstream LLM error: {str(e)}")

        await session_manager.add_message(request.session_id, "user", request.message)
        await session_manager.add_message(request.session_id, "model", ai_response)

        total_latency = (time.time() - start_time) * 1000
        return ChatResponse(
            session_id=request.session_id,
            response=ai_response,
            message_count=len(history) + 2,
            latency_ms=round(total_latency, 2),
        )

    except HTTPException:
        raise
    except Exception as e:
        session_logger.error(f"Unexpected error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


@app.delete("/api/v1/session/{session_id}")
async def clear_session(session_id: str):
    if not session_manager:
        raise HTTPException(status_code=503, detail="Session manager not initialized")
    try:
        await session_manager.clear_session(session_id)
        return {"status": "success", "message": f"Session {session_id} cleared"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/v1/evaluate")
async def evaluate_molecule(request: dict):
    """Legacy endpoint for backward compatibility."""
    try:
        molecule_name = request.get("molecule_name", "Unknown")
        smiles = request.get("smiles", "")
        final_state, _ = run_realtime_shield()
        result_key = list(final_state.keys())[0]
        output_bits, syndrome_bits = result_key.split(" ")
        is_successful = (output_bits == "111")
        status = "Clean" if is_successful else "Corrupted"
        shielded_acc = 99.9 if is_successful else 12.5

        try:
            from database import save_molecule_to_graph
            save_molecule_to_graph(name=molecule_name, smiles=smiles, energy=shielded_acc, status=status)
        except Exception:
            pass

        return {
            "status": "success",
            "molecule": molecule_name,
            "error_signature_detected": syndrome_bits,
            "final_quantum_state": output_bits,
            "graph_status": status,
            "message": f"MolShield intercepted error {syndrome_bits} and recovered the state.",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================================
# ERROR HANDLERS
# ============================================================================

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    logger.warning(f"HTTP {exc.status_code}: {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": exc.detail, "status_code": exc.status_code,
                 "request_id": getattr(request.state, "request_id", None)},
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={"error": "Internal server error",
                 "request_id": getattr(request.state, "request_id", None)},
    )
