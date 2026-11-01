-- =====================================================================
-- Cek transaksi metode TRANSFER yang belum masuk / tidak sinkron
-- antara Halaman Transaksi dan Halaman Tutup Kasir (PostgreSQL)
--
-- Logika mengikuti kode aplikasi:
--   Halaman Transaksi (src/pages/Transaction.tsx)
--     - Metode DP        = dp_payment_type, fallback ke payment_type
--     - Metode Pelunasan = payment_type
--     - ID metode yang tidak ada di payment_types tampil sebagai '-'
--   Tutup Kasir (electron/main.js, handler shift:getActive)
--     - DP dihitung per dp_shift_id,        metode = dp_payment_type (tanpa fallback)
--     - Pelunasan dihitung per pelunasan_shift_id, metode = payment_type
--     - Metode yang tidak ditemukan di payment_types dihitung sebagai 'Tunai'
--     - Penjualan kasir dihitung per cashier_transaction.shift_id
--
-- Ubah rentang tanggal di CTE "params" sesuai kebutuhan.
-- =====================================================================

WITH params AS (
    SELECT
        DATE '2026-10-01' AS tgl_mulai,
        DATE '2026-10-31' AS tgl_selesai
),

-- Setiap pembayaran order dipecah per baris (DP & Pelunasan), sama seperti halaman Transaksi
pembayaran_order AS (
    -- Baris DP
    SELECT
        o.id                    AS order_id,
        o.order_number,
        o.customer_name,
        'DP'                    AS jenis,
        o.down_payment          AS jumlah,
        COALESCE(o.dp_payment_date, o.created_at) AS tgl_bayar,
        o.dp_shift_id           AS shift_id,
        o.dp_payment_type::text AS dp_payment_type_id,
        o.payment_type::text    AS payment_type_id,
        -- Metode yang tampil di Halaman Transaksi
        COALESCE(pt_dp.payment_method, pt_main.payment_method, '-') AS metode_halaman_transaksi,
        -- Metode yang dihitung di Tutup Kasir
        COALESCE(pt_dp.payment_method, 'Tunai')                     AS metode_tutup_kasir
    FROM orders o
    LEFT JOIN payment_types pt_dp   ON pt_dp.id::text   = o.dp_payment_type::text
    LEFT JOIN payment_types pt_main ON pt_main.id::text = o.payment_type::text
    WHERE COALESCE(o.down_payment, 0) > 0

    UNION ALL

    -- Baris Pelunasan
    SELECT
        o.id,
        o.order_number,
        o.customer_name,
        'Pelunasan',
        o.pelunasan,
        COALESCE(o.pelunasan_payment_date, o.payment_update, o.updated_at),
        o.pelunasan_shift_id,
        o.dp_payment_type::text,
        o.payment_type::text,
        COALESCE(pt_main.payment_method, '-'),
        COALESCE(pt_main.payment_method, 'Tunai')
    FROM orders o
    LEFT JOIN payment_types pt_main ON pt_main.id::text = o.payment_type::text
    WHERE COALESCE(o.pelunasan, 0) > 0
),

-- Hanya pembayaran yang terkait transfer di salah satu halaman
order_transfer AS (
    SELECT
        p.*,
        s.start_time AS shift_mulai,
        s.end_time   AS shift_selesai,
        s.status     AS shift_status,
        CASE
            WHEN p.shift_id IS NULL
                THEN 'Tidak punya shift_id -> tidak masuk Tutup Kasir manapun'
            WHEN s.id IS NULL
                THEN 'shift_id tidak ditemukan di cashier_shifts'
            WHEN p.metode_tutup_kasir NOT ILIKE '%transfer%'
                THEN 'Di Tutup Kasir dihitung sebagai "' || p.metode_tutup_kasir || '", bukan Transfer'
            WHEN p.metode_halaman_transaksi NOT ILIKE '%transfer%'
                THEN 'Di Halaman Transaksi tampil sebagai "' || p.metode_halaman_transaksi || '"'
            WHEN p.tgl_bayar < s.start_time
              OR (s.end_time IS NOT NULL AND p.tgl_bayar > s.end_time)
                THEN 'Tanggal bayar di luar jam shift'
            ELSE 'OK'
        END AS masalah
    FROM pembayaran_order p
    LEFT JOIN cashier_shifts s ON s.id::text = p.shift_id::text
    CROSS JOIN params
    WHERE (p.metode_halaman_transaksi ILIKE '%transfer%'
           OR p.metode_tutup_kasir    ILIKE '%transfer%')
      AND p.tgl_bayar::date BETWEEN params.tgl_mulai AND params.tgl_selesai
)

-- 1) Pembayaran order (DP/Pelunasan) via transfer yang bermasalah
SELECT
    order_number,
    customer_name,
    jenis,
    jumlah,
    tgl_bayar,
    metode_halaman_transaksi,
    metode_tutup_kasir,
    shift_id,
    shift_mulai,
    shift_selesai,
    masalah
