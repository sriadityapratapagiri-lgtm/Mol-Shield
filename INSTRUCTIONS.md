# MolShield-ML Implementation Instructions

## 🎯 Overview

This document provides detailed instructions for implementing the complete MolShield drug discovery platform with quantum error correction, Neo4j visualization, and enterprise-grade UI.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (React)                         │
│  ┌────────────────┬──────────────────┬────────────────────────┐ │
│  │ User Input     │ Simulation View  │ Results Dashboard      │ │
│  │ (Chat/Prompt)  │ (Logs + Graph)   │ (Candidate Scorecard)  │ │
│  └────────────────┴──────────────────┴────────────────────────┘ │
└───────────────────────────────┬─────────────────────────────────┘
                                │ HTTP / WebSocket
┌───────────────────────────────┴─────────────────────────────────┐
│                      Backend (FastAPI)                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ API Endpoints                                            │   │
│  │ - POST /api/v1/discover (start simulation)              │   │
│  │ - GET /api/v1/simulation/{id}/status                    │   │
│  │ - GET /api/v1/simulation/{id}/graph                     │   │
│  │ - GET /api/v1/simulation/{id}/results                   │   │
│  │ - WebSocket /ws/simulation/{id} (real-time updates)     │   │
│  └──────────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ Quantum Engine (molshield_engine.py)                     │   │
│  │ - Qiskit IBM integration                                 │   │
│  │ - Parallel molecule evaluation                           │   │
│  │ - Noise injection & detection                            │   │
│  │ - Quantum error correction (syndrome decoding)           │   │
│  └──────────────────────────────────────────────────────────┘   │
└───────────────┬──────────────────────────────┬──────────────────┘
                │                              │
        ┌───────┴────────┐            ┌───────┴────────┐
        │     Redis      │            │     Neo4j      │
        │ (Session Data) │            │ (Graph DB)     │
        └────────────────┘            └────────────────┘
```

---

## 📋 Phase-by-Phase Implementation

### Phase 2: Enhanced Quantum Simulation Engine

#### 2.1 Update `backend/molshield_engine.py`

**Goal:** Create a comprehensive quantum simulation that generates multiple drug candidates, evaluates them in parallel, detects noise, and applies error correction.

**Key Functions:**

1. **`generate_candidate_molecules(target: str, count: int) -> List[Dict]`**
   ```python
   # Generate mock drug candidates with SMILES strings
   # Return list of dicts with: id, name, smiles, target
   ```

2. **`evaluate_molecule_parallel(molecule: Dict) -> Dict`**
   ```python
   # Run Qiskit quantum circuit for one molecule
   # Simulate hardware noise (random failures)
   # Return: success/failure status, raw_energy, noise_detected
   ```

3. **`apply_quantum_shield(corrupted_result: Dict) -> Dict`**
   ```python
   # Apply syndrome decoding
   # Re-evaluate with error correction
   # Return: recovered_energy, shield_applied=True
   ```

4. **`calculate_drug_properties(molecule: Dict, energy: float) -> Dict`**
   ```python
   # Calculate pharmaceutical metrics:
   # - binding_affinity (ΔG in kcal/mol) from energy
   # - lipinski_pass (bool)
   # - toxicity_risk (percentage)
   # - synthetic_accessibility_score (1-10)
   # - production_cost ($/gram)
   # - precursor_availability (High/Medium/Low)
   ```

5. **`run_drug_discovery_simulation(user_prompt: str) -> Dict`**
   ```python
   # Main orchestrator function
   # 1. Parse target from user prompt
   # 2. Generate N candidates (e.g., 50)
   # 3. Evaluate in parallel
   # 4. Detect noise and apply shield
   # 5. Calculate properties
   # 6. Save to Neo4j
   # 7. Return simulation_id
   ```

**Implementation Notes:**
- Use `concurrent.futures.ThreadPoolExecutor` for parallel evaluation
- Mock realistic values for drug properties (don't need real chemistry)
- Ensure some molecules naturally succeed, some fail, and some get recovered
- Add logging at each step for frontend display

---

### Phase 3: Neo4j Graph Database Enhancement

#### 3.1 Update `backend/database.py`

**Goal:** Store complete simulation graph with molecules, evaluations, and relationships.

**Schema Design:**

```cypher
// Central Target Node
(target:Target {name: "EGFR", type: "protein", disease: "Lung Cancer"})

