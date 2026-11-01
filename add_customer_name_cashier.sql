-- Migration to add customer_name column to cashier_transaction table
-- This is required for the Cashier feature to store customer names.

-- For PostgreSQL:
ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS customer_name TEXT DEFAULT 'Guest';

-- For SQLite (Run this if using SQLite):
-- ALTER TABLE cashier_transaction ADD COLUMN customer_name TEXT DEFAULT 'Guest';
