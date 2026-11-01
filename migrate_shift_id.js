const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

const client = new Client({ user: 'postgres', host: 'localhost', database: 'studiopos', password: '123', port: 5432 });

async function run() {
    try {
        await client.connect();

        // Add shift_id to cashier_transaction
        await client.query(`
            ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES cashier_shifts(id) ON DELETE SET NULL;
        `);
        console.log("Successfully added shift_id to cashier_transaction");

        // Add shift_id to orders
        await client.query(`
            ALTER TABLE orders ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES cashier_shifts(id) ON DELETE SET NULL;
        `);
        console.log("Successfully added shift_id to orders");

    } catch (e) {
        console.error("Migration failed:", e);
    } finally {
        client.end();
    }
}
run();