// Molecule Nodes
(mol:Molecule {
  id: "mol_001",
  name: "Compound_X2491",
  smiles: "CC(C)Cc1ccc(cc1)C(C)C(O)=O",
  binding_affinity: -9.4,
  lipinski_pass: true,
  toxicity_risk: 0.08,
  sas_score: 3.2,
  production_cost: 95.0,
  precursor_availability: "High",
  status: "recovered"  // "success" | "failed" | "recovered"
})

// Relationships
(mol)-[:TARGETS]->(target)
(mol)-[:EVALUATED_AS {energy: -850.3, timestamp: "..."}]->(evaluation:Evaluation)
(mol)-[:FAILED_DUE_TO_NOISE {error_type: "thermal_decoherence"}]->(noise:NoiseEvent)
(mol)-[:RECOVERED_VIA_SHIELD {correction_time_ms: 120}]->(recovery:Recovery)
```

**Key Functions:**

1. **`create_simulation_graph(simulation_id: str, target: str)`**
   - Create central target node
   - Return simulation_id

2. **`save_molecule_evaluation(simulation_id: str, molecule: Dict)`**
   - Create molecule node
   - Create evaluation relationship
   - If noise detected: create FAILED_DUE_TO_NOISE relationship
   - If recovered: create RECOVERED_VIA_SHIELD relationship

3. **`get_simulation_graph(simulation_id: str) -> Dict`**
   - Query all nodes and relationships
   - Return Cytoscape-compatible format:
     ```python
     {
       "elements": [
         {"data": {"id": "...", "label": "...", "type": "..."}},
         {"data": {"source": "...", "target": "...", "relationship": "..."}}
       ]
     }
     ```

4. **`get_top_candidates(simulation_id: str, limit: int = 3) -> List[Dict]`**
   - Query molecules ranked by binding affinity
   - Return full molecule data for scorecard

---

#### 3.2 Add Neo4j to Docker Compose

**Update `docker-compose.yml`:**

```yaml
services:
  neo4j:
    image: neo4j:5.15-community
    container_name: molshield-neo4j
    restart: unless-stopped

    environment:
      - NEO4J_AUTH=neo4j/molshield123
      - NEO4J_PLUGINS=["apoc"]
      - NEO4J_dbms_memory_heap_max__size=512M

    ports:
      - "7474:7474"  # HTTP
      - "7687:7687"  # Bolt

    volumes:
      - neo4j_data:/data
      - neo4j_logs:/logs

    networks:
      - molshield-network

volumes:
  neo4j_data:
  neo4j_logs:
```

**Update `backend/config.py`:**

```python
class Settings(BaseSettings):
    # ... existing settings ...

    # Neo4j Configuration
    neo4j_uri: str = "bolt://localhost:7687"
    neo4j_user: str = "neo4j"
    neo4j_password: str = "molshield123"
```

---

### Phase 4: Backend API Endpoints

#### 4.1 Add to `backend/main.py`

**New Endpoints:**

```python
from typing import Optional
from fastapi import WebSocket, WebSocketDisconnect, BackgroundTasks
import asyncio
import uuid

# Store active simulations in memory (or Redis for production)
active_simulations: Dict[str, Dict] = {}

@app.post("/api/v1/discover")
async def start_drug_discovery(
    request: DrugDiscoveryRequest,
    background_tasks: BackgroundTasks
):
    """
    Start a new drug discovery simulation.

    Request: { "user_prompt": "Find drugs for EGFR lung cancer" }
    Returns: { "simulation_id": "uuid", "status": "started" }
    """
    simulation_id = str(uuid.uuid4())

    # Store initial state
    active_simulations[simulation_id] = {
        "status": "running",
        "progress": 0,
        "logs": [],
        "molecules_evaluated": 0,
        "total_molecules": 50
    }

    # Run simulation in background
    background_tasks.add_task(
        run_simulation_async,
        simulation_id,
        request.user_prompt
    )

    return {
        "simulation_id": simulation_id,
        "status": "started",
        "message": "Drug discovery simulation initiated"
    }

async def run_simulation_async(simulation_id: str, user_prompt: str):
    """Background task to run simulation"""
    try:
        result = run_drug_discovery_simulation(user_prompt)
        active_simulations[simulation_id].update({
            "status": "completed",
            "progress": 100,
            "result": result
        })
    except Exception as e:
        active_simulations[simulation_id].update({
            "status": "failed",
            "error": str(e)
        })


@app.get("/api/v1/simulation/{simulation_id}/status")
async def get_simulation_status(simulation_id: str):
    """Get current status of simulation"""
    if simulation_id not in active_simulations:
        raise HTTPException(status_code=404, detail="Simulation not found")

    return active_simulations[simulation_id]


