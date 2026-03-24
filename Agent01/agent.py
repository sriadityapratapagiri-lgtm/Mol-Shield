import os
import json
from google import genai
from google.genai import types
from dotenv import load_dotenv

# Load the .env file safely
load_dotenv()
api_key = os.environ.get("GOOGLE_API_KEY")

if not api_key:
    print("CRITICAL ERROR: Could not find GOOGLE_API_KEY in the .env file.")
    exit(1)

# Initialize the modern Client
client = genai.Client(api_key=api_key)

def get_molecule_from_agent(user_prompt: str) -> dict:
    """
    Takes the user's target (e.g., 'KRAS inhibitor') and uses Gemini to 
    generate a valid chemical candidate in strict JSON format.
    """
    
    # The New MolShield System Prompt
    system_instruction = """
    You are the orchestration brain for 'MolShield ML', a quantum error-correction pipeline for drug discovery.
    Analyze the user's prompt (e.g., a disease target or protein). 
    Identify ONE valid, scientifically accurate chemical compound to act as an inhibitor/drug for that target.
    You MUST return ONLY a raw JSON object with no markdown formatting, no code blocks, and no conversational text.
    
    Required JSON Schema:
    {
        "molecule_name": "String (Name of the drug/compound)",
        "smiles": "String (The valid SMILES representation of the molecule)"
    }
    """
    
    # Configure the chat for strict JSON output
    config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        temperature=0.2, # Keep it low for factual chemical retrieval
        response_mime_type="application/json", # Forces Gemini to ONLY output valid JSON
    )
    
    try:
        # We use Gemini 2.5 Flash for the fastest response time in the UI
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=user_prompt,
            config=config
        )
        
        # Parse the JSON string into a Python dictionary
        agent_data = json.loads(response.text)
        return agent_data
        
    except Exception as e:
        print(f"\n[Agent Error] Failed to generate or parse response: {e}")
        # Fallback safeguard so the demo never crashes live
        return {
            "molecule_name": "Sotorasib (Fallback)", 
            "smiles": "C1=CC=C(C=C1)C(C2=CC=CC=C2)N3CCN(CC3)C(=O)C4=CC=CC=C4C(F)(F)F"
        }

# Quick local test if you run this file directly
if __name__ == "__main__":
    print("Testing MolShield Agent...")
    result = get_molecule_from_agent("Find me a KRAS Mutation Inhibitor for lung cancer.")
    print(f"Result: {result}")
