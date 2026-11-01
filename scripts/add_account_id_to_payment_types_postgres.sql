-- =====================================================
-- PostgreSQL Migration: Add account_id to payment_types
-- Date: 2025-11-02
-- Description: Adds account_id column to payment_types table for accounting integration
-- =====================================================

-- Check if column already exists and add it if not
DO $$ 
BEGIN
    -- Check if account_id column exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public'
        AND table_name = 'payment_types' 
        AND column_name = 'account_id'
    ) THEN
        -- Add account_id column with foreign key reference
        ALTER TABLE public.payment_types 
        ADD COLUMN account_id UUID REFERENCES chart_of_accounts(id) ON DELETE SET NULL;
        
        -- Add comment to document the relationship
        COMMENT ON COLUMN public.payment_types.account_id IS 'Foreign key reference to chart_of_accounts for income/payment accounting';
        
        -- Create index for better query performance
        CREATE INDEX idx_payment_types_account_id ON public.payment_types(account_id);
        
        RAISE NOTICE 'Column account_id added successfully to payment_types table';
    ELSE
        RAISE NOTICE 'Column account_id already exists in payment_types table';
    END IF;
END $$;

-- Verify the column was added
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_schema = 'public'
AND table_name = 'payment_types' 
AND column_name = 'account_id';
