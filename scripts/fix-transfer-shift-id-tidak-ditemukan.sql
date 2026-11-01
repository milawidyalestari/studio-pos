-- =====================================================================
-- Perbaikan: pembayaran TRANSFER yang shift_id-nya tidak ditemukan
-- di cashier_shifts (masalah "shift_id tidak ditemukan di cashier_shifts"
-- dari scripts/cek-transaksi-transfer-belum-masuk.sql)
--
-- shift_id yang rusak diganti dengan shift yang jam kerjanya mencakup
-- waktu pembayaran. Jika tidak ada shift yang cocok, baris tidak diubah.
--
-- Langkah:
--   1. Jalankan bagian PREVIEW, cek kolom shift_baru.
--   2. Jalankan bagian UPDATE (di dalam BEGIN).
--   3. Jika hasilnya benar -> COMMIT;  jika salah -> ROLLBACK;
-- =====================================================================


-- ---------------------------------------------------------------------
-- PREVIEW
-- ---------------------------------------------------------------------
WITH kandidat AS (
    -- DP order
    SELECT 'orders.dp_shift_id' AS kolom, o.id::text AS row_id, o.order_number AS referensi,
           o.down_payment AS jumlah, COALESCE(o.dp_payment_date, o.created_at) AS tgl_bayar,
           o.dp_shift_id::text AS shift_lama
    FROM orders o
    LEFT JOIN payment_types pt_dp   ON pt_dp.id::text   = o.dp_payment_type::text
    LEFT JOIN payment_types pt_main ON pt_main.id::text = o.payment_type::text
    WHERE COALESCE(o.down_payment, 0) > 0
      AND o.dp_shift_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM cashier_shifts s WHERE s.id::text = o.dp_shift_id::text)
      AND COALESCE(pt_dp.payment_method, pt_main.payment_method, '') ILIKE '%transfer%'

    UNION ALL

    -- Pelunasan order
    SELECT 'orders.pelunasan_shift_id', o.id::text, o.order_number,
           o.pelunasan, COALESCE(o.pelunasan_payment_date, o.payment_update, o.updated_at),
           o.pelunasan_shift_id::text
    FROM orders o
    LEFT JOIN payment_types pt_main ON pt_main.id::text = o.payment_type::text
    WHERE COALESCE(o.pelunasan, 0) > 0
      AND o.pelunasan_shift_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM cashier_shifts s WHERE s.id::text = o.pelunasan_shift_id::text)
      AND COALESCE(pt_main.payment_method, '') ILIKE '%transfer%'

    UNION ALL

    -- Penjualan kasir langsung
    SELECT 'cashier_transaction.shift_id', ct.id::text, ct.id::text,
           ct.sub_total, ct.created_at, ct.shift_id::text
    FROM cashier_transaction ct
    WHERE ct.payment_method ILIKE '%transfer%'
      AND ct.shift_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM cashier_shifts s WHERE s.id::text = ct.shift_id::text)
)
SELECT k.*,
       (SELECT s.id FROM cashier_shifts s
         WHERE s.start_time <= k.tgl_bayar
           AND (s.end_time IS NULL OR k.tgl_bayar <= s.end_time)
         ORDER BY s.start_time DESC
         LIMIT 1) AS shift_baru
FROM kandidat k
ORDER BY k.tgl_bayar DESC;


-- ---------------------------------------------------------------------
-- UPDATE
-- ---------------------------------------------------------------------
BEGIN;

-- DP order
UPDATE orders o
SET dp_shift_id = (
        SELECT s.id FROM cashier_shifts s
        WHERE s.start_time <= COALESCE(o.dp_payment_date, o.created_at)
          AND (s.end_time IS NULL OR COALESCE(o.dp_payment_date, o.created_at) <= s.end_time)
        ORDER BY s.start_time DESC
        LIMIT 1)
WHERE COALESCE(o.down_payment, 0) > 0
  AND o.dp_shift_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM cashier_shifts s WHERE s.id::text = o.dp_shift_id::text)
  AND EXISTS (
        SELECT 1 FROM cashier_shifts s
        WHERE s.start_time <= COALESCE(o.dp_payment_date, o.created_at)
          AND (s.end_time IS NULL OR COALESCE(o.dp_payment_date, o.created_at) <= s.end_time))
  AND (
        SELECT COALESCE(pt_dp.payment_method, pt_main.payment_method, '')
        FROM (SELECT 1) d
        LEFT JOIN payment_types pt_dp   ON pt_dp.id::text   = o.dp_payment_type::text
        LEFT JOIN payment_types pt_main ON pt_main.id::text = o.payment_type::text
      ) ILIKE '%transfer%';

-- Pelunasan order
UPDATE orders o
SET pelunasan_shift_id = (
        SELECT s.id FROM cashier_shifts s
        WHERE s.start_time <= COALESCE(o.pelunasan_payment_date, o.payment_update, o.updated_at)
          AND (s.end_time IS NULL OR COALESCE(o.pelunasan_payment_date, o.payment_update, o.updated_at) <= s.end_time)
        ORDER BY s.start_time DESC
        LIMIT 1)
WHERE COALESCE(o.pelunasan, 0) > 0
  AND o.pelunasan_shift_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM cashier_shifts s WHERE s.id::text = o.pelunasan_shift_id::text)
  AND EXISTS (
        SELECT 1 FROM cashier_shifts s
        WHERE s.start_time <= COALESCE(o.pelunasan_payment_date, o.payment_update, o.updated_at)
          AND (s.end_time IS NULL OR COALESCE(o.pelunasan_payment_date, o.payment_update, o.updated_at) <= s.end_time))
  AND EXISTS (
        SELECT 1 FROM payment_types pt
        WHERE pt.id::text = o.payment_type::text
          AND pt.payment_method ILIKE '%transfer%');

-- Penjualan kasir langsung
UPDATE cashier_transaction ct
SET shift_id = (
        SELECT s.id FROM cashier_shifts s
        WHERE s.start_time <= ct.created_at
          AND (s.end_time IS NULL OR ct.created_at <= s.end_time)
        ORDER BY s.start_time DESC
        LIMIT 1)
WHERE ct.payment_method ILIKE '%transfer%'
  AND ct.shift_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM cashier_shifts s WHERE s.id::text = ct.shift_id::text)
  AND EXISTS (
        SELECT 1 FROM cashier_shifts s
        WHERE s.start_time <= ct.created_at
          AND (s.end_time IS NULL OR ct.created_at <= s.end_time));

-- Cek ulang: harus kosong, kecuali baris yang memang tidak punya shift cocok
-- (jalankan lagi bagian PREVIEW di atas)

-- COMMIT;    -- jika hasil sudah benar
-- ROLLBACK;  -- jika ingin membatalkan
