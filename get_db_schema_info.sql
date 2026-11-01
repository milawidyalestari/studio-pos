-- 1. Get List of All Schemas
SELECT schema_name 
FROM information_schema.schemata;

-- 2. Get List of All Tables in 'public' schema
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE';

-- 3. Get Detailed Schema (All Tables & Columns) in 'public'
-- Gunakan ini untuk cek apakah kolom 'customer_name' sudah ada di 'cashier_transaction'
SELECT 
    table_name, 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

-- 4. Check specific table 'cashier_transaction'
SELECT * 
FROM information_schema.columns 
WHERE table_name = 'cashier_transaction';
