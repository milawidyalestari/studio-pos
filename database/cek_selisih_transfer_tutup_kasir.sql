-- =====================================================================
-- CEK SELISIH TRANSFER: Halaman Transaksi vs Tutup Kasir
-- =====================================================================
-- Cara pakai:
--   1. Ubah tanggal di CTE "params" (tgl_awal / tgl_akhir).
--   2. Jalankan semua sekaligus (psql / pgAdmin / DBeaver).
--
-- Logika yang ditiru:
--   Halaman Transaksi (src/pages/Transaction.tsx)
--     - DP        : tanggal = orders.tanggal,
--                   metode  = dp_payment_type, kalau kosong -> payment_type
--     - Pelunasan : tanggal = COALESCE(payment_update, updated_at),
--                   metode  = payment_type
--   Tutup Kasir (electron/main.js, handler 'shift:getActive')
--     - DP        : dihitung di shift = dp_shift_id,
--                   metode  = dp_payment_type, kalau kosong -> 'Tunai'
--     - Pelunasan : dihitung di shift = pelunasan_shift_id,
--                   metode  = payment_type, kalau kosong -> 'Tunai'
--     - Penjualan kasir (cashier_transaction) : per shift_id
-- =====================================================================

-- Samakan zona waktu dengan komputer kasir (ganti bila perlu: Asia/Makassar / Asia/Jayapura)
SET TIME ZONE 'Asia/Jakarta';

DROP VIEW IF EXISTS pg_temp.v_cek_transfer;

CREATE TEMP VIEW v_cek_transfer AS
WITH params AS (
    SELECT DATE '2026-10-01' AS tgl_awal,
           DATE '2026-10-31' AS tgl_akhir
),
pt AS (
    SELECT id,
           payment_method,
           (payment_method ILIKE '%transfer%' OR type ILIKE '%transfer%') AS is_transfer
    FROM payment_types
),
baris_bayar AS (
    -- Baris DP
    SELECT o.id                                         AS order_id,
           o.order_number,
           o.customer_name,
           'DP'::text                                   AS jenis,
           COALESCE(o.down_payment, 0)::numeric         AS nominal,
           o.tanggal::date                              AS tgl_transaksi,
           COALESCE(pdp.payment_method, ppl.payment_method, '-') AS metode_transaksi,
           COALESCE(pdp.is_transfer, ppl.is_transfer, false)      AS transfer_di_transaksi,
           o.dp_shift_id::text                          AS shift_id,
           COALESCE(pdp.payment_method, 'Tunai')        AS metode_tutup_kasir,
           COALESCE(pdp.is_transfer, false)             AS transfer_di_tutup_kasir,
           (o.dp_payment_type IS NULL)                  AS metode_dp_kosong
    FROM orders o
    LEFT JOIN pt pdp ON pdp.id::text = o.dp_payment_type::text
    LEFT JOIN pt ppl ON ppl.id::text = o.payment_type::text
    WHERE COALESCE(o.down_payment, 0) > 0

    UNION ALL

    -- Baris Pelunasan
    SELECT o.id,
           o.order_number,
           o.customer_name,
           'Pelunasan',
           COALESCE(o.pelunasan, 0)::numeric,
           COALESCE(o.payment_update, o.updated_at)::date,
           COALESCE(ppl.payment_method, '-'),
           COALESCE(ppl.is_transfer, false),
           o.pelunasan_shift_id::text,
           COALESCE(ppl.payment_method, 'Tunai'),
           COALESCE(ppl.is_transfer, false),
           false
    FROM orders o
    LEFT JOIN pt ppl ON ppl.id::text = o.payment_type::text
    WHERE COALESCE(o.pelunasan, 0) > 0
),
dihitung AS (
    SELECT b.*,
           s.start_time::date AS tgl_shift,
           s.status           AS status_shift,
           (s.id IS NOT NULL) AS shift_ada,
           CASE WHEN b.transfer_di_transaksi
                 AND b.tgl_transaksi BETWEEN p.tgl_awal AND p.tgl_akhir
                THEN b.nominal ELSE 0 END AS nominal_di_transaksi,
           CASE WHEN b.transfer_di_tutup_kasir
                 AND s.id IS NOT NULL
                 AND s.start_time::date BETWEEN p.tgl_awal AND p.tgl_akhir
                THEN b.nominal ELSE 0 END AS nominal_di_tutup_kasir
    FROM baris_bayar b
    CROSS JOIN params p
    LEFT JOIN cashier_shifts s ON s.id::text = b.shift_id
)
SELECT order_id,
       order_number,
       customer_name,
       jenis,
       nominal,
       tgl_transaksi,
       metode_transaksi,
       tgl_shift,
       shift_id,
       metode_tutup_kasir,
       nominal_di_transaksi,
       nominal_di_tutup_kasir,
       nominal_di_transaksi - nominal_di_tutup_kasir AS selisih,
       CASE
           WHEN transfer_di_transaksi AND NOT transfer_di_tutup_kasir AND metode_dp_kosong
               THEN 'dp_payment_type kosong: Transaksi ambil payment_type (Transfer), Tutup Kasir anggap Tunai'
           WHEN transfer_di_transaksi AND NOT transfer_di_tutup_kasir
               THEN 'Metode bayar beda antara Transaksi dan Tutup Kasir'
           WHEN shift_id IS NULL
               THEN 'Tidak terikat shift (dp_shift_id / pelunasan_shift_id kosong) -> tidak masuk Tutup Kasir'
           WHEN NOT shift_ada
               THEN 'Shift tidak ditemukan di cashier_shifts'
           WHEN tgl_transaksi <> tgl_shift
               THEN 'Tanggal di Transaksi beda dengan tanggal shift'
           ELSE 'Lain-lain'
       END AS penyebab
