import React from 'react'

/**
 * Star rating component (1-5 stars based on a value and thresholds)
 */
function StarRating({ value, max = 5 }) {
  const filled = Math.round(value)
  return (
    <span className="stars">
      {Array.from({ length: max }).map((_, i) => (
        <span key={i} className={i < filled ? 'star' : 'star-empty'}>
          {i < filled ? '★' : '☆'}
        </span>
      ))}
    </span>
  )
}

function affinityStars(affinity) {
  // affinity is negative kcal/mol — more negative = better
  if (affinity <= -9) return 5
  if (affinity <= -8) return 4
  if (affinity <= -7) return 3
  if (affinity <= -6) return 2
  return 1
}

function toxClass(risk) {
  if (risk < 0.1) return 'great'
  if (risk < 0.2) return 'good'
  if (risk < 0.35) return 'warn'
  return 'bad'
}

function affinityClass(affinity) {
  if (affinity <= -9) return 'great'
  if (affinity <= -8) return 'good'
  if (affinity <= -7) return 'warn'
  return 'bad'
}

function sasLabel(sas) {
  if (sas < 3) return 'Easy'
  if (sas < 6) return 'Moderate'
  if (sas < 8) return 'Difficult'
  return 'Very Hard'
}

function costClass(cost) {
  if (cost < 120) return 'good'
  if (cost < 250) return 'warn'
  return 'bad'
}

const RANK_EMOJIS = ['🏆', '🥈', '🥉']

/**
 * MoleculeCard — displays full pharmaceutical metrics for a drug candidate.
 */
export default function MoleculeCard({ molecule, rank = 0 }) {
  if (!molecule) return null

  const {
    name,
    status,
    binding_affinity,
    lipinski_pass,
    toxicity_risk,
    synthetic_accessibility_score,
    production_cost,
    precursor_availability,
  } = molecule

  const isRecovered = status === 'recovered'
  const affinityDisplay = typeof binding_affinity === 'number'
    ? `${binding_affinity.toFixed(2)} kcal/mol`
    : 'N/A'
  const toxDisplay = typeof toxicity_risk === 'number'
    ? `${(toxicity_risk * 100).toFixed(1)}%`
    : 'N/A'
  const sasDisplay = typeof synthetic_accessibility_score === 'number'
    ? `${synthetic_accessibility_score.toFixed(1)}/10`
    : 'N/A'
  const costDisplay = typeof production_cost === 'number'
    ? `$${production_cost.toFixed(0)}/gram`
    : 'N/A'

  return (
    <div className={`mol-card rank-${rank + 1}`}>
      {/* Rank emoji */}
      <div className="mol-rank-badge">{RANK_EMOJIS[rank] || ''}</div>

      {/* Header */}
      <div className="mol-card-header">
        <div className="mol-name">{name || 'Unknown Compound'}</div>
        <div className={`mol-provenance ${isRecovered ? 'recovered' : 'success'}`}>
          {isRecovered ? '🛡️ Recovered via Shield' : '✓ Natural Success'}
        </div>
      </div>

      <div className="mol-divider" />

      {/* Biochemical Metrics */}
      <div>
        <div className="mol-section-title">🧬 Biochemical</div>
        <div className="mol-metrics">
          <div className="mol-metric-row">
            <span className="mol-metric-label">Binding Affinity (ΔG)</span>
            <span className={`mol-metric-value ${affinityClass(binding_affinity)}`}>
              {affinityDisplay}
              <span style={{ marginLeft: 6 }}>
                <StarRating value={affinityStars(binding_affinity)} />
              </span>
            </span>
          </div>
          <div className="mol-metric-row">
            <span className="mol-metric-label">Lipinski's Rule of 5</span>
            <span className={`mol-metric-value ${lipinski_pass ? 'good' : 'bad'}`}>
              {lipinski_pass ? '✓ Pass' : '✗ Fail'}
            </span>
          </div>
          <div className="mol-metric-row">
            <span className="mol-metric-label">Off-target Toxicity</span>
            <span className={`mol-metric-value ${toxClass(toxicity_risk)}`}>
              {toxDisplay}
              {toxicity_risk < 0.1 && ' (Low)'}
              {toxicity_risk >= 0.1 && toxicity_risk < 0.2 && ' (Low-Med)'}
              {toxicity_risk >= 0.2 && toxicity_risk < 0.35 && ' (Medium)'}
              {toxicity_risk >= 0.35 && ' (High)'}
            </span>
          </div>
        </div>
      </div>

      <div className="mol-divider" />

      {/* Commercial Metrics */}
      <div>
        <div className="mol-section-title">💰 Commercial</div>
        <div className="mol-metrics">
          <div className="mol-metric-row">
            <span className="mol-metric-label">Synth. Accessibility (SAS)</span>
            <span className={`mol-metric-value ${synthetic_accessibility_score < 4 ? 'good' : synthetic_accessibility_score < 7 ? 'warn' : 'bad'}`}>
              {sasDisplay} ({sasLabel(synthetic_accessibility_score)})
            </span>
          </div>
          <div className="mol-metric-row">
            <span className="mol-metric-label">Est. Production Cost</span>
            <span className={`mol-metric-value ${costClass(production_cost)}`}>
              {costDisplay}
            </span>
          </div>
          <div className="mol-metric-row">
            <span className="mol-metric-label">Precursor Availability</span>
            <span className={`mol-metric-value ${precursor_availability === 'High' ? 'good' : precursor_availability === 'Medium' ? 'warn' : 'bad'}`}>
              {precursor_availability || 'Unknown'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
