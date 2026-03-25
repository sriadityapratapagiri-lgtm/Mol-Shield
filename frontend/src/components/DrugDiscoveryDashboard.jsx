import React, { useState, useRef, useEffect, useCallback } from 'react';
import CytoscapeComponent from 'react-cytoscapejs';
import MoleculeCard from './MoleculeCard';
import { useSimulation } from '../hooks/useSimulation';

// ============================================================================
// CONSTANTS
// ============================================================================

const EXAMPLE_PROMPTS = [
  'Find drug candidates for EGFR in lung cancer',
  'Discover BCL-2 inhibitors for lymphoma',
  'Identify KRAS G12C inhibitors for pancreatic cancer',
];

const STEPS = ['Prompt', 'Simulation', 'Graph', 'Scorecard'];

// ============================================================================
// CYTOSCAPE STYLESHEET
// ============================================================================

const CY_STYLE = [
  {
    selector: '.target-node',
    style: {
      'background-color': '#00d4ff',
      'border-width': 3,
      'border-color': '#00ffff',
      shape: 'hexagon',
      width: 85,
      height: 85,
      label: 'data(label)',
      color: '#000',
      'text-valign': 'center',
      'text-halign': 'center',
      'font-family': 'monospace',
      'font-size': 12,
      'font-weight': 'bold',
      'text-outline-width': 0,
    },
  },
  {
    selector: '.success-node',
    style: {
      'background-color': '#22c55e',
      'border-width': 2,
      'border-color': '#4ade80',
      shape: 'ellipse',
      width: 48,
      height: 48,
      label: 'data(label)',
      color: '#fff',
      'text-valign': 'bottom',
      'text-halign': 'center',
      'font-family': 'monospace',
      'font-size': 8,
      'text-margin-y': 4,
      'text-outline-width': 1,
      'text-outline-color': '#052e16',
    },
  },
  {
    selector: '.recovered-node',
    style: {
      'background-color': '#00ffb3',
      'border-width': 3,
      'border-color': '#00ffd0',
      shape: 'ellipse',
      width: 58,
      height: 58,
      label: 'data(label)',
      color: '#000',
      'text-valign': 'bottom',
      'text-halign': 'center',
      'font-family': 'monospace',
      'font-size': 8,
      'text-margin-y': 4,
      'text-outline-width': 1,
      'text-outline-color': '#003322',
    },
  },
  {
    selector: '.failure-node',
    style: {
      'background-color': '#374151',
      'border-width': 2,
      'border-color': '#6b7280',
      shape: 'ellipse',
      width: 42,
      height: 42,
      label: 'data(label)',
      color: '#9ca3af',
      'text-valign': 'bottom',
      'text-halign': 'center',
      'font-family': 'monospace',
      'font-size': 7,
      'text-margin-y': 4,
      'text-outline-width': 1,
      'text-outline-color': '#111827',
    },
  },
  {
    selector: 'edge',
    style: {
      width: 1.5,
      'line-color': 'rgba(0,212,255,0.15)',
      'target-arrow-shape': 'none',
      'curve-style': 'bezier',
      opacity: 0.6,
    },
  },
  {
    selector: '.recovered-edge',
    style: {
      'line-color': 'rgba(0,255,179,0.4)',
      width: 2,
    },
  },
  {
    selector: '.success-edge',
    style: {
      'line-color': 'rgba(34,197,94,0.3)',
      width: 1.5,
    },
  },
];

const CY_LAYOUT = {
  name: 'concentric',
  concentric: (node) => (node.hasClass('target-node') ? 10 : 1),
  levelWidth: () => 1,
  animate: true,
  animationDuration: 700,
  spacingFactor: 1.4,
  minNodeSpacing: 30,
};

// ============================================================================
// STEP STEPPER
// ============================================================================

