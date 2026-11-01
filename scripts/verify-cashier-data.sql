-- =====================================================
-- VERIFIKASI DATA TRANSAKSI KASIR
-- =====================================================
-- Script untuk memverifikasi data transaksi kasir yang ada di database

-- =====================================================
-- 1. CEK SEMUA TRANSAKSI HARI INI
-- =====================================================
SELECT 
    '=== SEMUA TRANSAKSI HARI INI ===' as info;

SELECT 
    transaction_code,
    transaction_type,
    LEFT(description, 50) as description,
    amount,
    transaction_date,
    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') as created_at,
    payment_method,
    status
FROM transaction_master
WHERE 
    transaction_date::date = CURRENT_DATE
    AND deleted_at IS NULL
ORDER BY created_at DESC;

-- =====================================================
-- 2. CEK TRANSAKSI KASIR HARI INI (DETAIL)
-- =====================================================
SELECT 
    '=== TRANSAKSI KASIR HARI INI ===' as info;

SELECT 
    transaction_code,
    transaction_type,
    description,
    amount,
    transaction_date,
    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') as created_at,
    payment_method,
    status,
    notes
FROM transaction_master
WHERE 
    transaction_date::date = CURRENT_DATE
    AND deleted_at IS NULL
    AND transaction_type = 'income'
    AND (
        description LIKE '%Penjualan Kasir%' 
        OR description LIKE '%Kasir%'
        OR description LIKE 'Penjualan Kasir:%'
    )
ORDER BY created_at DESC;

-- =====================================================
-- 3. STATISTIK TRANSAKSI KASIR
-- =====================================================
SELECT 
    '=== STATISTIK TRANSAKSI KASIR ===' as info;

SELECT 
    COUNT(*) as total_transaksi,
    SUM(amount) as total_amount,
    MIN(created_at) as transaksi_pertama,
    MAX(created_at) as transaksi_terakhir
FROM transaction_master
WHERE 
    transaction_date::date = CURRENT_DATE
    AND deleted_at IS NULL
    AND transaction_type = 'income'
    AND (
        description LIKE '%Penjualan Kasir%' 
        OR description LIKE '%Kasir%'
    );

-- =====================================================
-- 4. CEK FORMAT DESKRIPSI TRANSAKSI
-- =====================================================
SELECT 
    '=== FORMAT DESKRIPSI ===' as info;

SELECT 
    DISTINCT 
    LEFT(description, 20) as deskripsi_prefix,
    COUNT(*) as jumlah
FROM transaction_master
WHERE 
    transaction_date::date >= CURRENT_DATE - INTERVAL '7 days'
    AND deleted_at IS NULL
    AND transaction_type = 'income'
GROUP BY LEFT(description, 20)
ORDER BY jumlah DESC;

-- =====================================================
-- 5. CEK PERBEDAAN TANGGAL
-- =====================================================
SELECT 
    '=== CEK PERBEDAAN TANGGAL ===' as info;

SELECT 
    transaction_code,
    transaction_date,
    created_at::date as created_date,
    CASE 
        WHEN transaction_date::date = created_at::date THEN '✓ COCOK'
        ELSE '✗ TIDAK COCOK'
    END as date_match,
    CASE 
        WHEN transaction_date::date = CURRENT_DATE THEN '✓ HARI INI'
        WHEN transaction_date::date = CURRENT_DATE - 1 THEN 'KEMARIN'
        WHEN transaction_date::date = CURRENT_DATE + 1 THEN 'BESOK'
        ELSE 'TANGGAL LAIN'
    END as date_category
FROM transaction_master
WHERE 
    deleted_at IS NULL
    AND transaction_type = 'income'
    AND (
        description LIKE '%Penjualan Kasir%' 
        OR description LIKE '%Kasir%'
    )
    AND transaction_date::date >= CURRENT_DATE - INTERVAL '3 days'
ORDER BY created_at DESC;

-- =====================================================
-- 6. CEK TIMEZONE DATABASE
-- =====================================================
SELECT 
    '=== TIMEZONE INFO ===' as info;

SELECT 
    CURRENT_DATE as current_date,
    CURRENT_TIMESTAMP as current_timestamp,
    NOW() as now,
    CURRENT_TIMESTAMP AT TIME ZONE 'UTC' as utc_time,
    CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta' as jakarta_time,
    (SELECT setting FROM pg_settings WHERE name = 'timezone') as database_timezone;

-- =====================================================
-- 7. SAMPLE DATA TRANSAKSI KASIR (UNTUK DEBUGGING)
-- =====================================================
SELECT 
    '=== SAMPLE DATA (5 TRANSAKSI TERAKHIR) ===' as info;

SELECT 
    transaction_code,
    transaction_type,
    description,
    amount,
    transaction_date,
    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') as created_at,
    payment_method,
    status,
    -- Parse notes untuk melihat detail
    CASE 
        WHEN notes IS NOT NULL AND notes != '' THEN 
            'Items: ' || (notes::json->>'items')::text
        ELSE 'No notes'
    END as items_info
FROM transaction_master
WHERE 
    deleted_at IS NULL
    AND transaction_type = 'income'
    AND (
        description LIKE '%Penjualan Kasir%' 
        OR description LIKE '%Kasir%'
    )
ORDER BY created_at DESC
LIMIT 5;
