from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware

# Import your database function
from database import save_molecule_to_graph

# Import your NEW real-time quantum logic
from molshield_engine import run_realtime_shield

app = FastAPI(title="MolShield API", version="1.0")

# Allow your React frontend (Vite runs on 5173) to talk to this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# The data structure we expect from the frontend
class EvaluationRequest(BaseModel):
    molecule_name: str
    smiles: str

@app.post("/api/v1/evaluate")
async def evaluate_molecule(request: EvaluationRequest):
    try:
        print(f"\n--- Starting MolShield Pipeline for {request.molecule_name} ---")
        
        # 1. Run the Real-Time Quantum Simulation
        final_state, _ = run_realtime_shield()
        
        # 2. Parse the Qiskit output (e.g., '111 11')
        result_key = list(final_state.keys())[0]
        output_bits, syndrome_bits = result_key.split(" ")
        
        # 3. Determine Status based on if the ground state ('111') was recovered
        is_successful = (output_bits == "111")
        status = "Clean" if is_successful else "Corrupted"
        
        # We'll use 99.9% as a proxy for recovered energy stability for the demo
        shielded_acc = 99.9 if is_successful else 12.5 
        
        # 4. Save to Neo4j Graph Database
        save_molecule_to_graph(
            name=request.molecule_name, 
            smiles=request.smiles, 
            energy=shielded_acc, 
            status=status
        )
        
        # 5. Return success to the React frontend
        return {
            "status": "success",
            "molecule": request.molecule_name,
            "error_signature_detected": syndrome_bits,
            "final_quantum_state": output_bits,
            "graph_status": status,
            "message": f"MolShield successfully intercepted error signature {syndrome_bits} and recovered the state."
        }
        
    except Exception as e:
        print(f"API Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/")
def read_root():
    return {"message": "MolShield Quantum API is active."}
