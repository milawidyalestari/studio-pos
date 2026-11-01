const { Client } = require('pg');
require('dotenv').config();

const configs = [
    {
        host: 'localhost',
        port: 5432,
        database: 'studiopos',
        user: 'postgres',
        password: '123'
    },
    {
        host: '192.168.1.44',
        port: 5432,
        database: 'studio_pos',
        user: 'postgres',
        password: '123'
    }
];

async function migrate(config) {
    const client = new Client(config);
    try {
        await client.connect();
        console.log(`\n--- Connected to DB successfully: ${config.host}/${config.database} ---`);

        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_type UUID;');
        console.log(`Added dp_payment_type to ${config.database}`);
        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_date TIMESTAMPTZ;');
        console.log(`Added dp_payment_date to ${config.database}`);
        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS pelunasan_payment_date TIMESTAMPTZ;');
        console.log(`Added pelunasan_payment_date to ${config.database}`);

        // Additional columns for new DP logic
        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_shift_id UUID REFERENCES cashier_shifts(id);');
        console.log(`Added dp_shift_id to ${config.database}`);
        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS pelunasan_shift_id UUID REFERENCES cashier_shifts(id);');
        console.log(`Added pelunasan_shift_id to ${config.database}`);
        return true;
    } catch (err) {
        console.error(`Failed to connect/migrate ${config.host}/${config.database}: ${err.message}`);
        return false;
    } finally {
        try { await client.end(); } catch (e) { }
    }
}

async function run() {
    for (const config of configs) {
        await migrate(config);
        // DO NOT break, run on ALL configs to ensure we hit the user's active DB
    }
}

run();
