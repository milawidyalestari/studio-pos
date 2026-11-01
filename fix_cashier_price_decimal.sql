-- ============================================================
-- SQL Migration: Fix Cashier Transaction JSONB Price Decimals
-- ============================================================
-- Purpose: Fix price and subtotal values in JSONB products column
--         that may have been stored with decimal values
-- Problem: Prices stored as 200.00 in JSON may be displayed as 2.00
--         due to division by 100 or decimal precision issues
-- Solution: Round all numeric values to integers
-- ============================================================

-- For PostgreSQL Database
-- ============================================================

-- Function to update a single product's price and subtotal in JSONB array
CREATE OR REPLACE FUNCTION fix_product_decimals(products_json jsonb) 
RETURNS jsonb AS $$
DECLARE
    product jsonb;
    products_array jsonb := '[]'::jsonb;
    updated_product jsonb;
BEGIN
    -- Loop through each product in the array
    FOR product IN SELECT * FROM jsonb_array_elements(products_json)
    LOOP
        -- Round numeric values to integers
        updated_product := jsonb_build_object(
            'id', product->'id',
            'name', product->'name',
            'quantity', ROUND((product->>'quantity')::numeric),
            'price', ROUND((product->>'price')::numeric),
            'subtotal', ROUND((product->>'subtotal')::numeric)
        );
        
        -- Append to array
        products_array := products_array || jsonb_build_array(updated_product);
    END LOOP;
    
    RETURN products_array;
END;
$$ LANGUAGE plpgsql;

-- Update all cashier transactions to fix decimal values
UPDATE cashier_transaction
SET products = fix_product_decimals(products),
    sub_total = ROUND(sub_total),
    uang_diterima = ROUND(uang_diterima),
    uang_kembalian = ROUND(uang_kembalian),
    ppn = ROUND(COALESCE(ppn, 0)),
    discount = ROUND(COALESCE(discount, 0))
WHERE 
    -- Only update if there are decimal values
    products::text LIKE '%.%' 
    OR sub_total != ROUND(sub_total)
    OR uang_diterima != ROUND(uang_diterima)
    OR uang_kembalian != ROUND(uang_kembalian)
    OR ppn != ROUND(COALESCE(ppn, 0))
    OR discount != ROUND(COALESCE(discount, 0));

-- Clean up the temporary function
DROP FUNCTION IF EXISTS fix_product_decimals(jsonb);


-- ============================================================
-- Verification Queries
-- ============================================================

-- Check for any remaining decimal values in products JSONB
-- SELECT 
--     id, 
--     transaction_code, 
--     products
-- FROM cashier_transaction 
-- WHERE products::text LIKE '%.%'
-- LIMIT 10;

-- View sample data to verify
-- SELECT 
--     id,
--     transaction_code,
--     products,
--     sub_total,
--     uang_diterima,
--     uang_kembalian,
--     ppn,
--     discount
-- FROM cashier_transaction 
-- ORDER BY created_at DESC
-- LIMIT 5;

-- Count affected rows
-- SELECT COUNT(*) as total_transactions
-- FROM cashier_transaction;
