-- =====================================================================
-- Cek item kasir yang muncul sebagai "Tanpa Kategori" di laporan Tutup Kasir
--
-- Logika laporan (src/components/cashier/CloseShiftModal.tsx):
--   kategori dicari dari JSON cashier_transaction.products dengan
--   - products[].name  == products.nama   (EXACT, case & spasi sensitif)
--   - products[].id    == products.kode   (fallback)
--   lalu products.category_id -> categories.id
--   Jika salah satu gagal -> "Tanpa Kategori".
-- Ganti :shift_id di bawah dengan id shift yang dicetak (atau hapus filternya).
-- =====================================================================

-- 1) Item kasir per shift + status pencocokan ke master
WITH items AS (
    SELECT ct.id            AS tx_id,
           ct.transaction_code,
           ct.created_at,
           ct.shift_id,
           p ->> 'id'       AS item_kode,
           p ->> 'name'     AS item_nama,
           (p ->> 'quantity')::numeric AS qty,
           (p ->> 'subtotal')::numeric AS subtotal
    FROM cashier_transaction ct
    CROSS JOIN LATERAL jsonb_array_elements(ct.products) p
    /* WHERE ct.shift_id = 'PASTE-SHIFT-ID-DI-SINI' */
)
SELECT i.transaction_code,
       i.created_at,
       i.item_kode,
       i.item_nama,
       i.qty,
       i.subtotal,
       COALESCE(pn.nama, pk.nama)            AS master_nama,
       COALESCE(pn.kode, pk.kode)            AS master_kode,
       COALESCE(pn.category_id, pk.category_id) AS master_category_id,
       CASE
         WHEN pn.id IS NULL AND pk.id IS NULL
              THEN 'PRODUK TIDAK DITEMUKAN (nama & kode tidak cocok / produk dihapus / diganti nama)'
         WHEN COALESCE(pn.category_id, pk.category_id) IS NULL
              THEN 'PRODUK ADA, category_id NULL'
         WHEN c.id IS NULL
              THEN 'category_id MENGARAH KE KATEGORI YANG SUDAH DIHAPUS'
         ELSE 'OK -> ' || c.category_name
       END AS status
FROM items i
LEFT JOIN products pn ON pn.nama = i.item_nama                    /* cara laporan mencocokkan (exact) */
LEFT JOIN products pk ON pn.id IS NULL AND pk.kode = i.item_kode   /* fallback kode */
LEFT JOIN categories c ON c.id = COALESCE(pn.category_id, pk.category_id)
WHERE c.id IS NULL                                                  /* hanya yang jadi "Tanpa Kategori" */
ORDER BY i.created_at DESC;


-- 2) Cari kandidat produk yang "mirip" (beda huruf besar/kecil atau spasi)
--    Jika baris ini muncul, penyebabnya nama di transaksi != nama di master.
SELECT DISTINCT
       p ->> 'name' AS nama_di_transaksi,
       p ->> 'id'   AS kode_di_transaksi,
       pr.nama      AS nama_di_master,
       pr.kode      AS kode_di_master
FROM cashier_transaction ct
CROSS JOIN LATERAL jsonb_array_elements(ct.products) p
JOIN products pr
  ON lower(regexp_replace(trim(pr.nama), '\s+', ' ', 'g'))
   = lower(regexp_replace(trim(p ->> 'name'), '\s+', ' ', 'g'))
WHERE NOT EXISTS (SELECT 1 FROM products x WHERE x.nama = p ->> 'name')
  AND NOT EXISTS (SELECT 1 FROM products x WHERE x.kode = p ->> 'id');


-- 3) Cek master: nama produk duplikat (Map di laporan pakai entry TERAKHIR,
--    jadi produk duplikat bisa mengambil kategori yang salah / NULL)
SELECT nama, COUNT(*) AS jumlah,
       array_agg(kode) AS kode_list,
       array_agg(category_id) AS category_list
FROM products
GROUP BY nama
HAVING COUNT(*) > 1;


-- 4) Cek master: produk tanpa kategori / kategori yatim
SELECT p.kode, p.nama, p.category_id,
       CASE WHEN p.category_id IS NULL THEN 'category_id NULL'
            ELSE 'kategori sudah dihapus' END AS masalah
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
WHERE c.id IS NULL;