@app.get("/api/v1/simulation/{simulation_id}/graph")
async def get_simulation_graph(simulation_id: str):
    """Get Neo4j graph data for visualization"""
    graph_data = get_simulation_graph(simulation_id)
    return graph_data


@app.get("/api/v1/simulation/{simulation_id}/results")
async def get_simulation_results(simulation_id: str):
    """Get top candidate molecules with full scorecard data"""
    candidates = get_top_candidates(simulation_id, limit=3)
    return {
        "simulation_id": simulation_id,
        "candidates": candidates,
        "summary": {
            "total_evaluated": 50,
            "natural_success": 30,
            "failed": 15,
            "recovered_via_shield": 5
        }
    }


@app.websocket("/ws/simulation/{simulation_id}")
async def simulation_websocket(websocket: WebSocket, simulation_id: str):
    """Real-time updates via WebSocket"""
    await websocket.accept()

    try:
        while True:
            if simulation_id in active_simulations:
                status = active_simulations[simulation_id]
                await websocket.send_json(status)

                if status["status"] in ["completed", "failed"]:
                    break

            await asyncio.sleep(0.5)

    except WebSocketDisconnect:
        logger.info(f"WebSocket disconnected for simulation {simulation_id}")
```

**New Request Models:**

```python
class DrugDiscoveryRequest(BaseModel):
    user_prompt: str = Field(
        ...,
        description="Natural language prompt describing drug discovery goal",
        example="Find drug candidates for targeting EGFR in lung cancer"
    )
```

---

### Phase 5: Frontend Discovery Interface

#### 5.1 Create `frontend/src/components/DrugDiscoveryDashboard.jsx`

**State Machine:**

```javascript
const [currentState, setCurrentState] = useState('input');
// States: 'input' | 'simulating' | 'visualizing' | 'results'

const [simulationId, setSimulationId] = useState(null);
const [logs, setLogs] = useState([]);
const [progress, setProgress] = useState(0);
const [graphData, setGraphData] = useState(null);
const [candidates, setCandidates] = useState([]);
```

**State 1: User Input (Chat Interface)**

```jsx
<div className="max-w-4xl mx-auto">
  <h1>MolShield Drug Discovery AI</h1>
  <textarea
    value={userPrompt}
    onChange={(e) => setUserPrompt(e.target.value)}
    placeholder="Describe your drug discovery goal..."
    className="w-full h-32 font-mono"
  />
  <button onClick={handleStartDiscovery}>
    Start Discovery
  </button>
</div>
```

**State 2: Simulation in Progress**

```jsx
<div className="grid grid-cols-2 gap-6">
  {/* Left: Logs */}
  <div className="bg-black p-4 font-mono text-sm">
    {logs.map((log, idx) => (
      <div key={idx} className={getLogColor(log.type)}>
        [{log.timestamp}] {log.message}
      </div>
    ))}
  </div>

  {/* Right: Progress */}
  <div>
    <div className="text-4xl font-bold">{progress}%</div>
    <div className="w-full bg-gray-800 h-4">
      <div
        className="bg-emerald-500 h-full transition-all"
        style={{ width: `${progress}%` }}
      />
    </div>
    <div className="mt-4">
      Molecules Evaluated: {moleculesEvaluated} / {totalMolecules}
    </div>
  </div>
</div>
```

**State 3: Graph Visualization**

```jsx
<CytoscapeComponent
  elements={graphData.elements}
  stylesheet={graphStylesheet}
  layout={{ name: 'concentric' }}
  style={{ width: '100%', height: '600px' }}
