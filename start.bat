@echo off
REM SRM BioVault — Development Startup Script (Windows)
REM Starts MongoDB + Backend + Frontend

echo.
echo   🏥 SRM BioVault — Starting Development Environment
echo   ==================================================
echo.

REM 1. Start MongoDB if not running
curl -s http://localhost:27017/ >nul 2>&1
if %errorlevel% equ 0 (
    echo   ✅ MongoDB is already running on port 27017
) else (
    echo   🔧 Starting MongoDB...
    if not exist "C:\mongo\data" mkdir "C:\mongo\data"
    start /B "" "C:\mongo\mongodb-win32-x86_64-windows-8.0.4\bin\mongod.exe" --dbpath "C:\mongo\data" --port 27017 >nul 2>&1
    timeout /t 3 >nul
    echo   ✅ MongoDB started on port 27017
)

echo.
echo   🚀 Starting Backend (port 5000) and Frontend (port 5173)...
echo      Press Ctrl+C to stop all services
echo.

REM 2. Start both servers
npm run dev
