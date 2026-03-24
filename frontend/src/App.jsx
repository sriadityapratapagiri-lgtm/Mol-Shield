import React, { useState } from 'react';
import axios from 'axios';
import CytoscapeComponent from 'react-cytoscapejs';

function App() {
  const [target, setTarget] = useState('KRAS Mutation Inhibitor');
  const [logs, setLogs] = useState(["System Ready. Waiting for input..."]);
  const [loading, setLoading] = useState(false);
  
  // Initial Graph State (Just the central target node)
  const [graphElements, setGraphElements] = useState([
    { data: { id: 'target', label: 'Disease Target\n(KRAS)' }, classes: 'target-node' }
  ]);

  const addLog = (message) => {
    setLogs(prev => [...prev, message]);
  };

  const handleRunSimulation = async () => {
    setLoading(true);
    setLogs([]); // Clear old logs
    addLog(`[Agent] Searching for candidates for: ${target}...`);
    
    // Simulating the Agent picking a molecule for the demo
    const moleculeName = "Sotorasib-Variant";
    const dummySmiles = "C1=CC=C(C=C1)C..."; 
    
    setTimeout(() => addLog(`[Agent] Candidate found: ${moleculeName}.`), 800);
    setTimeout(() => addLog(`[Hardware] Mapping to Qiskit Aer Simulator...`), 1600);
    setTimeout(() => addLog(`[Hardware] Running VQE. Warning: High thermal noise detected.`), 2400);

    try {
      // Make the actual call to your live FastAPI backend!
      const response = await axios.post('http://localhost:8000/api/v1/evaluate', {
        molecule_name: moleculeName,
        smiles: dummySmiles
      });

      const data = response.data;
      
      // Update logs with the real quantum results
      addLog(`[MolShield] Intercepted corrupted quantum state.`);
      addLog(`[MolShield] Syndrome Error Signature Detected: ${data.error_signature_detected}`);
      addLog(`[MolShield] Firing dynamic correction gates...`);
      addLog(`[MolShield] Final State Recovered: ${data.final_quantum_state} (${data.graph_status})`);
      
      // Add the new molecule to the graph and connect it to the target
      const newNodeId = `mol-${Date.now()}`;
      setGraphElements(prev => [
        ...prev,
        { 
          data: { id: newNodeId, label: `${moleculeName}\nState: ${data.final_quantum_state}` }, 
          classes: data.graph_status === 'Clean' ? 'clean-node' : 'corrupted-node' 
        },
        { 
          data: { source: 'target', target: newNodeId } 
        }
      ]);

    } catch (error) {
      addLog(`[ERROR] API Connection Failed. Is the FastAPI server running?`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Cytoscape Stylesheet
  const cyStylesheet = [
    {
      selector: 'node',
      style: {
        'label': 'data(label)',
        'text-wrap': 'wrap',
        'text-valign': 'center',
        'color': '#ffffff',
        'font-size': '12px',
        'width': 100,
        'height': 100,
      }
    },
    {
      selector: '.target-node',
      style: { 'background-color': '#3b82f6', 'shape': 'hexagon' } // Blue Hexagon
    },
    {
      selector: '.clean-node',
      style: { 'background-color': '#10b981' } // Green Circle
    },
    {
      selector: '.corrupted-node',
      style: { 'background-color': '#ef4444' } // Red Circle
    },
    {
      selector: 'edge',
      style: {
        'width': 3,
        'line-color': '#4b5563',
        'target-arrow-color': '#4b5563',
        'target-arrow-shape': 'triangle',
        'curve-style': 'bezier'
      }
    }
  ];

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col font-sans">
      {/* Header */}
      <header className="p-6 border-b border-gray-800">
        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
          MolShield ML
        </h1>
        <p className="text-gray-400 text-sm mt-1">Quantum Error Correction Infrastructure</p>
      </header>

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* Left Panel: Controls & Logs */}
        <div className="w-1/3 p-6 flex flex-col border-r border-gray-800 bg-gray-950">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-400 mb-2">Disease Target / Prompt</label>
            <input 
              type="text" 
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded p-3 text-white focus:outline-none focus:border-blue-500"
            />
            <button 
              onClick={handleRunSimulation}
              disabled={loading}
              className={`w-full mt-4 p-3 rounded font-bold transition-colors ${loading ? 'bg-gray-600 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500'}`}
            >
              {loading ? 'Running Quantum Sim...' : 'Generate & Shield'}
            </button>
          </div>

          <div className="flex-1 bg-black border border-gray-800 rounded p-4 font-mono text-sm overflow-y-auto">
            <h3 className="text-gray-500 mb-3 border-b border-gray-800 pb-2">TERMINAL OUTPUT</h3>
            {logs.map((log, index) => (
              <div key={index} className={`mb-2 ${log.includes('MolShield') ? 'text-emerald-400' : log.includes('Warning') ? 'text-yellow-400' : 'text-gray-300'}`}>
                > {log}
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel: Graph Canvas */}
        <div className="w-2/3 relative bg-gray-900">
          <CytoscapeComponent 
            elements={graphElements} 
            stylesheet={cyStylesheet}
            style={{ width: '100%', height: '100%' }} 
            layout={{ name: 'cose', padding: 50 }} // Auto-arranges nodes neatly
          />
        </div>

      </div>
    </div>
  );
}

export default App;
