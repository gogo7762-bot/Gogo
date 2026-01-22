#!/bin/bash

# Yemeni AI Song Generator - Quick Start Script

echo "🎵 Starting Yemeni AI Song Generator..."
echo "======================================"

# Check if node is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed!"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

# Check if ffmpeg is installed
if ! command -v ffmpeg &> /dev/null; then
    echo "📦 FFmpeg not found, attempting to install..."
    sudo apt-get update -y && sudo apt-get install -y ffmpeg
else
    echo "✅ FFmpeg is installed"
fi

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Create necessary directories
mkdir -p uploads output

# Start the server
echo "🚀 Starting server on http://localhost:3000..."
echo "📖 View README.md for API documentation"
echo "======================================"
npm start

# Alternative: Run in development mode with nodemon
# echo "🚀 Starting development server..."
# npm run dev