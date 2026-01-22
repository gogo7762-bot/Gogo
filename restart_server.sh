#!/bin/bash

# Quick Fix: Restart Yemeni AI Song Generator server
echo "🔍 Checking server status..."

# Check if server is running
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo "✅ Server is already running!"
    echo "🌐 Open: http://localhost:3000"
    exit 0
else
    echo "❌ Server is not responding"
fi

echo ""
echo "🔄 Starting server..."

# Stop any existing processes
echo "  → Stopping existing Node processes..."
pkill -f "node.*src/app.js" 2>/dev/null
sleep 2

# Navigate to project directory
cd /home/engine/project

# Check requirements
echo "  → Checking requirements..."
if ! command -v node &> /dev/null; then
    echo "❌ Node.js not found!"
    exit 1
fi

if [ ! -d "node_modules" ]; then
    echo "  → Installing dependencies..."
    npm install
fi

# Create directories
echo "  → Creating directories..."
mkdir -p uploads output

# Start server in background
echo "  → Starting server..."
nohup npm start > server.log 2>&1 &

# Wait for server to start
sleep 3

# Check if server is now running
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo ""
    echo "✅ Server started successfully!"
    echo "🌐 Open in browser: http://localhost:3000"
    echo "📋 View logs: tail -f server.log"
else
    echo ""
    echo "❌ Failed to start server"
    echo "📋 Check logs: cat server.log"
fi