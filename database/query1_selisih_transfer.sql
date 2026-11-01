WITH params AS (
  SELECT DATE '2026-10-01' AS tgl_awal
  , DATE '2026-10-31' AS tgl_akhir
)
, pt AS (
  SELECT id
  , payment_method
  , CASE WHEN payment_method ILIKE '%transfer%' OR type ILIKE '%transfer%' THEN true ELSE false END AS is_transfer
  FROM payment_types
)
, baris_bayar AS (
  SELECT o.id AS order_id
  , o.order_number
  , o.customer_name
  , 'DP'::text AS jenis
  , COALESCE(o.down_payment, 0)::numeric AS nominal
  , o.tanggal::date AS tgl_transaksi
  , COALESCE(pdp.payment_method, ppl.payment_method, '-') AS metode_transaksi
  , COALESCE(pdp.is_transfer, ppl.is_transfer, false) AS transfer_di_transaksi
  , o.dp_shift_id::text AS shift_id
  , COALESCE(pdp.payment_method, 'Tunai') AS metode_tutup_kasir
  , COALESCE(pdp.is_transfer, false) AS transfer_di_tutup_kasir
  , CASE WHEN o.dp_payment_type IS NULL THEN true ELSE false END AS metode_dp_kosong
  FROM orders o
  LEFT JOIN pt pdp ON pdp.id::text = o.dp_payment_type::text
  LEFT JOIN pt ppl ON ppl.id::text = o.payment_type::text
  WHERE COALESCE(o.down_payment, 0) > 0
  UNION ALL
  SELECT o.id
  , o.order_number
  , o.customer_name
  , 'Pelunasan'
  , COALESCE(o.pelunasan, 0)::numeric
  , COALESCE(o.payment_update, o.updated_at)::date
  , COALESCE(ppl.payment_method, '-')
  , COALESCE(ppl.is_transfer, false)
  , o.pelunasan_shift_id::text
  , COALESCE(ppl.payment_method, 'Tunai')
  , COALESCE(ppl.is_transfer, false)
  , false
  FROM orders o
  LEFT JOIN pt ppl ON ppl.id::text = o.payment_type::text
  WHERE COALESCE(o.pelunasan, 0) > 0
)
, dihitung AS (
  SELECT b.*
  , s.start_time::date AS tgl_shift
  , CASE WHEN s.id IS NOT NULL THEN true ELSE false END AS shift_ada
  , CASE WHEN b.transfer_di_transaksi AND b.tgl_transaksi BETWEEN p.tgl_awal AND p.tgl_akhir THEN b.nominal ELSE 0 END AS nominal_di_transaksi
  , CASE WHEN b.transfer_di_tutup_kasir AND s.id IS NOT NULL AND s.start_time::date BETWEEN p.tgl_awal AND p.tgl_akhir THEN b.nominal ELSE 0 END AS nominal_di_tutup_kasir
  FROM baris_bayar b
  CROSS JOIN params p
  LEFT JOIN cashier_shifts s ON s.id::text = b.shift_id
)
SELECT order_number
, customer_name
, jenis
, nominal
, tgl_transaksi
, metode_transaksi
, tgl_shift
, metode_tutup_kasir
, nominal_di_transaksi
, nominal_di_tutup_kasir
, nominal_di_transaksi - nominal_di_tutup_kasir AS selisih
, CASE
    WHEN transfer_di_transaksi AND NOT transfer_di_tutup_kasir AND metode_dp_kosong THEN 'dp_payment_type kosong: Transaksi = Transfer, Tutup Kasir = Tunai'
    WHEN transfer_di_transaksi AND NOT transfer_di_tutup_kasir THEN 'Metode bayar beda antara Transaksi dan Tutup Kasir'
    WHEN shift_id IS NULL THEN 'Tidak terikat shift (dp_shift_id / pelunasan_shift_id kosong)'
    WHEN NOT shift_ada THEN 'Shift tidak ditemukan di cashier_shifts'
    WHEN tgl_transaksi <> tgl_shift THEN 'Tanggal di Transaksi beda dengan tanggal shift'
    ELSE 'Lain-lain'
  END AS penyebab
, order_id
, shift_id
FROM dihitung
WHERE nominal_di_transaksi <> nominal_di_tutup_kasir
ORDER BY COALESCE(tgl_transaksi, tgl_shift), order_number, jenis;