FROM dihitung
WHERE nominal_di_transaksi <> nominal_di_tutup_kasir;


-- =====================================================================
-- 1) DETAIL ORDERAN TRANSFER YANG TIDAK COCOK
-- =====================================================================
SELECT *
FROM v_cek_transfer
ORDER BY COALESCE(tgl_transaksi, tgl_shift), order_number, jenis;


-- =====================================================================
-- 2) RINGKASAN PER TANGGAL (hanya yang selisihnya > 20.000)
-- =====================================================================
SELECT COALESCE(tgl_transaksi, tgl_shift)   AS tanggal,
       COUNT(*)                             AS jml_baris_bermasalah,
       SUM(nominal_di_transaksi)            AS transfer_di_transaksi,
       SUM(nominal_di_tutup_kasir)          AS transfer_di_tutup_kasir,
       SUM(selisih)                         AS selisih,
       STRING_AGG(DISTINCT order_number, ', ') AS daftar_order
FROM v_cek_transfer
GROUP BY COALESCE(tgl_transaksi, tgl_shift)
HAVING ABS(SUM(selisih)) > 20000
ORDER BY tanggal;


-- =====================================================================
-- 3) PENJUALAN KASIR (cashier_transaction) TRANSFER YANG TIDAK MASUK SHIFT
--    Ini tidak tampil di tab "Pembayaran" Transaksi, tapi ikut Tutup Kasir.
-- =====================================================================
SELECT ct.id,
       ct.created_at,
       ct.transaction_code,
       ct.payment_method,
       ct.sub_total,
       ct.shift_id,
       CASE WHEN ct.shift_id IS NULL THEN 'shift_id kosong'
            WHEN s.id IS NULL        THEN 'shift tidak ditemukan'
            ELSE 'created_at di luar jam shift'
       END AS penyebab
FROM cashier_transaction ct
LEFT JOIN cashier_shifts s ON s.id::text = ct.shift_id::text
WHERE ct.payment_method ILIKE '%transfer%'
  AND ct.created_at::date BETWEEN DATE '2026-10-01' AND DATE '2026-10-31'
  AND (ct.shift_id IS NULL
       OR s.id IS NULL
       OR ct.created_at < s.start_time
       OR ct.created_at > COALESCE(s.end_time, NOW()))
ORDER BY ct.created_at;
