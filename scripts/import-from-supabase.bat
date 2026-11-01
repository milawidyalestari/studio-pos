@echo off
REM =====================================================
REM Import Data dari Supabase ke PostgreSQL Lokal
REM =====================================================

echo.
echo ========================================
echo  Import Data Supabase ke PostgreSQL
echo ========================================
echo.

REM Check if export file exists
if not exist "scripts\studio_pos_export_*.json" (
    echo [ERROR] File export tidak ditemukan!
    echo.
    echo Silakan jalankan export-from-supabase.bat terlebih dahulu
    echo atau letakkan file export di folder scripts\
    echo.
    pause
    exit /b 1
)

REM Get the latest export file
for /f "delims=" %%i in ('dir /b /o-d scripts\studio_pos_export_*.json 2^>nul') do (
    set EXPORT_FILE=%%i
    goto :found
)

:found
if not defined EXPORT_FILE (
    echo [ERROR] File export tidak ditemukan!
    pause
    exit /b 1
)

echo File export ditemukan: %EXPORT_FILE%
echo.

REM Confirm database configuration
echo Konfigurasi Database:
echo - Host: localhost
echo - Port: 5432
echo - Database: studio_pos
echo - User: postgres
echo.
echo Pastikan PostgreSQL sudah berjalan dan database sudah dibuat!
echo.

set /p CONFIRM="Lanjutkan import? (Y/N): "
if /i not "%CONFIRM%"=="Y" (
    echo Import dibatalkan.
    pause
    exit /b 0
)

echo.
echo [INFO] Memulai import data...
echo.

REM Run import script
node scripts\import-to-local.js postgresql scripts\%EXPORT_FILE%

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo  Import Berhasil!
    echo ========================================
    echo.
    echo Data telah diimport ke PostgreSQL lokal.
    echo Silakan restart aplikasi untuk melihat data.
    echo.
) else (
    echo.
    echo ========================================
    echo  Import Gagal!
    echo ========================================
    echo.
    echo Periksa error di atas untuk detail.
    echo.
)

pause
