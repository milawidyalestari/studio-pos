@echo off
REM Clear Windows Icon Cache
REM This script will run PowerShell script as Administrator

echo ========================================
echo   Clear Windows Icon Cache
echo ========================================
echo.

REM Check for admin rights
net session >nul 2>&1
if %errorLevel% == 0 (
    echo Running with Administrator privileges...
    echo.
    powershell.exe -ExecutionPolicy Bypass -File "%~dp0clear-icon-cache.ps1"
) else (
    echo This script requires Administrator privileges.
    echo Please run as Administrator.
    echo.
    echo Right-click this file and select "Run as administrator"
    echo.
    pause
    exit /b 1
)
