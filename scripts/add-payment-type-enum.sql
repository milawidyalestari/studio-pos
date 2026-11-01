-- =====================================================
-- PostgreSQL Migration: Create payment_type_category ENUM
-- Date: 2025-11-02
-- Description: Create ENUM type for payment_types.type column
-- =====================================================

-- Step 1: Create the ENUM type
DO $$ 
BEGIN
    -- Check if the ENUM type already exists
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_type_category') THEN
        CREATE TYPE payment_type_category AS ENUM ('Digital', 'Card', 'Tunai');
        RAISE NOTICE 'ENUM type payment_type_category created successfully';
    ELSE
        RAISE NOTICE 'ENUM type payment_type_category already exists';
    END IF;
END $$;

-- Step 2: Alter the payment_types table to use the ENUM type
DO $$ 
BEGIN
    -- Check if the column type is already payment_type_category
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public'
        AND table_name = 'payment_types' 
        AND column_name = 'type'
        AND data_type = 'character varying'
    ) THEN
        -- Alter column to use ENUM type
        ALTER TABLE public.payment_types 
        ALTER COLUMN type TYPE payment_type_category 
        USING type::payment_type_category;
        
        RAISE NOTICE 'Column type altered to use payment_type_category ENUM';
    ELSE
        RAISE NOTICE 'Column type already uses payment_type_category ENUM or does not exist';
    END IF;
END $$;

-- Step 3: Add comment to document the ENUM
COMMENT ON TYPE payment_type_category IS 'Kategori tipe pembayaran: Digital (QRIS, E-wallet), Card (Debit/Credit), Tunai (Cash)';

-- Step 4: Verify the change
SELECT 
    column_name,
    data_type,
    udt_name
FROM information_schema.columns 
WHERE table_schema = 'public'
AND table_name = 'payment_types' 
AND column_name = 'type';

-- Display success message
SELECT 'Migration completed successfully! payment_type_category ENUM created and applied.' AS status;
