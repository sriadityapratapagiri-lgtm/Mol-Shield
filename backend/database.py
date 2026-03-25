"""
Neo4j Graph Database Integration for MolShield Drug Discovery

Handles storage and retrieval of molecular simulations, evaluations, and relationships.
"""
import logging
from typing import Dict, List, Optional
from neo4j import GraphDatabase

logger = logging.getLogger(__name__)


# ============================================================================
# CONFIGURATION
# ============================================================================

# Default credentials (overridden by environment variables in production)
DEFAULT_URI = "bolt://localhost:7687"
DEFAULT_USER = "neo4j"
DEFAULT_PASSWORD = "molshield123"


# ============================================================================
# NEO4J DRIVER CLASS
# ============================================================================

class MolShieldGraphDB:
    """
    Neo4j database handler for MolShield drug discovery simulations.

    Manages:
    - Target protein nodes
    - Molecule nodes with properties
    - Evaluation relationships
    - Noise and recovery tracking
    """

    def __init__(self, uri: str = None, user: str = None, password: str = None):
        """
        Initialize Neo4j connection.

        Args:
            uri: Neo4j bolt URI
            user: Database username
            password: Database password
        """
        self.uri = uri or DEFAULT_URI
        self.user = user or DEFAULT_USER
        self.password = password or DEFAULT_PASSWORD

        try:
            self.driver = GraphDatabase.driver(self.uri, auth=(self.user, self.password))
            logger.info(f"Connected to Neo4j at {self.uri}")

            # Test connection
            self.driver.verify_connectivity()

        except Exception as e:
            logger.error(f"Failed to connect to Neo4j: {e}")
            raise

    def close(self):
        """Close Neo4j connection."""
        if self.driver:
            self.driver.close()
            logger.info("Neo4j connection closed")

    # ========================================================================
    # SCHEMA CREATION
    # ========================================================================

    def create_indexes(self):
        """Create database indexes for faster queries."""
        with self.driver.session() as session:
            # Index on simulation_id for fast lookups
            session.run("CREATE INDEX IF NOT EXISTS FOR (s:Simulation) ON (s.id)")
            session.run("CREATE INDEX IF NOT EXISTS FOR (m:Molecule) ON (m.id)")
            session.run("CREATE INDEX IF NOT EXISTS FOR (t:Target) ON (t.name)")

            logger.info("Database indexes created")

    # ========================================================================
    # SIMULATION MANAGEMENT
    # ========================================================================

    def create_simulation(self, simulation_id: str, target: str, user_prompt: str) -> Dict:
        """
        Create a new simulation with central target node.

        Args:
            simulation_id: Unique simulation identifier
            target: Target protein name (e.g., "EGFR")
            user_prompt: User's original query

        Returns:
            Dict with simulation and target node IDs
        """
        query = """
        CREATE (s:Simulation {
            id: $simulation_id,
            user_prompt: $user_prompt,
            created_at: datetime()
        })
        CREATE (t:Target {
            name: $target,
            type: 'protein'
        })
        CREATE (s)-[:TARGETS]->(t)
        RETURN s, t
        """

        with self.driver.session() as session:
            result = session.run(
                query,
                simulation_id=simulation_id,
                target=target,
                user_prompt=user_prompt
            )

            record = result.single()
            if record:
                logger.info(f"Created simulation {simulation_id} targeting {target}")
                return {
                    "simulation_id": simulation_id,
                    "target": target
                }

        return {}

    # ========================================================================
    # MOLECULE STORAGE
    # ========================================================================

    def save_molecule_evaluation(self, simulation_id: str, molecule_data: Dict) -> bool:
        """
        Save a molecule evaluation to the graph.

        Creates:
        - Molecule node with all properties
        - Relationships based on evaluation status
        - Noise and recovery nodes if applicable

        Args:
            simulation_id: Simulation this molecule belongs to
            molecule_data: Dict containing all molecule, evaluation, and property data

        Returns:
            True if successful
        """
        query = """
        MATCH (s:Simulation {id: $simulation_id})
        MATCH (s)-[:TARGETS]->(t:Target)

        CREATE (m:Molecule {
            id: $molecule_id,
            name: $name,
            smiles: $smiles,
            target: $target,
            binding_affinity: $binding_affinity,
            lipinski_pass: $lipinski_pass,
            toxicity_risk: $toxicity_risk,
            sas_score: $sas_score,
            production_cost: $production_cost,
            precursor_availability: $precursor_availability,
            status: $status,
            raw_energy: $raw_energy,
            noise_detected: $noise_detected,
            shield_applied: $shield_applied
        })

        CREATE (m)-[:TARGETS]->(t)
        CREATE (s)-[:EVALUATED]->(m)

        WITH m, s
        WHERE $status = 'success'
        CREATE (e:Evaluation {type: 'natural_success', energy: $raw_energy})
        CREATE (m)-[:EVALUATED_AS]->(e)

        WITH m, s
        WHERE $status = 'failed'
        CREATE (f:Failure {type: 'quantum_error', energy: $raw_energy})
        CREATE (m)-[:FAILED_AS]->(f)

        WITH m, s
        WHERE $status = 'recovered' AND $noise_detected = true
        CREATE (n:NoiseEvent {
            type: 'thermal_decoherence',
            detected_at: datetime()
        })
        CREATE (r:Recovery {
            method: 'syndrome_decoding',
            recovered_energy: $raw_energy
        })
        CREATE (m)-[:FAILED_DUE_TO_NOISE]->(n)
        CREATE (m)-[:RECOVERED_VIA_SHIELD]->(r)

        RETURN m
        """

        try:
            with self.driver.session() as session:
                session.run(
                    query,
                    simulation_id=simulation_id,
                    molecule_id=molecule_data.get("id"),
                    name=molecule_data.get("name"),
                    smiles=molecule_data.get("smiles"),
                    target=molecule_data.get("target"),
                    binding_affinity=molecule_data.get("binding_affinity"),
                    lipinski_pass=molecule_data.get("lipinski_pass"),
                    toxicity_risk=molecule_data.get("toxicity_risk"),
                    sas_score=molecule_data.get("synthetic_accessibility_score"),
                    production_cost=molecule_data.get("production_cost"),
                    precursor_availability=molecule_data.get("precursor_availability"),
                    status=molecule_data.get("status"),
                    raw_energy=molecule_data.get("raw_energy"),
                    noise_detected=molecule_data.get("noise_detected"),
                    shield_applied=molecule_data.get("shield_applied")
                )

                logger.debug(f"Saved molecule {molecule_data.get('id')} with status {molecule_data.get('status')}")
                return True

        except Exception as e:
            logger.error(f"Error saving molecule {molecule_data.get('id')}: {e}")
            return False

    # ========================================================================
    # QUERY FUNCTIONS
    # ========================================================================

    def get_simulation_graph(self, simulation_id: str) -> Dict:
        """
        Get complete graph for a simulation in Cytoscape format.

        Returns nodes and edges for visualization.

        Args:
            simulation_id: Simulation ID

        Returns:
            Dict with elements array for Cytoscape
        """
        query = """
        MATCH (s:Simulation {id: $simulation_id})-[:TARGETS]->(t:Target)
        MATCH (s)-[:EVALUATED]->(m:Molecule)

        OPTIONAL MATCH (m)-[:EVALUATED_AS]->(e:Evaluation)
        OPTIONAL MATCH (m)-[:FAILED_AS]->(f:Failure)
        OPTIONAL MATCH (m)-[:FAILED_DUE_TO_NOISE]->(n:NoiseEvent)
        OPTIONAL MATCH (m)-[:RECOVERED_VIA_SHIELD]->(r:Recovery)

        RETURN t, m, m.status as status, e, f, n, r
        """

        elements = []

        with self.driver.session() as session:
            result = session.run(query, simulation_id=simulation_id)

            # Track added nodes to avoid duplicates
            added_nodes = set()

            # Add central target node
            target_added = False

            for record in result:
                target = record["t"]
                molecule = record["m"]
                status = record["status"]

                # Add target node (once)
                if not target_added and target:
                    target_name = target.get("name", "Target")
                    elements.append({
                        "data": {
                            "id": f"target_{target_name}",
                            "label": target_name,
                            "type": "target"
                        },
                        "classes": "target-node"
                    })
                    added_nodes.add(f"target_{target_name}")
                    target_added = True

                # Add molecule node
                if molecule:
                    mol_id = molecule.get("id")
                    mol_name = molecule.get("name")

                    if mol_id not in added_nodes:
                        # Determine node class based on status
                        node_class = {
                            "success": "success-node",
                            "failed": "failure-node",
                            "recovered": "recovered-node"
                        }.get(status, "pending-node")

                        elements.append({
                            "data": {
                                "id": mol_id,
                                "label": mol_name,
                                "type": "molecule",
                                "status": status,
                                "binding_affinity": molecule.get("binding_affinity"),
                                "toxicity": molecule.get("toxicity_risk")
                            },
                            "classes": node_class
                        })
                        added_nodes.add(mol_id)

                        # Add edge from molecule to target
                        elements.append({
                            "data": {
                                "source": mol_id,
                                "target": f"target_{target_name}",
                                "relationship": "TARGETS"
                            }
                        })

        logger.info(f"Retrieved graph for simulation {simulation_id}: {len(elements)} elements")

        return {"elements": elements}

    def get_top_candidates(self, simulation_id: str, limit: int = 3) -> List[Dict]:
        """
        Get top-ranked drug candidates by binding affinity.

        Args:
            simulation_id: Simulation ID
            limit: Number of top candidates to return

        Returns:
            List of molecule dicts with full properties
        """
        query = """
        MATCH (s:Simulation {id: $simulation_id})-[:EVALUATED]->(m:Molecule)
        WHERE m.status IN ['success', 'recovered']
        RETURN m
        ORDER BY m.binding_affinity ASC
        LIMIT $limit
        """

        candidates = []

        with self.driver.session() as session:
            result = session.run(query, simulation_id=simulation_id, limit=limit)

            for record in result:
                mol = record["m"]
                candidates.append({
                    "id": mol.get("id"),
                    "name": mol.get("name"),
                    "smiles": mol.get("smiles"),
                    "target": mol.get("target"),
                    "binding_affinity": mol.get("binding_affinity"),
                    "lipinski_pass": mol.get("lipinski_pass"),
                    "toxicity_risk": mol.get("toxicity_risk"),
                    "synthetic_accessibility_score": mol.get("sas_score"),
                    "production_cost": mol.get("production_cost"),
                    "precursor_availability": mol.get("precursor_availability"),
                    "status": mol.get("status"),
                    "raw_energy": mol.get("raw_energy"),
                    "noise_detected": mol.get("noise_detected"),
                    "shield_applied": mol.get("shield_applied")
                })

        logger.info(f"Retrieved {len(candidates)} top candidates for simulation {simulation_id}")
        return candidates

    def get_simulation_stats(self, simulation_id: str) -> Dict:
        """
        Get statistics for a simulation.

        Args:
            simulation_id: Simulation ID

        Returns:
            Dict with counts of success, failure, recovered
        """
        query = """
        MATCH (s:Simulation {id: $simulation_id})-[:EVALUATED]->(m:Molecule)
        RETURN
            COUNT(m) as total,
            SUM(CASE WHEN m.status = 'success' THEN 1 ELSE 0 END) as success,
            SUM(CASE WHEN m.status = 'failed' THEN 1 ELSE 0 END) as failed,
            SUM(CASE WHEN m.status = 'recovered' THEN 1 ELSE 0 END) as recovered
        """

        with self.driver.session() as session:
            result = session.run(query, simulation_id=simulation_id)
            record = result.single()

            if record:
                return {
                    "total": record["total"],
                    "success": record["success"],
                    "failed": record["failed"],
                    "recovered": record["recovered"]
                }

        return {"total": 0, "success": 0, "failed": 0, "recovered": 0}

    # ========================================================================
    # LEGACY FUNCTION (Backward compatibility)
    # ========================================================================

    def save_molecule_to_graph(self, name: str, smiles: str, energy: float, status: str):
        """
        Legacy function for backward compatibility with existing API.

        Args:
            name: Molecule name
            smiles: SMILES string
            energy: Energy value
            status: Status string
        """
        query = """
        MERGE (m:Molecule {name: $name})
        SET m.smiles = $smiles, m.energy = $energy, m.status = $status
        RETURN m
        """

        try:
            with self.driver.session() as session:
                session.run(query, name=name, smiles=smiles, energy=energy, status=status)
                logger.info(f"Legacy: Saved {name} with status '{status}'")

        except Exception as e:
            logger.error(f"Legacy save error: {e}")


