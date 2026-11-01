@echo off
echo ================================================
echo Adding Transaction Settings Permission
echo ================================================
echo.

REM Check if supabase CLI is available
where supabase >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Supabase CLI not found!
    echo Please install Supabase CLI first.
    echo.
    pause
    exit /b 1
)

echo Running SQL script to add transaction_settings permission...
echo.

REM Run the SQL file
supabase db execute --file scripts\add-transaction-settings-permission.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ================================================
    echo SUCCESS: Transaction settings permission added!
    echo ================================================
) else (
    echo.
    echo ================================================
    echo ERROR: Failed to add permission
    echo ================================================
)

echo.
pause
