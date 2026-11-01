-- =====================================================
-- FIX: Perbaikan Tanggal Transaksi Kasir
-- =====================================================
-- Script ini memperbaiki transaction_date yang tidak sesuai
-- dengan waktu created_at untuk transaksi kasir

-- =====================================================
-- LANGKAH 1: CEK DULU SEBELUM PERBAIKAN
-- =====================================================
SELECT 
    'SEBELUM PERBAIKAN' as status,
    transaction_code,
    transaction_date,
    created_at::date as created_date,
    CASE 
        WHEN transaction_date::date = created_at::date THEN 'COCOK'
        ELSE 'TIDAK COCOK'
    END as date_match
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date != created_at::date
ORDER BY created_at DESC;

-- =====================================================
-- LANGKAH 2: PERBAIKAN TANGGAL
-- =====================================================
-- Update transaction_date agar sesuai dengan created_at
-- untuk transaksi kasir yang tanggalnya tidak cocok

UPDATE transaction_master
SET 
    transaction_date = created_at::date,
    updated_at = NOW()
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date != created_at::date;

-- =====================================================
-- LANGKAH 3: VERIFIKASI SETELAH PERBAIKAN
-- =====================================================
SELECT 
    'SETELAH PERBAIKAN' as status,
    COUNT(*) as total_transaksi_kasir,
    COUNT(CASE WHEN transaction_date::date = created_at::date THEN 1 END) as tanggal_cocok,
    COUNT(CASE WHEN transaction_date::date != created_at::date THEN 1 END) as tanggal_tidak_cocok
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%';

-- =====================================================
-- LANGKAH 4: CEK TRANSAKSI KASIR HARI INI
-- =====================================================
SELECT 
    'TRANSAKSI KASIR HARI INI' as info,
    COUNT(*) as jumlah_transaksi,
    SUM(amount) as total_amount,
    MIN(created_at) as transaksi_pertama,
    MAX(created_at) as transaksi_terakhir
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
    AND transaction_date::date = CURRENT_DATE;

-- =====================================================
-- LANGKAH 5: DETAIL 10 TRANSAKSI KASIR TERBARU
-- =====================================================
SELECT 
    transaction_code,
    TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') as waktu,
    transaction_date,
    LEFT(description, 50) as deskripsi,
    amount,
    payment_method,
    status
FROM transaction_master
WHERE 
    transaction_type = 'income'
    AND description LIKE 'Penjualan Kasir:%'
ORDER BY created_at DESC
LIMIT 10;
