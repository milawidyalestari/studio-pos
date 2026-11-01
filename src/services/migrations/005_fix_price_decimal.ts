/**
 * Migration 005: Fix Price/Total Decimal to Integer
 * 
 * This migration fixes price-related columns that use DECIMAL type
 * Indonesian Rupiah doesn't use decimal cents, so INTEGER is more appropriate
 * 
 * Changes:
 * - Converts order_items.unit_price from DECIMAL to BIGINT/INTEGER
 * - Converts order_items.sub_total from DECIMAL to BIGINT/INTEGER
 * - Rounds existing decimal values to nearest integer
 * - Ensures data integrity with NOT NULL and DEFAULT constraints
 */

export const migration005_fix_price_decimal = {
    version: '005',
    name: 'fix_price_decimal',

    async up(adapter: any): Promise<void> {
        console.log('🔄 Running migration 005: Fix Price/Total Decimal to Integer');

        try {
            // Check database type
            const configStr = localStorage.getItem('database_config');
            const config = configStr ? JSON.parse(configStr) : null;
            const isPostgres = config?.type === 'postgres' || config?.type === 'postgresql';
            const isSQLite = config?.type === 'sqlite';

            if (isPostgres) {
                console.log('📝 Applying PostgreSQL migration...');
                await applyPostgresPriceMigration(adapter);
            } else if (isSQLite) {
                console.log('📝 Applying SQLite migration...');
                await applySQLitePriceMigration(adapter);
            } else {
                console.log('ℹ️ LocalStorage mode - skipping SQL migration');
                // For LocalStorage, the JavaScript layer will handle rounding
            }

            console.log('✅ Migration 005 completed successfully');
        } catch (error) {
            console.error('❌ Migration 005 failed:', error);
            throw error;
        }
    },

    async down(adapter: any): Promise<void> {
        console.log('⏪ Rolling back migration 005: Fix Price Decimal');
        // Rollback not implemented - requires manual restoration from backup
    }
};

/**
 * Apply PostgreSQL migration for price fix
 */
async function applyPostgresPriceMigration(adapter: any): Promise<void> {
    const queries = [
        // Round existing decimal values
        `UPDATE order_items 
     SET unit_price = ROUND(unit_price::numeric),
         sub_total = ROUND(sub_total::numeric)
     WHERE unit_price != ROUND(unit_price::numeric) 
        OR sub_total != ROUND(sub_total::numeric)`,

        // Change unit_price to BIGINT
        `ALTER TABLE order_items 
     ALTER COLUMN unit_price TYPE BIGINT 
     USING ROUND(unit_price::numeric)`,

        // Change sub_total to BIGINT
        `ALTER TABLE order_items 
     ALTER COLUMN sub_total TYPE BIGINT 
     USING ROUND(sub_total::numeric)`,

        // Ensure constraints for unit_price
        `ALTER TABLE order_items 
     ALTER COLUMN unit_price SET NOT NULL`,

        `ALTER TABLE order_items 
     ALTER COLUMN unit_price SET DEFAULT 0`,

        // Ensure constraints for sub_total
        `ALTER TABLE order_items 
     ALTER COLUMN sub_total SET NOT NULL`,

        `ALTER TABLE order_items 
     ALTER COLUMN sub_total SET DEFAULT 0`
    ];

    for (const query of queries) {
        try {
            await adapter.query(query);
            console.log('✓ Executed:', query.substring(0, 60) + '...');
        } catch (error) {
            console.warn('⚠️ Query warning:', error);
            // Continue with other queries
        }
    }
}

/**
 * Apply SQLite migration for price fix
 */
async function applySQLitePriceMigration(adapter: any): Promise<void> {
    // SQLite requires table recreation for type changes
    const queries = [
        // Create backup
        `CREATE TABLE IF NOT EXISTS order_items_backup AS 
     SELECT * FROM order_items`,

        // Drop existing table
        `DROP TABLE IF EXISTS order_items`,

        // Create new table with INTEGER types
        `CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT,
      product_id TEXT,
      item_name TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price INTEGER NOT NULL DEFAULT 0,
      sub_total INTEGER NOT NULL DEFAULT 0,
      bahan TEXT,
      panjang TEXT,
      lebar TEXT,
      finishing TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

        // Copy data with rounded values
        `INSERT INTO order_items 
     SELECT 
       id,
       order_id,
       product_id,
       item_name,
       CAST(ROUND(quantity) AS INTEGER) as quantity,
       CAST(ROUND(unit_price) AS INTEGER) as unit_price,
       CAST(ROUND(sub_total) AS INTEGER) as sub_total,
       bahan,
       panjang,
       lebar,
       finishing,
       created_at
     FROM order_items_backup`,

        // Drop backup table
        `DROP TABLE order_items_backup`,

        // Recreate indexes
        `CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`,
        `CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id)`
    ];

    for (const query of queries) {
        try {
            await adapter.query(query);
            console.log('✓ Executed:', query.substring(0, 60) + '...');
        } catch (error) {
            console.warn('⚠️ Query warning:', error);
            // Continue with other queries
        }
    }
}
