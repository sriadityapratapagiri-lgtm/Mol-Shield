import DrugDiscoveryDashboard from './components/DrugDiscoveryDashboard'
import './index.css'

function App() {
  return (
    <div className="app-wrap">
      {/* Animated background */}
      <div className="bg-grid" />
      <div className="bg-orb bg-orb-1" />
      <div className="bg-orb bg-orb-2" />

      {/* Sticky header */}
      <header className="header">
        <div className="header-logo">
          <div className="header-logo-icon">🛡️</div>
          <div>
            <div className="header-title">MolShield-ML</div>
            <div className="header-sub">Quantum-Assisted Drug Discovery</div>
          </div>
        </div>
        <div className="header-spacer" />
        <div className="header-badge">QUANTUM ACTIVE</div>
      </header>

      {/* Main content */}
      <DrugDiscoveryDashboard />
    </div>
  )
}

export default App
