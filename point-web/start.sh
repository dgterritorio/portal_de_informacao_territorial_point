#!/bin/bash

echo "🚀 Starting Point Data Visualization POC with Ágora Design System..."
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies (using --legacy-peer-deps for Ágora compatibility)..."
    npm install --legacy-peer-deps
    echo ""
fi

echo "🔧 Starting development server..."
echo "📊 Dashboard will be available at: http://localhost:3000"
echo "🇵🇹 Using Ágora Design System - Portuguese Government Design System"
echo ""

npm run dev

