-- =====================================================
-- Supabase Migration: Create payment_type_category ENUM
-- Version: 20250102000001
-- Date: 2025-11-02
-- Description: Create ENUM type for payment_types.type column
-- =====================================================

-- Create the ENUM type for payment type categories
CREATE TYPE payment_type_category AS ENUM ('Digital', 'Card', 'Tunai');

-- Add comment to document the ENUM
COMMENT ON TYPE payment_type_category IS 'Kategori tipe pembayaran: Digital (QRIS, E-wallet), Card (Debit/Credit), Tunai (Cash)';

-- Alter the payment_types table to use the ENUM type
ALTER TABLE public.payment_types 
ALTER COLUMN type TYPE payment_type_category 
USING type::payment_type_category;

-- Add comment to the column
COMMENT ON COLUMN public.payment_types.type IS 'Kategori pembayaran menggunakan ENUM: Digital, Card, atau Tunai';
