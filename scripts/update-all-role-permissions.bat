@echo off
echo ================================================
echo Update All Role Permissions
echo ================================================
echo.
echo Script ini akan memperbarui semua role permissions
echo untuk memastikan setiap role memiliki akses yang sesuai
echo.
echo Roles yang akan diupdate:
echo - Administrator (Full Access)
echo - Manager (High Level Access)
echo - Cashier (Basic Access)
echo.
echo ================================================

REM Check if supabase CLI is available
where supabase >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Supabase CLI not found!
    echo Please install Supabase CLI first.
    echo.
    pause
    exit /b 1
)

echo Running SQL script to update all role permissions...
echo.

REM Run the SQL file
supabase db execute --file scripts\update-all-role-permissions.sql

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ================================================
    echo SUCCESS: All role permissions updated!
    echo ================================================
    echo.
    echo Updated permissions:
    echo - Administrator: 8 Settings permissions (including transaction_settings)
    echo - Manager: 3 Settings permissions (including transaction_settings)
    echo - Cashier: 1 Settings permission (view only)
    echo.
) else (
    echo.
    echo ================================================
    echo ERROR: Failed to update permissions
    echo ================================================
    echo.
    echo Please check:
    echo 1. Supabase is running (supabase status)
    echo 2. Database connection is working
    echo 3. SQL syntax is correct
    echo.
)

echo.
pause
