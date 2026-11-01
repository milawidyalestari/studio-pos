-- ============================================================
-- SQL Migration: Fix Quantity Decimal to Integer
-- ============================================================
-- Purpose: Change quantity columns from DECIMAL to INTEGER
-- And round existing decimal values to nearest integer
-- ============================================================

-- For PostgreSQL Database
-- ============================================================

-- 1. Update order_items table
-- First, round all existing decimal quantity values to integer
UPDATE order_items 
SET quantity = ROUND(quantity::numeric)
WHERE quantity != ROUND(quantity::numeric);

-- Then, change column type to INTEGER
ALTER TABLE order_items 
ALTER COLUMN quantity TYPE INTEGER 
USING ROUND(quantity::numeric);

-- Ensure NOT NULL and DEFAULT constraints
ALTER TABLE order_items 
ALTER COLUMN quantity SET NOT NULL,
ALTER COLUMN quantity SET DEFAULT 1;


-- 2. Update cashier_transaction products JSON
-- Note: For cashier_transaction, if products are stored as JSON/JSONB,
-- we need to update the JSON structure. This is more complex.
-- The application layer (JavaScript) will handle rounding on read.

-- If you have a products table with quantity:
-- UPDATE products 
-- SET stock = ROUND(stock::numeric)
-- WHERE stock != ROUND(stock::numeric);

-- ALTER TABLE products 
-- ALTER COLUMN stock TYPE INTEGER 
-- USING ROUND(stock::numeric);


-- ============================================================
-- For SQLite Database
-- ============================================================
-- SQLite doesn't support ALTER COLUMN TYPE directly
-- We need to recreate the table

-- Step 1: Create new table with correct schema
CREATE TABLE IF NOT EXISTS order_items_new (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  product_id TEXT,
  item_name TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  sub_total REAL NOT NULL,
  bahan TEXT,
  panjang TEXT,
  lebar TEXT,
  finishing TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Step 2: Copy data from old table, rounding quantity
INSERT INTO order_items_new 
SELECT 
  id,
  order_id,
  product_id,
  item_name,
  CAST(ROUND(quantity) AS INTEGER) as quantity,
  sub_total,
  bahan,
  panjang,
  lebar,
  finishing,
  created_at
FROM order_items;

-- Step 3: Drop old table
DROP TABLE order_items;

-- Step 4: Rename new table to original name
ALTER TABLE order_items_new RENAME TO order_items;

-- Step 5: Recreate indexes
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);


-- ============================================================
-- Verification Queries
-- ============================================================

-- Check if any quantity values are still decimal (PostgreSQL)
-- SELECT id, quantity 
-- FROM order_items 
-- WHERE quantity::text LIKE '%.%';

-- Check data types (PostgreSQL)
-- SELECT column_name, data_type 
-- FROM information_schema.columns 
-- WHERE table_name = 'order_items' 
-- AND column_name = 'quantity';

-- View sample data
-- SELECT id, item_name, quantity, sub_total 
-- FROM order_items 
-- LIMIT 10;


-- ============================================================
-- Rollback (if needed)
-- ============================================================
-- PostgreSQL:
-- ALTER TABLE order_items ALTER COLUMN quantity TYPE DECIMAL(10,2);

-- SQLite: Restore from backup
-- (SQLite changes are harder to rollback, ensure you have backup)
