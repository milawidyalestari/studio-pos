-- ============================================================
-- SQL Migration: Fix Price/Total Decimal to Integer
-- ============================================================
-- Purpose: Change unit_price and sub_total columns from DECIMAL to INTEGER
-- Reason: Indonesian Rupiah doesn't use decimal cents
-- This eliminates unnecessary .00 decimals in price display
-- ============================================================

-- For PostgreSQL Database
-- ============================================================

-- 1. Update order_items table - Round existing decimal values first
UPDATE order_items 
SET unit_price = ROUND(unit_price::numeric),
    sub_total = ROUND(sub_total::numeric)
WHERE unit_price != ROUND(unit_price::numeric) 
   OR sub_total != ROUND(sub_total::numeric);

-- 2. Change unit_price column type to BIGINT (to handle large prices)
ALTER TABLE order_items 
ALTER COLUMN unit_price TYPE BIGINT 
USING ROUND(unit_price::numeric);

-- 3. Change sub_total column type to BIGINT
ALTER TABLE order_items 
ALTER COLUMN sub_total TYPE BIGINT 
USING ROUND(sub_total::numeric);

-- 4. Ensure NOT NULL constraints (if not already set)
ALTER TABLE order_items 
ALTER COLUMN unit_price SET NOT NULL,
ALTER COLUMN unit_price SET DEFAULT 0;

ALTER TABLE order_items 
ALTER COLUMN sub_total SET NOT NULL,
ALTER COLUMN sub_total SET DEFAULT 0;


-- ============================================================
-- For SQLite Database
-- ============================================================
-- SQLite doesn't support ALTER COLUMN TYPE directly
-- We need to recreate the table

-- Step 1: Create backup of current table
CREATE TABLE IF NOT EXISTS order_items_backup AS 
SELECT * FROM order_items;

-- Step 2: Drop existing table
DROP TABLE IF EXISTS order_items;

-- Step 3: Create new table with INTEGER types for prices
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT,
  product_id TEXT,
  item_name TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price INTEGER NOT NULL DEFAULT 0,
  sub_total INTEGER NOT NULL DEFAULT 0,
  bahan TEXT,
  panjang TEXT,
  lebar TEXT,
  finishing TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Step 4: Copy data from backup, rounding decimal values
INSERT INTO order_items 
SELECT 
  id,
  order_id,
  product_id,
  item_name,
  CAST(ROUND(quantity) AS INTEGER) as quantity,
  CAST(ROUND(unit_price) AS INTEGER) as unit_price,
  CAST(ROUND(sub_total) AS INTEGER) as sub_total,
  bahan,
  panjang,
  lebar,
  finishing,
  created_at
FROM order_items_backup;

-- Step 5: Drop backup table
DROP TABLE order_items_backup;

-- Step 6: Recreate indexes
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);


-- ============================================================
-- Additional: Update other price-related tables (if needed)
-- ============================================================

-- If you have a products table with prices:
-- UPDATE products 
-- SET price = ROUND(price::numeric), 
--     cost = ROUND(cost::numeric)
-- WHERE price != ROUND(price::numeric) 
--    OR cost != ROUND(cost::numeric);

-- ALTER TABLE products 
-- ALTER COLUMN price TYPE BIGINT USING ROUND(price::numeric),
-- ALTER COLUMN cost TYPE BIGINT USING ROUND(cost::numeric);


-- If you have a transactions table with amounts:
-- UPDATE transactions 
-- SET amount = ROUND(amount::numeric)
-- WHERE amount != ROUND(amount::numeric);

-- ALTER TABLE transactions 
-- ALTER COLUMN amount TYPE BIGINT USING ROUND(amount::numeric);


-- ============================================================
-- Verification Queries
-- ============================================================

-- Check data types (PostgreSQL)
-- SELECT column_name, data_type, numeric_precision, numeric_scale
-- FROM information_schema.columns 
-- WHERE table_name = 'order_items' 
-- AND column_name IN ('unit_price', 'sub_total', 'quantity');

-- Check for any remaining decimal values (should return 0 rows)
-- SELECT id, unit_price, sub_total 
-- FROM order_items 
-- WHERE CAST(unit_price AS TEXT) LIKE '%.%' 
--    OR CAST(sub_total AS TEXT) LIKE '%.%';

-- View sample data
-- SELECT id, item_name, quantity, unit_price, sub_total 
-- FROM order_items 
-- ORDER BY created_at DESC
-- LIMIT 10;

-- Verify calculations
-- SELECT id, item_name, quantity, unit_price, 
--        (quantity * unit_price) as calculated_total, 
--        sub_total,
--        (quantity * unit_price - sub_total) as difference
-- FROM order_items 
-- WHERE (quantity * unit_price) != sub_total
-- LIMIT 10;


-- ============================================================
-- Rollback (if needed - BACKUP DATA FIRST!)
-- ============================================================
-- PostgreSQL:
-- ALTER TABLE order_items 
-- ALTER COLUMN unit_price TYPE DECIMAL(15,2),
-- ALTER COLUMN sub_total TYPE DECIMAL(15,2);

-- SQLite: Restore from backup file
-- (Ensure you have a database backup before running migration)
