/**
 * Migration 006: Add Customer Name to Cashier Transaction
 * 
 * This migration adds the 'customer_name' column to the 'cashier_transaction' table.
 * This field is required to store the customer name input from the cashier page.
 */

import { databaseService } from '../databaseService';

export const migration006_add_customer_name_cashier = {
    version: '006',
    name: 'add_customer_name_cashier',

    async up(adapter: any): Promise<void> {
        console.log('🔄 Running migration 006: Add Customer Name to Cashier Transaction');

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
            }

            console.log('✅ Migration 006 completed successfully');
        } catch (error) {
            console.error('❌ Migration 006 failed:', error);
            throw error;
        }
    },

    async down(adapter: any): Promise<void> {
        console.log('⏪ Rolling back migration 006');
        // Rollback usually drops the column
    }
};

/**
 * Apply PostgreSQL migration
 */
async function applyPostgresMigration(adapter: any): Promise<void> {
    const query = `
        ALTER TABLE cashier_transaction 
        ADD COLUMN IF NOT EXISTS customer_name TEXT DEFAULT 'Guest'
    `;

    try {
        await adapter.query(query);
        console.log('✓ Executed:', query.trim());
    } catch (error) {
        console.warn('⚠️ Query warning:', error);
        // Ignore if column already exists error if "IF NOT EXISTS" is not supported by some postgres versions (though it usually is)
    }
}

/**
 * Apply SQLite migration
 */
async function applySQLiteMigration(adapter: any): Promise<void> {
    // Check if column exists first to avoid error
    try {
        // SQLite doesn't support IF NOT EXISTS in ADD COLUMN in standard way across all versions easily,
        // but let's try strict ADD COLUMN and catch error if it exists.
        const query = `ALTER TABLE cashier_transaction ADD COLUMN customer_name TEXT DEFAULT 'Guest'`;
        await adapter.query(query);
        console.log('✓ Executed:', query);
    } catch (error: any) {
        // Check if error is because column already exists
        if (error?.toString().includes('duplicate column name')) {
            console.log('ℹ️ Column customer_name already exists, skipping.');
        } else {
            console.warn('⚠️ Query warning:', error);
            throw error; // Rethrow real errors
        }
    }
}
