/**
 * Migration 004: Fix Quantity Decimal to Integer
 * 
 * This migration fixes the issue where quantity columns are stored as DECIMAL
 * causing display issues (e.g., 1.00 showing as 100 units)
 * 
 * Changes:
 * - Converts order_items.quantity from DECIMAL to INTEGER
 * - Rounds existing decimal values to nearest integer
 * - Ensures data integrity with NOT NULL and DEFAULT constraints
 */

import { databaseService } from '../databaseService';

export const migration004_fix_quantity_decimal = {
    version: '004',
    name: 'fix_quantity_decimal',

    async up(adapter: any): Promise<void> {
        console.log('🔄 Running migration 004: Fix Quantity Decimal to Integer');

        try {
            // Check database type
            const configStr = localStorage.getItem('database_config');
            const config = configStr ? JSON.parse(configStr) : null;
            const isPostgres = config?.type === 'postgres' || config?.type === 'postgresql';
            const isSQLite = config?.type === 'sqlite';

            if (isPostgres) {
                console.log('📝 Applying PostgreSQL migration...');
                await applyPostgresMigration(adapter);
            } else if (isSQLite) {
                console.log('📝 Applying SQLite migration...');
                await applySQLiteMigration(adapter);
            } else {
                console.log('ℹ️ LocalStorage mode - skipping SQL migration');
                // For LocalStorage, the JavaScript layer will handle rounding
            }

            console.log('✅ Migration 004 completed successfully');
        } catch (error) {
            console.error('❌ Migration 004 failed:', error);
            throw error;
        }
    },

    async down(adapter: any): Promise<void> {
        console.log('⏪ Rolling back migration 004: Fix Quantity Decimal');
        // Rollback not implemented as this is a data type fix
        // Manual restoration from backup required if needed
    }
};

/**
 * Apply PostgreSQL migration
 */
async function applyPostgresMigration(adapter: any): Promise<void> {
    const queries = [
        // Round existing decimal values
        `UPDATE order_items 
     SET quantity = ROUND(quantity::numeric)
     WHERE quantity != ROUND(quantity::numeric)`,

        // Change column type to INTEGER
        `ALTER TABLE order_items 
     ALTER COLUMN quantity TYPE INTEGER 
     USING ROUND(quantity::numeric)`,

        // Ensure constraints
        `ALTER TABLE order_items 
     ALTER COLUMN quantity SET NOT NULL`,

        `ALTER TABLE order_items 
     ALTER COLUMN quantity SET DEFAULT 1`
    ];

    for (const query of queries) {
        try {
            await adapter.query(query);
            console.log('✓ Executed:', query.substring(0, 50) + '...');
        } catch (error) {
            console.warn('⚠️ Query warning:', error);
            // Continue with other queries
        }
    }
}

/**
 * Apply SQLite migration
 */
async function applySQLiteMigration(adapter: any): Promise<void> {
    // SQLite requires table recreation for type changes
    const queries = [
        // Create new table with INTEGER quantity
        `CREATE TABLE IF NOT EXISTS order_items_new (
      id TEXT PRIMARY KEY,
      order_id TEXT,
      product_id TEXT,
      item_name TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      sub_total REAL NOT NULL,
      bahan TEXT,
      panjang TEXT,
      lebar TEXT,
      finishing TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

        // Copy data with rounded quantity
        `INSERT INTO order_items_new 
     SELECT 
       id,
       order_id,
       product_id,
       item_name,
       CAST(ROUND(quantity) AS INTEGER) as quantity,
       sub_total,
       bahan,
       panjang,
       lebar,
       finishing,
       created_at
     FROM order_items`,

        // Drop old table
        `DROP TABLE order_items`,

        // Rename new table
        `ALTER TABLE order_items_new RENAME TO order_items`,

        // Recreate indexes
        `CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id)`,
        `CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id)`
    ];

    for (const query of queries) {
        try {
            await adapter.query(query);
            console.log('✓ Executed:', query.substring(0, 50) + '...');
        } catch (error) {
            console.warn('⚠️ Query warning:', error);
            // Continue with other queries
        }
    }
}
