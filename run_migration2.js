const { Client } = require('pg');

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
        console.log(`Connected to DB successfully: ${config.host}/${config.database}`);

        // Add columns for split shift tracking
        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_shift_id UUID REFERENCES cashier_shifts(id);');
        console.log(`Added dp_shift_id to ${config.database}`);

        await client.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS pelunasan_shift_id UUID REFERENCES cashier_shifts(id);');
        console.log(`Added pelunasan_shift_id to ${config.database}`);

        // Backfill: if an order has a shift_id (which means pelunasan was done via BayarTagihan), map it to pelunasan_shift_id
        // Note: We don't have shift_id for DPs historically because RequestOrderModal didn't send it.
        await client.query(`
      UPDATE orders 
      SET pelunasan_shift_id = shift_id 
      WHERE pelunasan > 0 AND shift_id IS NOT NULL AND pelunasan_shift_id IS NULL;
    `);
        console.log(`Backfilled pelunasan_shift_id from old shift_id`);

        return true;
    } catch (err) {
        console.error(`Failed to connect to ${config.host}/${config.database}: ${err.message}`);
        return false;
    } finally {
        try { await client.end(); } catch (e) { }
    }
}

async function run() {
    for (const config of configs) {
        const success = await migrate(config);
        if (success) {
            console.log('Migration successful on ' + config.host);
            break;
        }
    }
}

run();
