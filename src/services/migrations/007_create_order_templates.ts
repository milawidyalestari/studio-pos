/**
 * Migration 007: Create order_templates table
 */

export const migration007_create_order_templates = {
    version: '007',
    name: 'create_order_templates',

    async up(adapter: any): Promise<void> {
        console.log('🔄 Running migration 007: Create order_templates table');

        try {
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

            console.log('✅ Migration 007 completed successfully');
        } catch (error) {
            console.error('❌ Migration 007 failed:', error);
            throw error;
        }
    },

    async down(adapter: any): Promise<void> {
        console.log('⏪ Rolling back migration 007');
    }
};

async function applyPostgresMigration(adapter: any): Promise<void> {
    const query = `
        CREATE TABLE IF NOT EXISTS order_templates (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            name VARCHAR(255) NOT NULL,
            form_data TEXT NOT NULL,
            order_list TEXT NOT NULL,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );
    `;

    try {
        await adapter.query(query);
        console.log('✓ Executed:', query.trim());
    } catch (error) {
        console.warn('⚠️ Query warning:', error);
        throw error;
    }
}

async function applySQLiteMigration(adapter: any): Promise<void> {
    const query = `
        CREATE TABLE IF NOT EXISTS order_templates (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            form_data TEXT NOT NULL,
            order_list TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
    `;

    try {
        await adapter.query(query);
        console.log('✓ Executed:', query.trim());
    } catch (error: any) {
        console.warn('⚠️ Query warning:', error);
        throw error;
    }
}
