-- Create cashier_transaction table
CREATE TABLE IF NOT EXISTS public.cashier_transaction (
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
  created_by UUID REFERENCES auth.users(id),
  account_id UUID REFERENCES public.accounts(id),
  
  -- Indexes for better query performance
  CONSTRAINT cashier_transaction_sub_total_check CHECK (sub_total >= 0),
  CONSTRAINT cashier_transaction_uang_diterima_check CHECK (uang_diterima >= 0),
  CONSTRAINT cashier_transaction_uang_kembalian_check CHECK (uang_kembalian >= 0)
);

-- Create indexes
CREATE INDEX idx_cashier_transaction_code ON public.cashier_transaction(transaction_code);
CREATE INDEX idx_cashier_transaction_created_at ON public.cashier_transaction(created_at);
CREATE INDEX idx_cashier_transaction_payment_method ON public.cashier_transaction(payment_method);
CREATE INDEX idx_cashier_transaction_created_by ON public.cashier_transaction(created_by);
CREATE INDEX idx_cashier_transaction_account_id ON public.cashier_transaction(account_id);

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_cashier_transaction_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cashier_transaction_updated_at_trigger
BEFORE UPDATE ON public.cashier_transaction
FOR EACH ROW
EXECUTE FUNCTION update_cashier_transaction_updated_at();

-- Enable RLS (Row Level Security)
ALTER TABLE public.cashier_transaction ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Enable read access for authenticated users" ON public.cashier_transaction
  FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Enable insert for authenticated users" ON public.cashier_transaction
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Enable update for authenticated users" ON public.cashier_transaction
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Add comment to table
COMMENT ON TABLE public.cashier_transaction IS 'Stores cashier transactions with product details and payment information';
COMMENT ON COLUMN public.cashier_transaction.products IS 'JSON array containing product details: [{id, name, quantity, price, subtotal, category}]';
COMMENT ON COLUMN public.cashier_transaction.transaction_code IS 'Unique transaction identifier code';
COMMENT ON COLUMN public.cashier_transaction.receipt_printed IS 'Flag indicating if receipt has been printed';
