@echo off
REM ============================================================================
REM Studio POS - Database Migration Runner (Windows)
REM ============================================================================

echo ========================================
echo Studio POS - Database Migration
echo ========================================
echo.

REM Configuration
set DB_HOST=localhost
set DB_PORT=5432
set DB_NAME=studio_pos
set DB_USER=postgres

REM Prompt for password
set /p DB_PASSWORD="Enter PostgreSQL password: "

echo.
echo Configuration:
echo - Host: %DB_HOST%
echo - Port: %DB_PORT%
echo - Database: %DB_NAME%
echo - User: %DB_USER%
echo.

REM Check if psql is available
where psql >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: psql command not found!
    echo Please install PostgreSQL client tools or add psql to PATH
    pause
    exit /b 1
)

echo Step 1: Creating database...
echo.
set PGPASSWORD=%DB_PASSWORD%
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d postgres -c "CREATE DATABASE %DB_NAME%;" 2>nul
if %ERRORLEVEL% EQU 0 (
    echo Database created successfully!
) else (
    echo Database already exists or error occurred. Continuing...
)

echo.
echo Step 2: Running schema migration (001_initial_schema.sql)...
echo.
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f 001_initial_schema.sql
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Schema migration failed!
    pause
    exit /b 1
)
echo Schema migration completed!

echo.
echo Step 3: Running seed data migration (002_seed_data.sql)...
echo.
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f 002_seed_data.sql
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Seed data migration failed!
    pause
    exit /b 1
)
echo Seed data migration completed!

echo.
echo Step 4: Verifying migration...
echo.
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -c "SELECT COUNT(*) as table_count FROM information_schema.tables WHERE table_schema = 'public';"
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -c "SELECT username, role FROM users WHERE username = 'admin';"

echo.
echo ========================================
echo Migration completed successfully!
echo ========================================
echo.
echo Default credentials:
echo Username: admin
echo Password: admin123
echo.
echo IMPORTANT: Please change the default password after first login!
echo.
pause
