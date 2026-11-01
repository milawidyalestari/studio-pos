-- Migration: Mengubah tipe data harga_beli dan harga_jual dari REAL ke INTEGER (SQLite)
-- Tujuan: Menghilangkan desimal pada harga produk
-- Tanggal: 2025-11-05

-- Untuk SQLite
-- SQLite tidak mendukung ALTER COLUMN TYPE secara langsung, jadi kita perlu:
-- 1. Buat tabel baru dengan struktur yang benar
-- 2. Copy data dari tabel lama
-- 3. Hapus tabel lama
-- 4. Rename tabel baru

BEGIN TRANSACTION;

-- Buat tabel baru dengan tipe data INTEGER untuk harga
CREATE TABLE products_new (
    id TEXT PRIMARY KEY,
    kode TEXT UNIQUE NOT NULL,
    nama TEXT NOT NULL,
    jenis TEXT NOT NULL,
    satuan TEXT NOT NULL,
    harga_beli INTEGER DEFAULT 0,
    harga_jual INTEGER DEFAULT 0,
    stok_awal INTEGER DEFAULT 0,
    stok_masuk INTEGER DEFAULT 0,
    stok_keluar INTEGER DEFAULT 0,
    stok_akhir INTEGER DEFAULT 0,
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    bahan_id TEXT REFERENCES materials(id) ON DELETE SET NULL,
    kunci_harga INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Copy data dari tabel lama ke tabel baru (dengan konversi ROUND untuk menghilangkan desimal)
INSERT INTO products_new (
    id, kode, nama, jenis, satuan, 
    harga_beli, harga_jual, 
    stok_awal, stok_masuk, stok_keluar, stok_akhir,
    category_id, bahan_id, kunci_harga, created_at, updated_at
)
SELECT 
    id, kode, nama, jenis, satuan,
    CAST(ROUND(harga_beli) AS INTEGER) as harga_beli,
    CAST(ROUND(harga_jual) AS INTEGER) as harga_jual,
    stok_awal, stok_masuk, stok_keluar, stok_akhir,
    category_id, bahan_id, kunci_harga, created_at, updated_at
FROM products;

-- Hapus tabel lama
DROP TABLE products;

-- Rename tabel baru menjadi products
ALTER TABLE products_new RENAME TO products;

-- Buat ulang index jika ada
CREATE INDEX IF NOT EXISTS idx_products_kode ON products(kode);
CREATE INDEX IF NOT EXISTS idx_products_jenis ON products(jenis);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);

COMMIT;
