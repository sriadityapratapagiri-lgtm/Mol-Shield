import React from 'react';
import ThreatDashboard from './components/ThreatDashboard';

/**
 * Example integration of ThreatDashboard component
 *
 * Option 1: Use as full-screen standalone page
 * Option 2: Embed within existing layout
 */

function App() {
  return (
    <div className="App">
      {/* Full-screen ThreatDashboard */}
      <ThreatDashboard />
    </div>
  );
}

export default App;
