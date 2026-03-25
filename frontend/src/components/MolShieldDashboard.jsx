import React, { useState, useEffect, useCallback, useRef } from 'react';
import CytoscapeComponent from 'react-cytoscapejs';
import {
  Terminal,
  Upload,
  AlertTriangle,
  Shield,
  CheckCircle2,
  PlayCircle,
  FileText
} from 'lucide-react';

/**
 * MolShield-ML Enterprise Control Dashboard
 *
 * High-performance quantum computation threat detection and mitigation interface.
 * Progresses through 5 distinct states with full state machine logic.
 */
const MolShieldDashboard = () => {
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================

  // State machine: 'intake' | 'computing' | 'results' | 'alert' | 'recovered'
  const [currentState, setCurrentState] = useState('intake');

  // Form inputs
  const [targetPayload, setTargetPayload] = useState('');
  const [uploadedFile, setUploadedFile] = useState(null);

  // Computation logs
  const [logs, setLogs] = useState([]);
  const logContainerRef = useRef(null);

  // Graph elements
  const [graphElements, setGraphElements] = useState([]);

  // Drag & drop state
  const [isDragging, setIsDragging] = useState(false);

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  const addLog = useCallback((message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    setLogs(prev => [...prev, { timestamp, message, type }]);

    // Auto-scroll to bottom
    setTimeout(() => {
      if (logContainerRef.current) {
        logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
      }
    }, 50);
  }, []);

  const initializeGraph = useCallback(() => {
    const elements = [
      // Central node
      {
        data: { id: 'base', label: 'Base_State_00' },
        classes: 'base-node'
      },

      // Success node
      {
        data: { id: 'success', label: 'STATUS_200_OK' },
        classes: 'success-node'
      },

      // Natural failure nodes
      {
        data: { id: 'fail1', label: 'ERR_MATH_INVALID' },
        classes: 'failure-node'
      },
      {
        data: { id: 'fail2', label: 'ERR_MATH_INVALID' },
        classes: 'failure-node'
      },

      // Corruption nodes (will be animated)
      {
        data: { id: 'corrupt1', label: 'ERR_DECOHERENCE_DETECTED' },
        classes: 'corrupted-node'
      },
      {
        data: { id: 'corrupt2', label: 'ERR_DECOHERENCE_DETECTED' },
        classes: 'corrupted-node'
      },

      // Edges
      { data: { source: 'base', target: 'success' } },
      { data: { source: 'base', target: 'fail1' } },
      { data: { source: 'base', target: 'fail2' } },
      { data: { source: 'base', target: 'corrupt1' } },
      { data: { source: 'base', target: 'corrupt2' } }
    ];

    setGraphElements(elements);
  }, []);

  const recoverCorruptedNodes = useCallback(() => {
    setGraphElements(prev => prev.map(el => {
      if (el.data.id === 'corrupt1' || el.data.id === 'corrupt2') {
        return {
          ...el,
          data: { ...el.data, label: 'RECOVERED_VIA_SHIELD' },
          classes: 'recovered-node'
        };
      }
      return el;
    }));
  }, []);

  // ============================================================================
  // STATE MACHINE LOGIC
  // ============================================================================

  const executeQuantumEvaluation = useCallback(() => {
    if (!targetPayload || !uploadedFile) {
      alert('Please provide both a target payload and upload a dataset.');
      return;
    }

    // STATE 1 → STATE 2: Transition to computing
    setCurrentState('computing');
    setLogs([]);

    addLog('[SYS] Quantum evaluation initiated', 'info');

    setTimeout(() => {
      addLog('[SYS] Ingesting matrix dimensions...', 'info');
    }, 300);

    setTimeout(() => {
      addLog('[SYS] Loading dataset: ' + uploadedFile.name, 'info');
    }, 600);

    setTimeout(() => {
      addLog('[SYS] Initializing quantum state vectors...', 'info');
    }, 900);

    setTimeout(() => {
      addLog('[SYS] Evaluating computational possibilities...', 'info');
    }, 1200);

    setTimeout(() => {
      addLog('[SYS] Running Monte Carlo simulations (n=10000)...', 'info');
    }, 1500);

    setTimeout(() => {
      addLog('[SYS] Analyzing execution pathways...', 'info');
    }, 1800);

    // STATE 2 → STATE 3: Show results graph
    setTimeout(() => {
      addLog('[SYS] Computation complete. Generating topology map...', 'success');
      initializeGraph();
      setCurrentState('results');

      // STATE 3 → STATE 4: Trigger alert immediately
      setTimeout(() => {
        addLog('[ALERT] Thermal noise detected in pathways #4 and #5', 'error');
        setCurrentState('alert');
      }, 500);
    }, 2000);
  }, [targetPayload, uploadedFile, addLog, initializeGraph]);

  const deploySyndromeDecoding = useCallback(() => {
    addLog('[SHIELD] Deploying quantum error correction protocol...', 'info');

    setTimeout(() => {
      addLog('[SHIELD] Analyzing syndrome signatures...', 'info');
    }, 300);

    setTimeout(() => {
      addLog('[SHIELD] Applying stabilizer measurements...', 'info');
    }, 600);

    setTimeout(() => {
      addLog('[SHIELD] Filtering hardware noise artifacts...', 'info');
    }, 900);

    // STATE 4 → STATE 5: Recovery
    setTimeout(() => {
      recoverCorruptedNodes();
      addLog('[SUCCESS] Hardware noise successfully filtered. Data integrity restored.', 'success');
      setCurrentState('recovered');
    }, 1200);
  }, [addLog, recoverCorruptedNodes]);

  // ============================================================================
  // FILE UPLOAD HANDLERS
  // ============================================================================

  const handleDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const file = files[0];
      const ext = file.name.split('.').pop().toLowerCase();

      if (ext === 'csv' || ext === 'txt') {
        setUploadedFile(file);
      } else {
        alert('Please upload a .csv or .txt file');
      }
    }
  };

  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadedFile(file);
    }
  };

  const resetDashboard = () => {
    setCurrentState('intake');
    setTargetPayload('');
    setUploadedFile(null);
    setLogs([]);
    setGraphElements([]);
  };

  // ============================================================================
  // CYTOSCAPE CONFIGURATION
  // ============================================================================

  const cytoscapeStylesheet = [
    // Base node (center) - Blue Hexagon
    {
      selector: '.base-node',
      style: {
        'background-color': '#3b82f6',
        'border-width': 2,
        'border-color': '#60a5fa',
        'shape': 'hexagon',
        'width': 90,
        'height': 90,
        'label': 'data(label)',
        'color': '#ffffff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-family': 'monospace',
        'font-size': 11,
        'font-weight': 'bold',
        'text-outline-width': 2,
        'text-outline-color': '#1e3a8a'
      }
    },

    // Success node - Emerald Circle
    {
      selector: '.success-node',
      style: {
        'background-color': '#10b981',
        'border-width': 2,
        'border-color': '#34d399',
        'shape': 'ellipse',
        'width': 70,
        'height': 70,
        'label': 'data(label)',
        'color': '#ffffff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-family': 'monospace',
        'font-size': 9,
        'font-weight': 'bold',
        'text-outline-width': 1.5,
        'text-outline-color': '#064e3b'
      }
    },

    // Failure nodes - Slate Gray Circle
    {
      selector: '.failure-node',
      style: {
        'background-color': '#64748b',
        'border-width': 2,
        'border-color': '#94a3b8',
        'shape': 'ellipse',
        'width': 70,
        'height': 70,
        'label': 'data(label)',
        'color': '#e2e8f0',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-family': 'monospace',
        'font-size': 9,
        'text-outline-width': 1.5,
        'text-outline-color': '#1e293b'
      }
    },

    // Corrupted nodes - Crimson Circle with animation
    {
      selector: '.corrupted-node',
      style: {
        'background-color': '#ef4444',
        'border-width': 3,
        'border-color': '#dc2626',
        'shape': 'ellipse',
        'width': 75,
        'height': 75,
        'label': 'data(label)',
        'color': '#ffffff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-family': 'monospace',
        'font-size': 8,
        'font-weight': 'bold',
        'text-outline-width': 2,
        'text-outline-color': '#7f1d1d',
        'transition-property': 'background-color, border-color, width, height',
        'transition-duration': '0.3s'
      }
    },

    // Recovered nodes - Emerald Circle
    {
      selector: '.recovered-node',
      style: {
        'background-color': '#10b981',
        'border-width': 3,
        'border-color': '#34d399',
        'shape': 'ellipse',
        'width': 75,
        'height': 75,
        'label': 'data(label)',
        'color': '#ffffff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-family': 'monospace',
        'font-size': 8,
        'font-weight': 'bold',
        'text-outline-width': 2,
        'text-outline-color': '#064e3b',
        'transition-property': 'background-color, border-color',
        'transition-duration': '0.6s'
      }
    },

    // Edges
    {
      selector: 'edge',
      style: {
        'width': 2,
        'line-color': '#374151',
        'target-arrow-shape': 'none',
        'curve-style': 'bezier',
        'opacity': 0.5
      }
    }
  ];

  const cytoscapeLayout = {
    name: 'concentric',
    concentric: (node) => node.data('id') === 'base' ? 2 : 1,
    levelWidth: () => 1,
    animate: true,
    animationDuration: 500,
    spacingFactor: 1.5,
    minNodeSpacing: 100
  };

  // ============================================================================
  // CSS ANIMATION FOR JITTER EFFECT
  // ============================================================================

  useEffect(() => {
    // Inject keyframes for jitter animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes jitter {
        0%, 100% { transform: translate(0, 0); }
        10% { transform: translate(-2px, -1px); }
        20% { transform: translate(2px, 1px); }
        30% { transform: translate(-1px, 2px); }
        40% { transform: translate(1px, -2px); }
        50% { transform: translate(-2px, 1px); }
        60% { transform: translate(2px, -1px); }
        70% { transform: translate(-1px, -2px); }
        80% { transform: translate(1px, 2px); }
        90% { transform: translate(-2px, -1px); }
      }

      .jitter-animation {
        animation: jitter 0.3s infinite;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  // Apply jitter animation to corrupted nodes
  useEffect(() => {
    if (currentState === 'alert') {
      const timer = setInterval(() => {
        const corruptedNodes = document.querySelectorAll('canvas');
        // Animation is handled via CSS class on parent container
      }, 100);

      return () => clearInterval(timer);
    }
  }, [currentState]);

  // ============================================================================
  // RENDER: STATE 1 - INTAKE
  // ============================================================================

  if (currentState === 'intake') {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 p-8">
        {/* Header */}
        <div className="max-w-7xl mx-auto mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Terminal className="w-8 h-8 text-emerald-500" />
            <h1 className="text-3xl font-bold tracking-tight">MolShield-ML</h1>
          </div>
          <p className="text-gray-400 font-mono text-sm">
            High-Performance Quantum Computation Threat Detection Interface
          </p>
        </div>

        {/* Dual Panel Layout */}
        <div className="max-w-7xl mx-auto grid grid-cols-2 gap-6">
          {/* Left Panel - Configuration */}
          <div className="border border-gray-800 bg-gray-900/50 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Terminal className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-semibold">Configuration</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-mono text-gray-400 mb-2">
                  Target Simulation Payload
                </label>
                <input
                  type="text"
                  value={targetPayload}
                  onChange={(e) => setTargetPayload(e.target.value)}
                  placeholder="quantum_matrix_v2.1"
                  className="w-full bg-gray-950 border border-gray-800 px-4 py-3 font-mono text-sm
                           focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50
                           transition-all"
                />
              </div>

              <div className="pt-2">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="w-4 h-4 text-gray-400" />
                  <span className="text-sm font-mono text-gray-400">
                    System Parameters
                  </span>
                </div>
                <div className="bg-gray-950 border border-gray-800 p-3 space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-500">CPU_CORES:</span>
                    <span className="text-gray-300">64</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-500">MEM_ALLOCATED:</span>
                    <span className="text-gray-300">128GB</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-500">QUBITS:</span>
                    <span className="text-gray-300">512</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-gray-500">ERROR_THRESHOLD:</span>
                    <span className="text-gray-300">0.01%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - File Upload */}
          <div className="border border-gray-800 bg-gray-900/50 p-6">
            <div className="flex items-center gap-2 mb-4">
              <Upload className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-semibold">Dataset Ingestion</h2>
            </div>

            <input
              type="file"
              id="file-upload"
              accept=".csv,.txt"
              onChange={handleFileInput}
              className="hidden"
            />

            <label
              htmlFor="file-upload"
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              className={`
                block border-2 border-dashed h-64 flex flex-col items-center justify-center
                cursor-pointer transition-all
                ${isDragging
                  ? 'border-emerald-500 bg-emerald-500/5'
                  : uploadedFile
                    ? 'border-emerald-700 bg-emerald-900/20'
                    : 'border-gray-800 bg-gray-950 hover:border-gray-700'
                }
              `}
            >
              {uploadedFile ? (
                <div className="text-center">
                  <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                  <p className="font-mono text-sm text-gray-300 mb-1">
                    {uploadedFile.name}
                  </p>
                  <p className="font-mono text-xs text-gray-500">
                    {(uploadedFile.size / 1024).toFixed(2)} KB
                  </p>
                  <p className="font-mono text-xs text-emerald-500 mt-2">
                    Ready for ingestion
                  </p>
                </div>
              ) : (
                <div className="text-center">
                  <Upload className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                  <p className="font-mono text-sm text-gray-400 mb-1">
                    Drop dataset file here
                  </p>
                  <p className="font-mono text-xs text-gray-600">
                    Accepts: .csv, .txt
                  </p>
                </div>
              )}
            </label>

            {uploadedFile && (
              <div className="mt-4 p-3 bg-gray-950 border border-gray-800">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono text-gray-500">DATA_INTEGRITY:</span>
                  <span className="text-xs font-mono text-emerald-500">VERIFIED ✓</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Execute Button */}
        <div className="max-w-7xl mx-auto mt-6">
          <button
            onClick={executeQuantumEvaluation}
            disabled={!targetPayload || !uploadedFile}
            className={`
              w-full py-4 font-mono font-bold text-sm tracking-wider
              flex items-center justify-center gap-3
              transition-all border-2
              ${targetPayload && uploadedFile
                ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-500/20'
                : 'bg-gray-900 border-gray-800 text-gray-600 cursor-not-allowed'
              }
            `}
          >
            <PlayCircle className="w-5 h-5" />
            EXECUTE QUANTUM EVALUATION
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: STATE 2 - COMPUTING
  // ============================================================================

  if (currentState === 'computing') {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 p-8">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex items-center gap-3 mb-8">
            <Terminal className="w-8 h-8 text-emerald-500 animate-pulse" />
            <h1 className="text-2xl font-bold">Quantum Evaluation In Progress</h1>
          </div>

          {/* Terminal Log */}
          <div className="border border-gray-800 bg-black shadow-2xl">
            <div className="border-b border-gray-800 px-4 py-2 bg-gray-900">
              <span className="font-mono text-xs text-gray-500">
                molshield-ml@quantum-cluster:~/$
              </span>
            </div>

            <div
              ref={logContainerRef}
              className="p-6 h-96 overflow-y-auto font-mono text-sm space-y-2"
            >
              {logs.map((log, idx) => (
                <div key={idx} className="flex gap-3">
                  <span className="text-gray-600">[{log.timestamp}]</span>
                  <span className={
                    log.type === 'error' ? 'text-red-400' :
                    log.type === 'success' ? 'text-emerald-400' :
                    'text-gray-300'
                  }>
                    {log.message}
                  </span>
                </div>
              ))}

              <div className="flex items-center gap-2 text-gray-600 animate-pulse">
                <span>▊</span>
                <span>Processing...</span>
              </div>
            </div>
          </div>

          {/* Progress Indicator */}
          <div className="mt-6 border border-gray-800 bg-gray-900/50 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="font-mono text-xs text-gray-400">COMPUTATION_PROGRESS</span>
              <span className="font-mono text-xs text-emerald-500">ACTIVE</span>
            </div>
            <div className="w-full bg-gray-950 h-2 overflow-hidden">
              <div className="h-full bg-emerald-600 animate-pulse" style={{ width: '60%' }}></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: STATE 3, 4, 5 - RESULTS / ALERT / RECOVERED
  // ============================================================================

  if (currentState === 'results' || currentState === 'alert' || currentState === 'recovered') {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Terminal className="w-8 h-8 text-emerald-500" />
              <h1 className="text-2xl font-bold">Execution Topology Map</h1>
            </div>
            <button
              onClick={resetDashboard}
              className="px-4 py-2 border border-gray-800 bg-gray-900 hover:bg-gray-800
                       font-mono text-xs transition-all"
            >
              RESET_SESSION
            </button>
          </div>

          {/* Graph Container */}
          <div className="border border-gray-800 bg-black mb-6 relative overflow-hidden"
               style={{ height: '500px' }}>
            <div className={currentState === 'alert' ? 'jitter-animation' : ''}>
              <CytoscapeComponent
                elements={graphElements}
                stylesheet={cytoscapeStylesheet}
                layout={cytoscapeLayout}
                style={{ width: '100%', height: '500px' }}
              />
            </div>

            {/* Legend */}
            <div className="absolute top-4 right-4 bg-gray-900/95 border border-gray-800 p-3 backdrop-blur-sm">
              <h3 className="text-xs font-mono text-gray-400 mb-2">NODE_LEGEND</h3>
              <div className="space-y-1 text-xs font-mono">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 border border-blue-400"></div>
                  <span className="text-gray-300">Base State</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-emerald-500 rounded-full"></div>
                  <span className="text-gray-300">Success</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-slate-500 rounded-full"></div>
                  <span className="text-gray-300">Natural Failure</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-gray-300">Corrupted</span>
                </div>
              </div>
            </div>
          </div>

          {/* Alert Panel (STATE 4) */}
          {currentState === 'alert' && (
            <div className="border-2 border-red-500 bg-red-950/30 p-6 shadow-lg shadow-red-500/10
                          animate-pulse">
              <div className="flex items-start gap-4">
                <AlertTriangle className="w-8 h-8 text-red-500 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-red-400 mb-2">
                    CRITICAL: Quantum Thermal Noise Detected
                  </h2>
                  <p className="font-mono text-sm text-gray-300 mb-4">
                    Hardware decoherence detected in execution pathways #4 and #5.
                    Data integrity compromised. Error correction required.
                  </p>

                  <button
                    onClick={deploySyndromeDecoding}
                    className="px-6 py-3 bg-emerald-600 border-2 border-emerald-500 text-white
                             font-mono font-bold text-sm hover:bg-emerald-500
                             flex items-center gap-3 transition-all
                             shadow-lg shadow-emerald-500/20"
                  >
                    <Shield className="w-5 h-5" />
                    DEPLOY SYNDROME DECODING (FILTER NOISE & RE-EVALUATE)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Recovery Success (STATE 5) */}
          {currentState === 'recovered' && (
            <div className="border-2 border-emerald-500 bg-emerald-950/30 p-6 shadow-lg shadow-emerald-500/10">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-500 flex-shrink-0 mt-1" />
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-emerald-400 mb-2">
                    Recovery Complete
                  </h2>
                  <p className="font-mono text-sm text-gray-300">
                    Quantum error correction successfully applied. Data integrity restored.
                    System operational.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* System Console */}
          <div className="border border-gray-800 bg-black mt-6">
            <div className="border-b border-gray-800 px-4 py-2 bg-gray-900 flex justify-between">
              <span className="font-mono text-xs text-gray-500">SYSTEM_CONSOLE</span>
              <span className="font-mono text-xs text-emerald-500">LIVE</span>
            </div>

            <div
              ref={logContainerRef}
              className="p-4 h-48 overflow-y-auto font-mono text-xs space-y-1"
            >
              {logs.map((log, idx) => (
                <div key={idx} className="flex gap-3">
                  <span className="text-gray-600">[{log.timestamp}]</span>
                  <span className={
                    log.type === 'error' ? 'text-red-400' :
                    log.type === 'success' ? 'text-emerald-400' :
                    'text-gray-400'
                  }>
                    {log.message}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default MolShieldDashboard;
