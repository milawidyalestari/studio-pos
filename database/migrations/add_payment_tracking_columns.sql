-- Migration: Add separate DP and pelunasan payment tracking columns
-- This fixes two bugs:
-- 1. Wrong payment date in dashboard (payment_update not set on pelunasan)
-- 2. DP and pelunasan payment methods overwriting each other in single column

-- Add dp_payment_type: stores the payment method used for down payment (separate from pelunasan)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_type UUID REFERENCES payment_types(id);

-- Add dp_payment_date: timestamp when the down payment was actually made
ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_date TIMESTAMPTZ;

-- Add pelunasan_payment_date: timestamp when the pelunasan (final payment) was actually made  
ALTER TABLE orders ADD COLUMN IF NOT EXISTS pelunasan_payment_date TIMESTAMPTZ;

-- Backfill existing orders: set dp_payment_date from created_at for orders that already have a down_payment
UPDATE orders 
SET dp_payment_date = created_at 
WHERE down_payment > 0 AND dp_payment_date IS NULL;

-- Backfill existing orders: set pelunasan_payment_date from payment_update (or created_at) for orders with pelunasan
UPDATE orders 
SET pelunasan_payment_date = COALESCE(payment_update, created_at)
WHERE pelunasan > 0 AND pelunasan_payment_date IS NULL;

-- Backfill existing orders: copy payment_type to dp_payment_type for orders that only have DP (no pelunasan)
-- This preserves the payment method info for orders where DP was the only payment
UPDATE orders 
SET dp_payment_type = payment_type_id
WHERE down_payment > 0 AND pelunasan = 0 AND dp_payment_type IS NULL AND payment_type_id IS NOT NULL;