/>
```

**State 4: Results (Handled by LeadCandidateScorecard)**

---

### Phase 6: Lead Candidate Scorecard

#### 6.1 Create `frontend/src/components/LeadCandidateScorecard.jsx`

**Component Structure:**

```jsx
const LeadCandidateScorecard = ({ candidates }) => {
  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">
        🏆 Lead Candidate Scorecard
      </h1>

      <div className="grid grid-cols-3 gap-6">
        {candidates.map((candidate, idx) => (
          <MoleculeCard
            key={candidate.id}
            candidate={candidate}
            rank={idx + 1}
          />
        ))}
      </div>
    </div>
  );
};
```

**MoleculeCard Component:**

```jsx
const MoleculeCard = ({ candidate, rank }) => {
  const getRankEmoji = (rank) => {
    if (rank === 1) return '🏆';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
  };

  const getProvenanceBadge = (status) => {
    if (status === 'recovered') {
      return (
        <div className="bg-emerald-500/20 border border-emerald-500 p-2">
          🛡️ Recovered via Shield
        </div>
      );
    }
    return (
      <div className="bg-blue-500/20 border border-blue-500 p-2">
        ✓ Natural Success
      </div>
    );
  };

  return (
    <div className="border border-gray-800 bg-gray-900 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-2xl">{getRankEmoji(rank)}</div>
          <h3 className="text-lg font-bold">{candidate.name}</h3>
        </div>
        {getProvenanceBadge(candidate.status)}
      </div>

      {/* Biochemical Metrics */}
      <div className="mb-6">
        <h4 className="text-sm font-mono text-gray-400 mb-3">
          🧬 BIOCHEMICAL METRICS
        </h4>

        {/* Binding Affinity */}
        <div className="mb-3">
          <div className="flex justify-between text-sm">
            <span>Binding Affinity (ΔG)</span>
            <span className="font-bold text-emerald-400">
              {candidate.binding_affinity} kcal/mol
            </span>
          </div>
          <div className="flex gap-1 mt-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                fill={getAffinityStars(candidate.binding_affinity) > i}
              />
            ))}
          </div>
        </div>

        {/* Lipinski's Rule */}
        <div className="flex justify-between text-sm mb-2">
          <span>Lipinski's Rule of 5</span>
          <span className={candidate.lipinski_pass ? 'text-green-400' : 'text-red-400'}>
            {candidate.lipinski_pass ? '✓ Pass' : '✗ Fail'}
          </span>
        </div>

        {/* Toxicity */}
        <div className="mb-2">
          <div className="flex justify-between text-sm">
            <span>Off-Target Toxicity</span>
            <span className="font-bold">
              {(candidate.toxicity_risk * 100).toFixed(0)}%
            </span>
          </div>
          <div className="w-full bg-gray-800 h-2 mt-1">
            <div
              className={`h-full ${getToxicityColor(candidate.toxicity_risk)}`}
              style={{ width: `${candidate.toxicity_risk * 100}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {getToxicityLabel(candidate.toxicity_risk)}
          </div>
        </div>
      </div>

      {/* Commercial Metrics */}
      <div>
        <h4 className="text-sm font-mono text-gray-400 mb-3">
          💰 COMMERCIAL METRICS
        </h4>

        {/* SAS Score */}
        <div className="mb-2">
          <div className="flex justify-between text-sm">
            <span>Synthetic Accessibility</span>
            <span className="font-bold">
              {candidate.sas_score.toFixed(1)} / 10
            </span>
          </div>
          <div className="text-xs text-gray-500">
            {getSASLabel(candidate.sas_score)}
          </div>
        </div>

        {/* Production Cost */}
        <div className="flex justify-between text-sm mb-2">
          <span>Production Cost</span>
          <span className="font-bold text-yellow-400">
            ${candidate.production_cost}/gram
          </span>
        </div>

        {/* Precursor Availability */}
        <div className="flex justify-between text-sm">
          <span>Precursor Availability</span>
          <span className={`font-bold ${getAvailabilityColor(candidate.precursor_availability)}`}>
            {candidate.precursor_availability}
          </span>
        </div>
      </div>

      {/* SMILES */}
      <div className="mt-4 pt-4 border-t border-gray-800">
        <div className="text-xs font-mono text-gray-500 break-all">
          {candidate.smiles}
        </div>
      </div>
    </div>
  );
};
```

**Helper Functions:**

```javascript
const getAffinityStars = (deltaG) => {
  // More negative = better binding
  if (deltaG <= -9.0) return 5;
  if (deltaG <= -8.0) return 4;
  if (deltaG <= -7.0) return 3;
  if (deltaG <= -6.0) return 2;
  return 1;
};

const getToxicityColor = (risk) => {
  if (risk < 0.10) return 'bg-green-500';
  if (risk < 0.20) return 'bg-yellow-500';
  return 'bg-red-500';
};

const getToxicityLabel = (risk) => {
  if (risk < 0.10) return 'Low Risk';
  if (risk < 0.20) return 'Medium Risk';
  return 'High Risk';
};

const getSASLabel = (score) => {
  if (score < 3) return 'Very Easy to Synthesize';
  if (score < 5) return 'Easy to Synthesize';
  if (score < 7) return 'Moderate Difficulty';
  return 'Difficult to Synthesize';
};

const getAvailabilityColor = (availability) => {
  if (availability === 'High') return 'text-green-400';
  if (availability === 'Medium') return 'text-yellow-400';
  return 'text-red-400';
};
```

---

### Phase 7: Real-time Updates

#### 7.1 WebSocket Integration in Frontend

```javascript
const connectWebSocket = (simulationId) => {
  const ws = new WebSocket(`ws://localhost:8000/ws/simulation/${simulationId}`);

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);

    setProgress(data.progress);
    setLogs(prev => [...prev, ...data.logs]);
    setMoleculesEvaluated(data.molecules_evaluated);

    if (data.status === 'completed') {
      setCurrentState('visualizing');
      loadGraphData(simulationId);
    }
  };

  ws.onerror = (error) => {
    console.error('WebSocket error:', error);
  };

  return ws;
};
```

---

## 🎨 Design System

### Colors

```javascript
const colors = {
  background: '#030712',      // bg-gray-950
  panel: '#111827',          // bg-gray-900
  border: '#1f2937',         // border-gray-800

  success: '#10b981',        // emerald-500
  warning: '#f59e0b',        // amber-500
  error: '#ef4444',          // red-500

  shieldGreen: '#34d399',    // emerald-400 (recovered)
  naturalBlue: '#3b82f6',    // blue-500 (success)
  failureGray: '#6b7280',    // gray-500 (failed)

  text: {
    primary: '#f9fafb',      // gray-50
    secondary: '#d1d5db',    // gray-300
    muted: '#9ca3af',        // gray-400
  }
};
```

### Typography

```css
/* Headers */
h1: text-3xl font-bold tracking-tight
h2: text-2xl font-semibold
h3: text-lg font-semibold

