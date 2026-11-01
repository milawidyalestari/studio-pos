@echo off
echo ========================================
echo Studio POS - Build Update Installer
echo ========================================
echo.

REM Set environment
set NODE_ENV=production

REM Clean previous update builds
echo [1/5] Cleaning previous update builds...
if exist "build-output\updates" (
    rmdir /s /q "build-output\updates"
)
mkdir "build-output\updates"

REM Build React app
echo.
echo [2/5] Building React application...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: React build failed!
    pause
    exit /b 1
)

REM Increment version (optional - comment out if you want to set version manually)
echo.
echo [3/5] Current version info...
node -p "require('./package.json').version"

REM Build update installer
echo.
echo [4/5] Building update installer with electron-builder...
call npx electron-builder --config electron-builder-update.json --win nsis
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Installer build failed!
    pause
    exit /b 1
)

REM Create update info file
echo.
echo [5/5] Creating update info file...
node scripts/create-update-info.js

echo.
echo ========================================
echo Update Installer Build Complete!
echo ========================================
echo.
echo Output location: build-output\updates\
echo.
dir /b "build-output\updates\*.exe"
echo.
pause
