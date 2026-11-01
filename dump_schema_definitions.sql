-- ============================================================
-- SQL Script to Retrieve Full Schema Definitions (PostgreSQL)
-- ============================================================

-- 1. All Tables (Daftar Tabel)
SELECT 
    table_schema, 
    table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- 2. Table Columns Detailed (Detail Kolom Tabel)
SELECT 
    table_name, 
    column_name, 
    data_type, 
    character_maximum_length, 
    is_nullable, 
    column_default 
FROM information_schema.columns 
WHERE table_schema = 'public' 
ORDER BY table_name, ordinal_position;

-- 3. Views & Definitions (Definisi View)
SELECT 
    table_name as view_name, 
    view_definition 
FROM information_schema.views 
WHERE table_schema = 'public';

-- 4. Rules / Views (Alternative for older Postgres)
SELECT 
    schemaname, 
    viewname, 
    definition 
FROM pg_views 
WHERE schemaname = 'public';

-- 5. Functions / Stored Procedures (Definisi Fungsi)
-- Ini akan menampilkan Source Code fungsi
SELECT 
    n.nspname AS schema,
    p.proname AS function_name,
    pg_get_function_arguments(p.oid) AS arguments,
    pg_get_functiondef(p.oid) AS source_code
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname;

-- 6. Triggers (Daftar Trigger)
SELECT 
    event_object_table AS table_name, 
    trigger_name, 
    event_manipulation AS event, 
    action_timing AS timing, 
    action_statement AS action
FROM information_schema.triggers 
WHERE event_object_schema = 'public';

-- 7. Constraints (Primary Keys, Foreign Keys)
SELECT 
    tc.table_schema, 
    tc.table_name, 
    kcu.column_name, 
    tc.constraint_name, 
    tc.constraint_type
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name 
  AND tc.table_schema = kcu.table_schema
WHERE tc.table_schema = 'public'
ORDER BY tc.table_name, tc.constraint_type;
