-- Migration: Add account_id column to payment_types table
-- Date: 2025-11-01
-- Description: Add account_id column to link payment types with accounting accounts

-- Add account_id column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'payment_types' 
        AND column_name = 'account_id'
    ) THEN
        ALTER TABLE payment_types 
        ADD COLUMN account_id UUID;
        
        -- Add comment
        COMMENT ON COLUMN payment_types.account_id IS 'Reference to accounting account for this payment type';
    END IF;
END $$;