function Stepper({ currentStep }) {
  return (
    <div className="state-stepper">
      {STEPS.map((label, i) => {
        const done = i < currentStep;
        const active = i === currentStep;
        return (
          <React.Fragment key={label}>
            <div className="step-item">
              <div className={`step-dot ${done ? 'done' : active ? 'active' : ''}`}>
                {done ? '✓' : i + 1}
              </div>
              <span className={`step-label ${active ? 'active' : ''}`}>{label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`step-connector ${done ? 'done' : ''}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ============================================================================
// STATE 1 — PROMPT INPUT
// ============================================================================

function PromptState({ onStart }) {
  const [prompt, setPrompt] = useState('');
  const [numCandidates, setNumCandidates] = useState(20);

  return (
    <div className="prompt-section">
      <Stepper currentStep={0} />

      <div className="glass-card">
        <div className="prompt-hero">
          <h1>Quantum Drug Discovery</h1>
          <p>
            Describe your target protein or disease. MolShield will evaluate candidate
            molecules using quantum simulation and recover the best ones from hardware noise.
          </p>
        </div>

        <div className="prompt-input-wrap" style={{ marginTop: 28 }}>
          <textarea
            className="prompt-textarea"
            placeholder="e.g. Find drug candidates targeting EGFR in non-small cell lung cancer"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
          />

          <div className="prompt-row">
            <label className="prompt-num-label" htmlFor="num-candidates">
              Candidates:
            </label>
            <input
              id="num-candidates"
              type="number"
              className="prompt-num-input"
              value={numCandidates}
              min={5}
              max={50}
              onChange={(e) => setNumCandidates(Number(e.target.value))}
            />
            <button
              className="btn btn-primary btn-discover"
              disabled={!prompt.trim()}
              onClick={() => onStart(prompt.trim(), numCandidates)}
            >
              <span>⚡</span> Start Discovery
            </button>
          </div>

          <div className="example-prompts">
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                className="example-chip"
                onClick={() => setPrompt(ex)}
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// STATE 2 — SIMULATION RUNNING
// ============================================================================

function SimulationState({ logs, progress, status, onViewGraph }) {
  const logRef = useRef(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [logs]);

  const getLogClass = (line) => {
    if (line.startsWith('[SHIELD]')) return 'shield';
    if (line.startsWith('[RESULT]')) return 'result';
    if (line.startsWith('[ERR]')) return 'err';
    return 'sys';
  };

  return (
    <div className="sim-section" style={{ maxWidth: 800, margin: '0 auto' }}>
      <Stepper currentStep={1} />

      <div className="glass-card">
        <div className="sim-header">
          <div className="sim-status-dot" />
          <span className="sim-title">Quantum Simulation Running</span>
          <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--text-secondary)' }}>
            {progress}%
          </div>
        </div>

        <div style={{ marginTop: 12 }}>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="log-terminal" ref={logRef} style={{ marginTop: 20 }}>
          {logs.map((line, i) => (
            <div key={i} className={`log-line ${getLogClass(line)}`}>
              {line}
            </div>
          ))}
          {status === 'running' && (
            <div className="log-line sys">
              <span className="log-cursor" />
            </div>
          )}
        </div>

        <div className="sim-actions" style={{ marginTop: 16 }}>
          <button
            className="btn btn-primary"
            disabled={status !== 'completed'}
            onClick={onViewGraph}
          >
            View Graph →
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// STATE 3 — GRAPH VISUALIZATION
// ============================================================================

function GraphState({ graphData, results, onViewResults, onReset }) {
  const elements = graphData?.elements ?? [];

  // Enrich edge classes based on connected molecule status
  const enrichedElements = elements.map((el) => {
    if (el.data?.source && el.data?.target) {
      const srcNode = elements.find((n) => n.data?.id === el.data.source);
      if (srcNode?.classes === 'recovered-node') return { ...el, classes: 'recovered-edge' };
      if (srcNode?.classes === 'success-node') return { ...el, classes: 'success-edge' };
    }
    return el;
  });

  const evals = results?.evaluations ?? {};

  return (
    <div className="graph-section">
      <Stepper currentStep={2} />

      <div className="glass-card">
        <div className="graph-header">
          <div className="section-heading">
            <h2>Molecular Network</h2>
            <span className="section-tag">Neo4j Graph</span>
          </div>
          <div className="graph-legend">
            <div className="legend-item">
              <div className="legend-dot target" />
              <span>Target Protein</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot success" />
              <span>Success ({evals.success ?? '–'})</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot recovered" />
              <span>🛡️ Recovered ({evals.recovered ?? '–'})</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot failed" />
              <span>Failed ({evals.failed ?? '–'})</span>
            </div>
          </div>
        </div>

        <div className="cyto-wrap" style={{ marginTop: 16 }}>
          {enrichedElements.length > 0 ? (
            <CytoscapeComponent
              elements={enrichedElements}
              stylesheet={CY_STYLE}
              layout={CY_LAYOUT}
              style={{ width: '100%', height: '100%' }}
            />
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
              Loading graph data…
            </div>
          )}
        </div>

        <div className="sim-actions" style={{ marginTop: 16 }}>
          <button className="btn btn-outline btn-sm" onClick={onReset}>
            ← Start Over
          </button>
          <button className="btn btn-primary" onClick={onViewResults}>
            View Lead Candidates →
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// STATE 4 — SCORECARD
// ============================================================================

function ScorecardState({ results, onReset }) {
  const topCandidates = results?.top_candidates ?? [];
  const evals = results?.evaluations ?? {};
  const execTime = results?.execution_time_seconds;

  // Check if any recovered molecule is in top candidates
  const hasRecoveredTop = topCandidates.some((m) => m.status === 'recovered');

  return (
    <div className="scorecard-section">
      <Stepper currentStep={3} />

      {/* MolShield story banner */}
      {hasRecoveredTop && (
        <div
          className="glass-card"
          style={{
            background: 'rgba(0,255,179,0.06)',
            border: '1px solid rgba(0,255,179,0.3)',
            padding: '20px 28px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 28, marginBottom: 8 }}>🛡️</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent-emerald)', marginBottom: 6 }}>
            MolShield Saved Your #1 Candidate
          </div>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 600, margin: '0 auto' }}>
            The top-ranked drug candidate would have been <strong style={{ color: 'var(--accent-red)' }}>discarded as noise</strong> without
            quantum error correction. MolShield detected hardware decoherence and recovered it —
            potentially saving a cure.
          </div>
        </div>
      )}

      {/* Stats row */}
      <div className="stats-row">
        <div className="stat-card">
          <div className="stat-value total">{(evals.success ?? 0) + (evals.recovered ?? 0) + (evals.failed ?? 0)}</div>
          <div className="stat-label">Total Evaluated</div>
        </div>
        <div className="stat-card">
          <div className="stat-value success">{evals.success ?? 0}</div>
          <div className="stat-label">Natural Success</div>
        </div>
        <div className="stat-card">
          <div className="stat-value recovered">{evals.recovered ?? 0}</div>
          <div className="stat-label">Recovered via Shield</div>
        </div>
        <div className="stat-card">
          <div className="stat-value failed">{evals.failed ?? 0}</div>
          <div className="stat-label">Discarded (Noise)</div>
        </div>
      </div>

      {/* Lead candidates */}
      <div>
        <div className="section-heading" style={{ marginBottom: 16 }}>
          <h2>Lead Candidates</h2>
          <span className="section-tag">Top {topCandidates.length} Compounds</span>
          {execTime && (
            <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
              ⏱ {execTime.toFixed(1)}s simulation
            </span>
          )}
        </div>

        <div className="scorecard-grid">
          {topCandidates.map((mol, i) => (
            <MoleculeCard key={mol.molecule_id || mol.id || i} molecule={mol} rank={i} />
          ))}
        </div>
      </div>

      <div className="sim-actions">
        <button className="btn btn-outline" onClick={onReset}>
          🔄 Start New Discovery
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN DASHBOARD
// ============================================================================

export default function DrugDiscoveryDashboard() {
  // view: 'prompt' | 'simulation' | 'graph' | 'scorecard'
  const [view, setView] = useState('prompt');

  const {
    status,
    progress,
    logs,
    results,
    graphData,
    startDiscovery,
    reset,
  } = useSimulation();

  const handleStart = useCallback(
    async (prompt, numCandidates) => {
      setView('simulation');
      await startDiscovery(prompt, numCandidates);
    },
    [startDiscovery]
  );

  const handleReset = useCallback(() => {
    reset();
    setView('prompt');
  }, [reset]);

  // Auto-advance to graph when simulation completes
  useEffect(() => {
    if (status === 'completed' && view === 'simulation') {
      // Don't auto-advance — let user click "View Graph"
    }
  }, [status, view]);

  return (
    <div className="main-content">
      {view === 'prompt' && (
        <PromptState onStart={handleStart} />
      )}

      {view === 'simulation' && (
        <SimulationState
          logs={logs}
          progress={progress}
          status={status}
          onViewGraph={() => setView('graph')}
        />
      )}

      {view === 'graph' && (
        <GraphState
          graphData={graphData}
          results={results}
          onViewResults={() => setView('scorecard')}
          onReset={handleReset}
        />
      )}

      {view === 'scorecard' && (
        <ScorecardState results={results} onReset={handleReset} />
      )}
    </div>
  );
}
