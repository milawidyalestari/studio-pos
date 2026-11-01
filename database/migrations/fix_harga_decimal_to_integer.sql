-- Migration: Mengubah tipe data harga_beli dan harga_jual dari DECIMAL(15,2) ke INTEGER
-- Tujuan: Menghilangkan desimal pada harga produk
-- Tanggal: 2025-11-05

-- Untuk PostgreSQL/Supabase
-- Ubah tipe data kolom harga_beli dan harga_jual di tabel products
ALTER TABLE products 
  ALTER COLUMN harga_beli TYPE INTEGER USING ROUND(harga_beli)::INTEGER,
  ALTER COLUMN harga_jual TYPE INTEGER USING ROUND(harga_jual)::INTEGER;

-- Update default values
ALTER TABLE products 
  ALTER COLUMN harga_beli SET DEFAULT 0,
  ALTER COLUMN harga_jual SET DEFAULT 0;

-- Verifikasi perubahan
-- SELECT column_name, data_type FROM information_schema.columns 
-- WHERE table_name = 'products' AND column_name IN ('harga_beli', 'harga_jual');
