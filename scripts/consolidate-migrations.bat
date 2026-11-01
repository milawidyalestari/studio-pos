@echo off
REM Script untuk menggabungkan semua file migration menjadi satu file
REM Windows Batch Script

echo === Consolidating Supabase Migrations ===
echo.

REM Check if Node.js is available
where node >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo Using Node.js script...
    node "%~dp0consolidate-migrations.js"
    goto :end
)

REM Check if PowerShell is available
where powershell >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo Using PowerShell script...
    powershell -ExecutionPolicy Bypass -File "%~dp0consolidate-migrations.ps1"
    goto :end
)

REM If neither is available
echo ERROR: Neither Node.js nor PowerShell is available!
echo Please install Node.js from: https://nodejs.org
echo.
pause
exit /b 1

:end
echo.
echo Done!
pause