/* Body */
body: text-base
small: text-sm
xs: text-xs

/* Special */
mono: font-mono (for logs, SMILES, metrics)
```

---

## 🚀 Deployment Instructions

### 1. Install Dependencies

```bash
# Backend
cd backend
pip install py2neo  # Neo4j driver

# Frontend
cd frontend
npm install lucide-react
```

### 2. Update Environment Variables

```bash
# Add to .env
NEO4J_URI=bolt://neo4j:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=molshield123
```

### 3. Deploy

```bash
# Start all services
docker-compose up -d --build

# Check health
curl http://localhost:8000/health

# Access Neo4j Browser
open http://localhost:7474
```

### 4. Run Frontend

```bash
cd frontend
npm run dev
```

---

## 🧪 Testing

### Backend Tests

```bash
# Test drug discovery endpoint
curl -X POST http://localhost:8000/api/v1/discover \
  -H "Content-Type: application/json" \
  -d '{"user_prompt": "Find drugs for EGFR lung cancer"}'

# Get simulation status
curl http://localhost:8000/api/v1/simulation/{id}/status

# Get graph data
curl http://localhost:8000/api/v1/simulation/{id}/graph

# Get results
curl http://localhost:8000/api/v1/simulation/{id}/results
```

### Frontend Tests

1. Enter prompt: "Find drug candidates for EGFR lung cancer"
2. Watch simulation run (logs, progress bar)
3. View Neo4j graph visualization
4. See Lead Candidate Scorecard with top 3 molecules
5. Verify that a "Recovered via Shield" molecule ranks highly

---

## 📊 Success Criteria

✅ User can enter natural language prompt
✅ Simulation runs with live progress updates
✅ Neo4j graph shows successes, failures, and recoveries
✅ Top 3 candidates displayed with all metrics
✅ At least one top candidate was recovered via MolShield
✅ UI looks professional and enterprise-grade
✅ Demo runs smoothly in under 2 minutes

---

## 🎯 Demo Script

```
[0:00] "Meet MolShield - quantum-powered drug discovery with error correction."

[0:15] [Type: "Find drugs for EGFR lung cancer"]
       [Click Start Discovery]

[0:20] "Our AI generates 50 candidate molecules and evaluates them in parallel
        using quantum computing..."

[0:30] "But hardware noise corrupts some evaluations - watch molecule 15..."

[0:35] "MolShield detects the noise and applies quantum error correction..."

[0:45] [Graph visualization appears]
       "Green nodes: natural success. Gray: failures. Emerald: recovered."

[0:55] [Results dashboard]
       "Our #1 candidate has -9.4 kcal/mol binding affinity..."

[1:05] "But HERE'S THE KEY: It was RECOVERED via our quantum shield!"

[1:15] "Without MolShield, this cure would have been lost to hardware noise."

[1:25] "Low toxicity, easy to synthesize, and production-ready."

[1:35] "MolShield: Protecting breakthroughs from quantum noise."
```

---

**Ready to build!** Follow phases 2-8 systematically and you'll have a winning hackathon project! 🚀
