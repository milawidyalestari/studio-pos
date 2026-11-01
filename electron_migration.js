const { app } = require('electron');
const { Pool } = require('pg');
const SecureStorage = require('./electron/secureStorage');

app.whenReady().then(async () => {
    try {
        console.log('Running electron migration...');

        const storage = new SecureStorage();
        const config = await storage.loadCredentials();

        console.log(`Trying config: ${config.host}/${config.database}`);

        const poolParams = {
            host: config.host,
            port: config.port,
            user: config.user,
            password: config.password,
            database: config.database,
        };

        const pool = new Pool(poolParams);

        try {
            await pool.query('SELECT 1');
            console.log(`Connected to ${config.database}! Running migrations...`);

            await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_type UUID;');
            await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_date TIMESTAMPTZ;');
            await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS pelunasan_payment_date TIMESTAMPTZ;');

            await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_shift_id UUID REFERENCES cashier_shifts(id);');
            await pool.query('ALTER TABLE orders ADD COLUMN IF NOT EXISTS pelunasan_shift_id UUID REFERENCES cashier_shifts(id);');

            await pool.query(`
              UPDATE orders 
              SET pelunasan_shift_id = shift_id 
              WHERE pelunasan > 0 AND shift_id IS NOT NULL AND pelunasan_shift_id IS NULL;
            `);

            console.log(`Migrations completed perfectly for ${config.database}!`);
        } catch (err) {
            console.error(`Failed on ${config.database}: ${err.message}`);
        } finally {
            await pool.end();
        }

    } catch (e) {
        console.error('Fatal error:', e);
    } finally {
        app.quit();
        process.exit(0);
    }
});
