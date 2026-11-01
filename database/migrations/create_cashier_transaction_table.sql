-- Create cashier_transaction table for PostgreSQL
-- This migration creates the cashier transaction table for recording all cashier transactions

CREATE TABLE IF NOT EXISTS cashier_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code VARCHAR(50) NOT NULL UNIQUE,
  products JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of products with details
  category VARCHAR(100),
  sub_total BIGINT NOT NULL DEFAULT 0, -- in cents/smallest unit
  uang_diterima BIGINT NOT NULL DEFAULT 0, -- money received
  uang_kembalian BIGINT NOT NULL DEFAULT 0, -- change
  ppn BIGINT DEFAULT 0, -- tax amount
  discount BIGINT DEFAULT 0, -- discount amount
  payment_method VARCHAR(50) NOT NULL, -- e.g., 'cash', 'transfer', 'card'
  receipt_printed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_by UUID,
  account_id UUID,
  
  -- Constraints for data validation
  CONSTRAINT cashier_transaction_sub_total_check CHECK (sub_total >= 0),
  CONSTRAINT cashier_transaction_uang_diterima_check CHECK (uang_diterima >= 0),
  CONSTRAINT cashier_transaction_uang_kembalian_check CHECK (uang_kembalian >= 0)
);

-- Create indexes for better query performance
CREATE INDEX idx_cashier_transaction_code ON cashier_transaction(transaction_code);
CREATE INDEX idx_cashier_transaction_created_at ON cashier_transaction(created_at);
CREATE INDEX idx_cashier_transaction_payment_method ON cashier_transaction(payment_method);
CREATE INDEX idx_cashier_transaction_created_by ON cashier_transaction(created_by);
CREATE INDEX idx_cashier_transaction_account_id ON cashier_transaction(account_id);

-- Create trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_cashier_transaction_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cashier_transaction_updated_at_trigger
BEFORE UPDATE ON cashier_transaction
FOR EACH ROW
EXECUTE FUNCTION update_cashier_transaction_updated_at();

-- Add comments to table and columns
COMMENT ON TABLE cashier_transaction IS 'Stores cashier transactions with product details and payment information';
COMMENT ON COLUMN cashier_transaction.id IS 'Unique transaction identifier (UUID)';
COMMENT ON COLUMN cashier_transaction.transaction_code IS 'Unique transaction code (e.g., TRX-1234567890-1234)';
COMMENT ON COLUMN cashier_transaction.products IS 'JSON array containing product details: [{id, name, quantity, price, subtotal, category, description, ukuran}]';
COMMENT ON COLUMN cashier_transaction.category IS 'Transaction category (optional)';
COMMENT ON COLUMN cashier_transaction.sub_total IS 'Total transaction amount in smallest currency unit';
COMMENT ON COLUMN cashier_transaction.uang_diterima IS 'Amount of money received from customer';
COMMENT ON COLUMN cashier_transaction.uang_kembalian IS 'Change amount returned to customer';
COMMENT ON COLUMN cashier_transaction.ppn IS 'Tax/PPN amount';
COMMENT ON COLUMN cashier_transaction.discount IS 'Discount amount';
COMMENT ON COLUMN cashier_transaction.payment_method IS 'Payment method used (cash, transfer, card, etc.)';
COMMENT ON COLUMN cashier_transaction.receipt_printed IS 'Flag indicating if receipt has been printed';
COMMENT ON COLUMN cashier_transaction.created_at IS 'Timestamp when transaction was created';
COMMENT ON COLUMN cashier_transaction.updated_at IS 'Timestamp when transaction was last updated';
COMMENT ON COLUMN cashier_transaction.created_by IS 'User ID who created the transaction';
COMMENT ON COLUMN cashier_transaction.account_id IS 'Associated account ID';
