#!/bin/bash
# SRM BioVault — Development Startup Script
# Starts MongoDB + Backend + Frontend

set -e

MONGOD_PATH="C:/mongo/mongodb-win32-x86_64-windows-8.0.4/bin/mongod.exe"
MONGO_DATA="C:/mongo/data"

echo "🏥 SRM BioVault — Starting Development Environment"
echo "=================================================="

# 1. Start MongoDB if not running
if curl -s http://localhost:27017/ > /dev/null 2>&1; then
  echo "✅ MongoDB is already running on port 27017"
else
  echo "🔧 Starting MongoDB..."
  mkdir -p "$MONGO_DATA"
  "$MONGOD_PATH" --dbpath "$MONGO_DATA" --port 27017 > /dev/null 2>&1 &
  sleep 3
  if curl -s http://localhost:27017/ > /dev/null 2>&1; then
    echo "✅ MongoDB started on port 27017"
  else
    echo "❌ Failed to start MongoDB"
    exit 1
  fi
fi

echo ""
echo "🚀 Starting Backend (port 5000) and Frontend (port 5173)..."
echo "   Press Ctrl+C to stop all services"
echo ""

# 2. Start both servers with concurrently
npm run dev
