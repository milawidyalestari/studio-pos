@echo off
REM =====================================================
REM Export Data dari Supabase ke File Lokal
REM =====================================================

echo.
echo ========================================
echo  Export Data dari Supabase
echo ========================================
echo.

REM Check if .env file exists
if not exist ".env" (
    echo [WARNING] File .env tidak ditemukan!
    echo Menggunakan konfigurasi default dari script.
    echo.
)

echo [INFO] Memulai export data dari Supabase...
echo.
echo Tabel yang akan diekspor:
echo - roles
echo - employees
echo - categories
echo - groups
echo - units
echo - payment_types
echo - customers
echo - suppliers
echo - materials
echo - products
echo - product_materials
echo - positions
echo - order_statuses
echo - orders
echo - order_items
echo - transactions
echo - inventory_movements
echo.

set /p CONFIRM="Lanjutkan export? (Y/N): "
if /i not "%CONFIRM%"=="Y" (
    echo Export dibatalkan.
    pause
    exit /b 0
)

echo.
echo [INFO] Mengekspor data...
echo.

REM Run export script
node scripts\export-supabase-data.js

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================
    echo  Export Berhasil!
    echo ========================================
    echo.
    echo File export telah dibuat di folder scripts\
    echo.
    echo File yang dibuat:
    echo - studio_pos_export_[timestamp].json (data utama)
    echo - studio_pos_export_[timestamp].sql (SQL script)
    echo - studio_pos_export_[timestamp]_summary.txt (ringkasan)
    echo.
    echo Selanjutnya, jalankan import-from-supabase.bat
    echo untuk mengimport data ke PostgreSQL lokal.
    echo.
) else (
    echo.
    echo ========================================
    echo  Export Gagal!
    echo ========================================
    echo.
    echo Periksa error di atas untuk detail.
    echo Pastikan:
    echo 1. Koneksi internet tersedia
    echo 2. Konfigurasi Supabase benar
    echo 3. Tabel sudah ada di Supabase
    echo.
)

pause
