-- =====================================================
-- DEBUG: Transaksi Kasir Tidak Muncul di Halaman Keuangan
-- =====================================================
-- Script ini untuk mengecek dan memperbaiki masalah transaksi kasir
-- yang tidak muncul di card 'Transaksi Kasir Hari Ini'

-- =====================================================
-- 1. CEK SEMUA TRANSAKSI KASIR HARI INI
-- =====================================================
SELECT 
    id,
    transaction_code,
    transaction_type,
    description,
    amount,
    transaction_date,
    created_at,
    payment_method,
    status,
    -- Cek apakah tanggal cocok dengan hari ini
    CASE 
        WHEN transaction_date::date = CURRENT_DATE THEN '✓ Tanggal COCOK'
        ELSE '✗ Tanggal TIDAK COCOK: ' || transaction_date::date || ' vs ' || CURRENT_DATE
    END as date_check,
    -- Cek apakah deskripsi cocok
    CASE 
        WHEN description LIKE 'Penjualan Kasir:%' THEN '✓ Deskripsi COCOK'
        ELSE '✗ Deskripsi TIDAK COCOK: ' || COALESCE(description, 'NULL')
    END as description_check,
    -- Cek apakah tipe transaksi cocok
    CASE 
        WHEN transaction_type = 'income' THEN '✓ Tipe COCOK'
        ELSE '✗ Tipe TIDAK COCOK: ' || transaction_type
    END as type_check
FROM transaction_master
WHERE 
    description LIKE 'Penjualan Kasir:%'
    OR transaction_type = 'income'
ORDER BY created_at DESC
LIMIT 20;

-- =====================================================
-- 2. CEK TRANSAKSI KASIR DENGAN BERBAGAI FORMAT TANGGAL
-- =====================================================
SELECT 
    'Total transaksi kasir hari ini' as info,
    COUNT(*) as jumlah,
    SUM(amount) as total_amount
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date = CURRENT_DATE;

-- =====================================================
-- 3. CEK SEMUA TRANSAKSI INCOME HARI INI (APAPUN JENISNYA)
-- =====================================================
SELECT 
    'Total semua income hari ini' as info,
    COUNT(*) as jumlah,
    SUM(amount) as total_amount
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND transaction_date::date = CURRENT_DATE;

-- =====================================================
-- 4. DETAIL TRANSAKSI KASIR TERBARU (10 TERAKHIR)
-- =====================================================
SELECT 
    transaction_code,
    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') as waktu_transaksi,
    transaction_date,
    description,
    amount,
    payment_method,
    status,
    notes
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
ORDER BY created_at DESC
LIMIT 10;

-- =====================================================
-- 5. CEK PERBEDAAN TIMEZONE
-- =====================================================
SELECT 
    'Timezone Check' as info,
    CURRENT_DATE as current_date,
    CURRENT_TIMESTAMP as current_timestamp,
    NOW() as now,
    CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta' as jakarta_time;

-- =====================================================
-- 6. CEK APAKAH ADA TRANSAKSI DENGAN TANGGAL BESOK/KEMARIN
-- =====================================================
SELECT 
    'Transaksi kemarin' as periode,
    COUNT(*) as jumlah
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date = CURRENT_DATE - INTERVAL '1 day'
UNION ALL
SELECT 
    'Transaksi hari ini' as periode,
    COUNT(*) as jumlah
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date = CURRENT_DATE
UNION ALL
SELECT 
    'Transaksi besok' as periode,
    COUNT(*) as jumlah
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date = CURRENT_DATE + INTERVAL '1 day';

-- =====================================================
-- 7. PERBAIKAN: Update transaction_date jika ada yang salah
-- =====================================================
-- HATI-HATI: Uncomment hanya jika Anda yakin ingin memperbaiki tanggal
-- yang tidak sesuai dengan created_at

/*
UPDATE transaction_master
SET transaction_date = created_at::date
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date != created_at::date;
*/

-- =====================================================
-- 8. CEK FORMAT PAYMENT_METHOD
-- =====================================================
SELECT 
    payment_method,
    COUNT(*) as jumlah,
    SUM(amount) as total
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY payment_method
ORDER BY jumlah DESC;

-- =====================================================
-- HASIL YANG DIHARAPKAN:
-- =====================================================
-- Query #1: Harus menampilkan semua transaksi kasir dengan status check
-- Query #2: Harus menampilkan jumlah transaksi kasir hari ini
-- Query #4: Harus menampilkan detail 10 transaksi kasir terakhir
-- 
-- Jika Query #2 menunjukkan jumlah = 0 padahal Query #1 ada data,
-- berarti ada masalah dengan format tanggal atau timezone.
