from neo4j import GraphDatabase

# These match the Docker credentials you just set up
URI = "bolt://localhost:7687"
AUTH = ("neo4j", "hackathon123")

def save_molecule_to_graph(name: str, smiles: str, energy: float, status: str):
    """Creates or updates a molecule node in the graph."""
    driver = GraphDatabase.driver(URI, auth=AUTH)
    
    query = """
    MERGE (m:Molecule {name: $name})
    SET m.smiles = $smiles, m.energy = $energy, m.status = $status
    RETURN m
    """
    
    try:
        with driver.session() as session:
            session.run(query, name=name, smiles=smiles, energy=energy, status=status)
            print(f"Graph updated: {name} saved with status '{status}'")
    except Exception as e:
        print(f"Database Error: {e}")
    finally:
        driver.close()
