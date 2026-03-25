import React, { useState, useRef } from 'react';
import CytoscapeComponent from 'react-cytoscapejs';

/**
 * ThreatDashboard - Quantum Noise Shield Visualization
 *
 * Demonstrates error correction in distributed financial Monte Carlo simulations
 * using quantum error correction principles.
 */
const ThreatDashboard = () => {
  // ============================================================================
  // STATE MANAGEMENT
  // ============================================================================

  const [logs, setLogs] = useState([
    "> System initialized. Awaiting simulation data...",
    "> Monte Carlo engine ready. 6 parallel simulations active."
  ]);

  const [elements, setElements] = useState([
    // Central node - Financial Monte Carlo target
    {
      data: {
        id: 'center',
        label: 'Financial Monte Carlo'
      },
      classes: 'target-node'
    },

    // Child simulation nodes (6 parallel simulations)
    { data: { id: 'sim1', label: 'Sim 1' }, classes: 'pending-node' },
    { data: { id: 'sim2', label: 'Sim 2' }, classes: 'pending-node' },
    { data: { id: 'sim3', label: 'Sim 3' }, classes: 'pending-node' },
    { data: { id: 'sim4', label: 'Sim 4' }, classes: 'pending-node' },
    { data: { id: 'sim5', label: 'Sim 5' }, classes: 'pending-node' },
    { data: { id: 'sim6', label: 'Sim 6' }, classes: 'pending-node' },

    // Edges connecting simulations to center
    { data: { source: 'center', target: 'sim1' } },
    { data: { source: 'center', target: 'sim2' } },
    { data: { source: 'center', target: 'sim3' } },
    { data: { source: 'center', target: 'sim4' } },
    { data: { source: 'center', target: 'sim5' } },
    { data: { source: 'center', target: 'sim6' } }
  ]);

  const [noiseInjected, setNoiseInjected] = useState(false);
  const [shieldActivated, setShieldActivated] = useState(false);
  const logContainerRef = useRef(null);

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  const addLog = (message) => {
    setLogs(prev => {
      const newLogs = [...prev, message];
      // Auto-scroll to bottom
      setTimeout(() => {
        if (logContainerRef.current) {
          logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
      }, 10);
      return newLogs;
    });
  };

  const updateNodeClass = (nodeId, newClass, newLabel = null) => {
    setElements(prev => prev.map(el => {
      if (el.data.id === nodeId) {
        return {
          ...el,
          classes: newClass,
          data: {
            ...el.data,
            label: newLabel || el.data.label
          }
        };
      }
      return el;
    }));
  };

  // ============================================================================
  // BUTTON HANDLERS
  // ============================================================================

  const handleInjectNoise = () => {
    if (noiseInjected) {
      addLog("> WARNING: Noise already injected. Reset system to retry.");
      return;
    }

    addLog("> SYSTEM ALERT: Thermal noise detected in compute cluster.");
    addLog("> ERROR: Hardware fault in nodes sim2, sim4, sim5.");
    addLog("> Data corrupted. Computation integrity compromised.");

    // Simulate gradual corruption with timing
    setTimeout(() => updateNodeClass('sim2', 'corrupted-node'), 200);
    setTimeout(() => updateNodeClass('sim4', 'corrupted-node'), 400);
    setTimeout(() => updateNodeClass('sim5', 'corrupted-node'), 600);

    setNoiseInjected(true);
  };

  const handleActivateShield = () => {
    if (!noiseInjected) {
      addLog("> WARNING: No noise detected. Inject noise first to demonstrate shield.");
      return;
    }

    if (shieldActivated) {
      addLog("> Shield already active. Recovery complete.");
      return;
    }

    addLog("> SHIELD ACTIVATED: Quantum error correction protocol engaged.");
    addLog("> Analyzing syndrome signatures from redundant data...");
    addLog("> Decoding error patterns using stabilizer measurements...");

    // Simulate recovery with timing
    setTimeout(() => {
      updateNodeClass('sim2', 'clean-node', 'Recovered');
      addLog("> ✓ sim2 recovered successfully.");
    }, 500);

    setTimeout(() => {
      updateNodeClass('sim5', 'clean-node', 'Recovered');
      addLog("> ✓ sim5 recovered successfully.");
    }, 1000);

    setTimeout(() => {
      updateNodeClass('sim4', 'corrupted-node', 'Unrecoverable');
      addLog("> ✗ sim4 unrecoverable - error threshold exceeded.");
    }, 1500);

    setTimeout(() => {
      // Convert remaining pending nodes to clean
      updateNodeClass('sim1', 'clean-node');
      updateNodeClass('sim3', 'clean-node');
      updateNodeClass('sim6', 'clean-node');

      addLog("> SHIELD PROTOCOL COMPLETE:");
      addLog(">   - 5/6 simulations operational (83% success rate)");
      addLog(">   - 2/3 corrupted nodes recovered (67% recovery rate)");
      addLog(">   - System integrity restored. Ready for production.");
    }, 2000);

    setShieldActivated(true);
  };

  const handleReset = () => {
    setElements([
      { data: { id: 'center', label: 'Financial Monte Carlo' }, classes: 'target-node' },
      { data: { id: 'sim1', label: 'Sim 1' }, classes: 'pending-node' },
      { data: { id: 'sim2', label: 'Sim 2' }, classes: 'pending-node' },
      { data: { id: 'sim3', label: 'Sim 3' }, classes: 'pending-node' },
      { data: { id: 'sim4', label: 'Sim 4' }, classes: 'pending-node' },
      { data: { id: 'sim5', label: 'Sim 5' }, classes: 'pending-node' },
      { data: { id: 'sim6', label: 'Sim 6' }, classes: 'pending-node' },
      { data: { source: 'center', target: 'sim1' } },
      { data: { source: 'center', target: 'sim2' } },
      { data: { source: 'center', target: 'sim3' } },
      { data: { source: 'center', target: 'sim4' } },
      { data: { source: 'center', target: 'sim5' } },
      { data: { source: 'center', target: 'sim6' } }
    ]);

    setLogs([
      "> System reset complete.",
      "> Monte Carlo engine ready. 6 parallel simulations active."
    ]);

    setNoiseInjected(false);
    setShieldActivated(false);
  };

  // ============================================================================
  // CYTOSCAPE CONFIGURATION
  // ============================================================================

  const cytoscapeStylesheet = [
    // Target node (center) - Blue Hexagon
    {
      selector: '.target-node',
      style: {
        'background-color': '#3b82f6',
        'border-color': '#60a5fa',
        'border-width': 3,
        'shape': 'hexagon',
        'width': 80,
        'height': 80,
        'label': 'data(label)',
        'color': '#ffffff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': 12,
        'font-weight': 'bold',
        'text-outline-width': 2,
        'text-outline-color': '#1e40af',
        'transition-property': 'background-color, border-color',
        'transition-duration': '0.6s',
        'transition-timing-function': 'ease-in-out'
      }
    },

    // Pending nodes - Gray Circles
    {
      selector: '.pending-node',
      style: {
        'background-color': '#4b5563',
        'border-color': '#6b7280',
        'border-width': 2,
        'shape': 'ellipse',
        'width': 60,
        'height': 60,
        'label': 'data(label)',
        'color': '#d1d5db',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': 11,
        'text-outline-width': 1.5,
        'text-outline-color': '#1f2937',
        'transition-property': 'background-color, border-color, width, height',
        'transition-duration': '0.6s',
        'transition-timing-function': 'ease-in-out'
      }
    },

    // Corrupted nodes - Red Circles (pulsing effect)
    {
      selector: '.corrupted-node',
      style: {
        'background-color': '#ef4444',
        'border-color': '#dc2626',
        'border-width': 3,
        'shape': 'ellipse',
        'width': 65,
        'height': 65,
        'label': 'data(label)',
        'color': '#ffffff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': 11,
        'font-weight': 'bold',
        'text-outline-width': 2,
        'text-outline-color': '#7f1d1d',
        'transition-property': 'background-color, border-color, width, height',
        'transition-duration': '0.6s',
        'transition-timing-function': 'ease-in-out'
      }
    },

    // Clean nodes - Green Circles
    {
      selector: '.clean-node',
      style: {
        'background-color': '#10b981',
        'border-color': '#059669',
        'border-width': 3,
        'shape': 'ellipse',
        'width': 65,
        'height': 65,
        'label': 'data(label)',
        'color': '#ffffff',
        'text-valign': 'center',
        'text-halign': 'center',
        'font-size': 11,
        'font-weight': 'bold',
        'text-outline-width': 2,
        'text-outline-color': '#064e3b',
        'transition-property': 'background-color, border-color, width, height',
        'transition-duration': '0.6s',
        'transition-timing-function': 'ease-in-out'
      }
    },

    // Edges
    {
      selector: 'edge',
      style: {
        'width': 2,
        'line-color': '#374151',
        'target-arrow-color': '#374151',
        'target-arrow-shape': 'none',
        'curve-style': 'bezier',
        'opacity': 0.6,
        'transition-property': 'line-color, width',
        'transition-duration': '0.4s'
      }
    }
  ];

  const layout = {
    name: 'concentric',
    concentric: (node) => {
      return node.data('id') === 'center' ? 2 : 1;
    },
    levelWidth: () => 1,
    animate: true,
    animationDuration: 500,
    spacingFactor: 1.5,
    minNodeSpacing: 80,
    avoidOverlap: true
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="flex h-screen bg-gray-900 text-gray-100">
      {/* ====================================================================== */}
      {/* LEFT PANEL - Controls & Logs (30%) */}
      {/* ====================================================================== */}
      <div className="w-[30%] border-r border-gray-700 flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 to-blue-700 p-4 border-b border-gray-700">
          <h1 className="text-2xl font-bold text-white mb-1">
            🛡️ Quantum Noise Shield
          </h1>
          <p className="text-sm text-blue-200">
            Enterprise Compute Protection System
          </p>
        </div>

        {/* Control Panel */}
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold mb-3 text-gray-300">
            Control Panel
          </h2>

          <div className="space-y-3">
            {/* Inject Noise Button */}
            <button
              onClick={handleInjectNoise}
              disabled={noiseInjected}
              className={`
                w-full py-3 px-4 rounded-lg font-semibold text-white
                transition-all duration-300 transform hover:scale-[1.02]
                ${noiseInjected
                  ? 'bg-gray-700 cursor-not-allowed opacity-50'
                  : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 shadow-lg hover:shadow-red-500/50'
                }
              `}
            >
              ⚠️ Inject Hardware Noise
            </button>

            {/* Activate Shield Button */}
            <button
              onClick={handleActivateShield}
              disabled={!noiseInjected || shieldActivated}
              className={`
                w-full py-3 px-4 rounded-lg font-semibold text-white
                transition-all duration-300 transform hover:scale-[1.02]
                ${(!noiseInjected || shieldActivated)
                  ? 'bg-gray-700 cursor-not-allowed opacity-50'
                  : 'bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 shadow-lg hover:shadow-green-500/50'
                }
              `}
            >
              🛡️ Activate Quantum Shield
            </button>

            {/* Reset Button */}
            <button
              onClick={handleReset}
              className="
                w-full py-2 px-4 rounded-lg font-medium text-gray-300
                bg-gray-800 hover:bg-gray-700 border border-gray-600
                transition-all duration-200
              "
            >
              🔄 Reset System
            </button>
          </div>
        </div>

        {/* Status Indicators */}
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold mb-3 text-gray-300">
            System Status
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-gray-400">Noise Injection:</span>
              <span className={`font-semibold ${noiseInjected ? 'text-red-400' : 'text-gray-500'}`}>
                {noiseInjected ? '✓ Active' : '○ Inactive'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-gray-400">Shield Protocol:</span>
              <span className={`font-semibold ${shieldActivated ? 'text-green-400' : 'text-gray-500'}`}>
                {shieldActivated ? '✓ Engaged' : '○ Standby'}
              </span>
            </div>
          </div>
        </div>

        {/* Terminal Log Window */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="bg-gray-800 px-4 py-2 border-b border-gray-700">
            <h2 className="text-sm font-semibold text-gray-300">
              System Console
            </h2>
          </div>

          <div
            ref={logContainerRef}
            className="flex-1 overflow-y-auto bg-black p-4 font-mono text-xs leading-relaxed"
          >
            {logs.map((log, index) => (
              <div
                key={index}
                className={`mb-1 ${
                  log.includes('ERROR') || log.includes('ALERT') || log.includes('WARNING')
                    ? 'text-red-400'
                    : log.includes('SHIELD') || log.includes('✓')
                    ? 'text-green-400'
                    : log.includes('✗')
                    ? 'text-orange-400'
                    : 'text-gray-400'
                }`}
              >
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ====================================================================== */}
      {/* RIGHT PANEL - Cytoscape Graph (70%) */}
      {/* ====================================================================== */}
      <div className="w-[70%] flex flex-col">
        {/* Graph Header */}
        <div className="bg-gray-800 p-4 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white mb-1">
            Distributed Computation Network
          </h2>
          <p className="text-sm text-gray-400">
            Real-time visualization of Monte Carlo simulation cluster
          </p>
        </div>

        {/* Cytoscape Canvas */}
        <div className="flex-1 relative bg-gray-950">
          <CytoscapeComponent
            elements={elements}
            style={{ width: '100%', height: '100%' }}
            stylesheet={cytoscapeStylesheet}
            layout={layout}
            cy={(cy) => {
              // Optional: Add interactivity
              cy.on('tap', 'node', (evt) => {
                const node = evt.target;
                console.log('Node clicked:', node.data());
              });
            }}
          />

          {/* Legend */}
          <div className="absolute bottom-6 right-6 bg-gray-800/95 backdrop-blur-sm border border-gray-700 rounded-lg p-4 shadow-2xl">
            <h3 className="text-sm font-semibold mb-3 text-gray-300">Legend</h3>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-blue-500 border-2 border-blue-400 rounded-sm"></div>
                <span className="text-gray-300">Target System</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-gray-600 border-2 border-gray-500 rounded-full"></div>
                <span className="text-gray-300">Pending</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-red-500 border-2 border-red-600 rounded-full"></div>
                <span className="text-gray-300">Corrupted</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 bg-green-500 border-2 border-green-600 rounded-full"></div>
                <span className="text-gray-300">Clean/Recovered</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ThreatDashboard;
