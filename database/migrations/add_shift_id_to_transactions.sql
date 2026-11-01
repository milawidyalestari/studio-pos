-- Migration: Add shift_id to cashier_transaction and orders tables

-- Add shift_id to cashier_transaction if it doesn't exist
ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES cashier_shifts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_cashier_transaction_shift_id ON cashier_transaction(shift_id);

-- Add shift_id to orders if it doesn't exist
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES cashier_shifts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_orders_shift_id ON orders(shift_id);