FROM order_transfer
WHERE masalah <> 'OK'
ORDER BY tgl_bayar DESC;


-- 2) Penjualan kasir langsung (cashier_transaction) via transfer
--    yang belum masuk shift / Tutup Kasir
SELECT
    ct.id,
    ct.created_at,
    ct.payment_method,
    ct.sub_total,
    ct.shift_id,
    s.start_time AS shift_mulai,
    s.end_time   AS shift_selesai,
    CASE
        WHEN ct.shift_id IS NULL THEN 'Tidak punya shift_id -> tidak masuk Tutup Kasir manapun'
        WHEN s.id IS NULL        THEN 'shift_id tidak ditemukan di cashier_shifts'
        WHEN ct.created_at < s.start_time
          OR (s.end_time IS NOT NULL AND ct.created_at > s.end_time)
                                 THEN 'Tanggal transaksi di luar jam shift'
    END AS masalah
FROM cashier_transaction ct
LEFT JOIN cashier_shifts s ON s.id::text = ct.shift_id::text
WHERE ct.payment_method ILIKE '%transfer%'
  AND ct.created_at::date BETWEEN DATE '2026-10-01' AND DATE '2026-10-31'
  AND (
        ct.shift_id IS NULL
     OR s.id IS NULL
     OR ct.created_at < s.start_time
     OR (s.end_time IS NOT NULL AND ct.created_at > s.end_time)
  )
ORDER BY ct.created_at DESC;


-- 3) Pembayaran order yang ID metode bayarnya tidak ada di payment_types
--    (tampil '-' di Halaman Transaksi dan dihitung 'Tunai' di Tutup Kasir,
--     sehingga transfer bisa "hilang" tanpa terdeteksi query 1)
SELECT
    o.order_number,
    o.customer_name,
    o.down_payment,
    o.dp_payment_type,
    o.pelunasan,
    o.payment_type,
    o.dp_shift_id,
    o.pelunasan_shift_id
FROM orders o
WHERE (COALESCE(o.down_payment, 0) > 0
       AND o.dp_payment_type IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM payment_types pt WHERE pt.id::text = o.dp_payment_type::text))
   OR (COALESCE(o.pelunasan, 0) > 0
       AND (o.payment_type IS NULL
            OR NOT EXISTS (SELECT 1 FROM payment_types pt WHERE pt.id::text = o.payment_type::text)))
ORDER BY o.created_at DESC;


-- 4) Rekap total transfer per shift: angka Tutup Kasir vs angka Halaman Transaksi
WITH semua_transfer AS (
    SELECT shift_id::text AS shift_id, jumlah,
           (metode_tutup_kasir ILIKE '%transfer%')       AS dihitung_tutup_kasir,
           (metode_halaman_transaksi ILIKE '%transfer%') AS tampil_halaman_transaksi
    FROM (
        SELECT o.dp_shift_id AS shift_id, o.down_payment AS jumlah,
               COALESCE(pt_dp.payment_method, 'Tunai') AS metode_tutup_kasir,
               COALESCE(pt_dp.payment_method, pt_main.payment_method, '-') AS metode_halaman_transaksi
        FROM orders o
        LEFT JOIN payment_types pt_dp   ON pt_dp.id::text   = o.dp_payment_type::text
        LEFT JOIN payment_types pt_main ON pt_main.id::text = o.payment_type::text
        WHERE COALESCE(o.down_payment, 0) > 0
        UNION ALL
        SELECT o.pelunasan_shift_id, o.pelunasan,
               COALESCE(pt_main.payment_method, 'Tunai'),
               COALESCE(pt_main.payment_method, '-')
        FROM orders o
        LEFT JOIN payment_types pt_main ON pt_main.id::text = o.payment_type::text
        WHERE COALESCE(o.pelunasan, 0) > 0
    ) x
    UNION ALL
    SELECT ct.shift_id::text, ct.sub_total, TRUE, TRUE
    FROM cashier_transaction ct
    WHERE ct.payment_method ILIKE '%transfer%'
)
SELECT
    s.id AS shift_id,
    s.start_time,
    s.end_time,
    s.status,
    SUM(CASE WHEN t.dihitung_tutup_kasir     THEN t.jumlah ELSE 0 END) AS transfer_di_tutup_kasir,
    SUM(CASE WHEN t.tampil_halaman_transaksi THEN t.jumlah ELSE 0 END) AS transfer_di_halaman_transaksi,
    SUM(CASE WHEN t.tampil_halaman_transaksi THEN t.jumlah ELSE 0 END)
  - SUM(CASE WHEN t.dihitung_tutup_kasir     THEN t.jumlah ELSE 0 END) AS selisih
FROM cashier_shifts s
JOIN semua_transfer t ON t.shift_id = s.id::text
WHERE s.start_time::date BETWEEN DATE '2026-10-01' AND DATE '2026-10-31'
GROUP BY s.id, s.start_time, s.end_time, s.status
ORDER BY s.start_time DESC;
