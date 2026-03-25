#!/bin/bash

# MolShield-ML Frontend Setup Script
# Installs dependencies and prepares the dashboard for launch

echo "🚀 MolShield-ML Frontend Setup"
echo "================================"
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found"
    echo "   Please run this script from the frontend directory"
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

echo ""
echo "🎨 Installing lucide-react icons..."
npm install lucide-react

echo ""
echo "✅ Setup complete!"
echo ""
echo "🎯 To use the MolShield Dashboard:"
echo ""
echo "   1. Update your src/App.jsx:"
echo "      import MolShieldDashboard from './components/MolShieldDashboard';"
echo "      function App() { return <MolShieldDashboard />; }"
echo ""
echo "   2. Start the dev server:"
echo "      npm run dev"
echo ""
echo "   3. Open http://localhost:5173"
echo ""
echo "🎉 Ready to launch!"
