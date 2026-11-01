-- Migration: Add discount_type column to orders table
-- This allows storing whether discount is percentage or nominal amount

-- Add discount_type column if it doesn't exist
ALTER TABLE orders 
ADD COLUMN IF NOT EXISTS discount_type VARCHAR(10) DEFAULT 'percent' CHECK (discount_type IN ('percent', 'nominal'));

-- Set default for existing records
UPDATE orders 
SET discount_type = 'percent' 
WHERE discount_type IS NULL;

-- Add comment
COMMENT ON COLUMN orders.discount_type IS 'Type of discount: percent or nominal';