# ============================================================================
# GLOBAL INSTANCE (for simple usage)
# ============================================================================

_db_instance: Optional[MolShieldGraphDB] = None


def get_db() -> MolShieldGraphDB:
    """
    Get global database instance (singleton pattern).

    Returns:
        MolShieldGraphDB instance
    """
    global _db_instance

    if _db_instance is None:
        _db_instance = MolShieldGraphDB()

    return _db_instance


def close_db():
    """Close global database connection."""
    global _db_instance

    if _db_instance:
        _db_instance.close()
        _db_instance = None


# ============================================================================
# CONVENIENCE FUNCTIONS (for backward compatibility)
# ============================================================================

def save_molecule_to_graph(name: str, smiles: str, energy: float, status: str):
    """
    Legacy function for backward compatibility.

    Args:
        name: Molecule name
        smiles: SMILES string
        energy: Energy value
        status: Status string
    """
    db = get_db()
    db.save_molecule_to_graph(name, smiles, energy, status)


# ============================================================================
# CLI Testing
# ============================================================================

if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)

    print("\n🗄️ MolShield Neo4j Database Test\n")

    db = MolShieldGraphDB()

    # Create indexes
    db.create_indexes()

    # Test simulation
    sim_id = "test_sim_001"
    db.create_simulation(sim_id, "EGFR", "Test simulation")

    # Test molecule save
    test_molecule = {
        "id": "mol_001",
        "name": "Test_Compound_A",
        "smiles": "CC(C)Cc1ccc(cc1)C(C)C(O)=O",
        "target": "EGFR",
        "binding_affinity": -9.2,
        "lipinski_pass": True,
        "toxicity_risk": 0.12,
        "synthetic_accessibility_score": 3.5,
        "production_cost": 120.5,
        "precursor_availability": "High",
        "status": "recovered",
        "raw_energy": -850.2,
        "noise_detected": True,
        "shield_applied": True
    }

    db.save_molecule_evaluation(sim_id, test_molecule)

    # Test queries
    stats = db.get_simulation_stats(sim_id)
    print(f"\nSimulation Stats: {stats}")

    graph = db.get_simulation_graph(sim_id)
    print(f"\nGraph Elements: {len(graph['elements'])}")

    candidates = db.get_top_candidates(sim_id, limit=3)
    print(f"\nTop Candidates: {len(candidates)}")

    db.close()

    print("\n✅ Database test complete!")
