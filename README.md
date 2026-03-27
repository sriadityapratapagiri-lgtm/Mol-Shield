# MolShield ML

> Quantum-assisted drug discovery — VQE ground-state prediction with real-time error correction and graph-backed simulation tracking.

---

## What Is This?

MolShield ML is a full-stack quantum machine learning platform built for molecular simulation. It uses the **Variational Quantum Eigensolver (VQE)** to predict ground-state energies of molecular structures, applies a **3-qubit repetition code** to recover noise-corrupted predictions, and stores every simulation run in a **Neo4j property graph** for lineage tracking and analysis.

The platform was built during a 36-hour hackathon and scaffolded with 17 files covering the full backend, frontend, and infrastructure.

---

## Architecture

```
User (React UI)
    │  molecule selection + QASM input
    ▼
FastAPI Backend
    │  runs VQE simulation via PennyLane
    │  applies 3-qubit QEC repetition code
    │  computes anomaly syndromes (decoherence detection)
    ▼
Neo4j Graph Database
    │  MERGE: ModelVersion ─[RAN]─> Simulation ─[TESTED]─> Molecule
    ▼
React Dashboard (Cytoscape.js)
    │  live graph of clean vs. anomalous runs
```

**Key design decisions:**
- PennyLane is used over Qiskit for its native support for differentiable quantum circuits and clean VQE abstractions.
- The 3-qubit repetition code handles bit-flip errors introduced by hardware noise simulation.
- Neo4j is queried over Bolt — no ORM, raw Cypher — to keep the graph model transparent and hackable.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Cytoscape.js, Tailwind CSS |
| Backend | Python, FastAPI, Uvicorn |
| Quantum Engine | **PennyLane** (VQE, QEC) |
| Graph Database | Neo4j, Cypher |
| Infrastructure | Docker, Docker Compose |

---

## Repository Structure

```
molshield/
├── api/                        # FastAPI backend
│   ├── app/
│   │   ├── main.py             # Entry point, route definitions
│   │   ├── quantum/
│   │   │   ├── vqe.py          # VQE ground-state solver
│   │   │   └── qec.py          # 3-qubit repetition code
│   │   └── graph/
│   │       └── neo4j_client.py # Bolt connection + Cypher queries
│   ├── requirements.txt
│   └── Dockerfile
└── web/
    └── molshield-frontend/     # React + Cytoscape.js dashboard
        ├── src/
        └── package.json
```

---

## Local Setup

### Prerequisites

- Python 3.10+ (Anaconda recommended)
- Node.js v18+
- Neo4j Desktop or a local Neo4j instance

### 1. Database (Neo4j)

Start your Neo4j server. Default ports:

```
Browser:  http://localhost:7474
Bolt:     bolt://localhost:7687
```

Set credentials in your `.env` file:

```env
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=hackathon123
```

### 2. Backend (FastAPI)

```bash
cd molshield/api
pip install -r requirements.txt
uvicorn app.main:app --reload
```

API live at: `http://127.0.0.1:8000`  
Interactive docs: `http://127.0.0.1:8000/docs`

### 3. Frontend (React)

```bash
cd molshield/web/molshield-frontend
npm install
npm run dev
```

UI live at: `http://localhost:3000`

---

## Docker

The backend is fully containerized. To build and run:

```bash
cd molshield/api
docker build -t molshield-backend:v1.0 .
docker run --env-file .env -p 8000:8000 molshield-backend:v1.0
```

Or use Docker Compose to bring up the backend + Neo4j together:

```bash
docker compose up --build
```

---

## Cypher Reference

Open the Neo4j browser at `http://localhost:7474` and run these during a demo or for debugging.

**View the full simulation graph:**
```cypher
MATCH p=(v:ModelVersion)-[:RAN]->(s:Simulation)-[:TESTED]->(m:Molecule)
RETURN p
```

**View only anomalous runs:**
```cypher
MATCH (s:Simulation {anomaly: true})-[:TESTED]->(m:Molecule)
RETURN s, m
```

Clear all data (testing only):**
cypher
MATCH (n) DETACH DELETE n


---

## How to Contribute

Contributions are welcome. Here's the general workflow:

1. **Fork** the repository and create a feature branch off `main`.
2. For quantum changes, add or update tests under `api/tests/quantum/`.
3. For graph schema changes, document the new node/relationship types in `SCHEMA.md`.
4. Open a PR with a clear description of what changed and why.

Good first areas to contribute:
- Adding support for new molecules (SMILES input parsing)
- Extending the QEC code to handle phase-flip errors (currently only bit-flip)
- Improving the Cytoscape.js graph layout on the frontend

---

## License

MIT — see [LICENSE](./LICENSE) for details.
