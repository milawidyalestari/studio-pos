-- =====================================================
-- Simple PostgreSQL Script: Add account_id to payment_types
-- Date: 2025-11-02
-- Description: Direct ALTER TABLE command to add account_id column
-- Note: This will fail if column already exists
-- =====================================================

-- Add account_id column to payment_types table
ALTER TABLE payment_types 
ADD COLUMN account_id UUID;

-- Add foreign key constraint to chart_of_accounts
ALTER TABLE payment_types
ADD CONSTRAINT fk_payment_types_account_id 
FOREIGN KEY (account_id) REFERENCES chart_of_accounts(id) ON DELETE SET NULL;

-- Add comment to document the relationship
COMMENT ON COLUMN payment_types.account_id IS 'Foreign key reference to chart_of_accounts for income/payment accounting';

-- Create index for better query performance
CREATE INDEX idx_payment_types_account_id ON payment_types(account_id);

-- Display success message
SELECT 'Column account_id added successfully to payment_types table' AS status;
