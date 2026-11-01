@echo off
echo ========================================
echo Studio POS - Test Update Server
echo ========================================
echo.
echo Starting local update server...
echo Server will run on: http://localhost:8080
echo Update files location: build-output\updates
echo.
echo Press Ctrl+C to stop the server
echo.

REM Check if build-output/updates exists
if not exist "build-output\updates" (
    echo ERROR: build-output\updates directory not found!
    echo Please build the update installer first using:
    echo   npm run build:update
    echo.
    pause
    exit /b 1
)

REM Start simple HTTP server
cd build-output
npx http-server -p 8080 --cors

pause
