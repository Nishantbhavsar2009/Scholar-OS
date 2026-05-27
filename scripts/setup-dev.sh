#!/bin/bash
# Scholar OS — Developer Setup Script
# Run this once after cloning to bootstrap the project.

set -e

echo "🎓 Scholar OS — Setting up development environment..."
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
  echo "❌ Node.js is not installed. Please install Node.js 18+ first."
  echo "   brew install node"
  exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "❌ Node.js 18+ required (found: $(node -v))"
  exit 1
fi

echo "✅ Node.js $(node -v)"
echo ""

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd "$(dirname "$0")/../backend"
if [ ! -f bridge/.env ]; then
  cp bridge/.env.example bridge/.env
  echo "   Created backend/.env from template"
fi
npm install
echo "✅ Backend ready"
echo ""

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd ../frontend
if [ ! -f .env ]; then
  cp .env.example .env
  echo "   Created frontend/.env from template"
fi
npm install
echo "✅ Frontend ready"
echo ""

# Print next steps
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎉 Setup complete! Next steps:"
echo ""
echo "  1. Start the backend bridge:"
echo "     cd backend && npm run dev"
echo ""
echo "  2. In a new terminal, start the frontend:"
echo "     cd frontend && npm run dev"
echo ""
echo "  3. Open http://localhost:5173 in your browser"
echo ""
echo "  📱 Access from iPhone:"
echo "     http://$(ipconfig getifaddr en0 2>/dev/null || echo '<your-mac-ip>'):5173"
echo ""
echo "  📖 See docs/QUICKSTART_MAC.md for details"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
