const { Client } = require('pg');
const client = new Client({ user: 'postgres', host: 'localhost', database: 'studiopos', password: '123', port: 5432 });

async function run() {
    await client.connect();

    // Check columns in orders table
    const res = await client.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'orders' AND column_name IN ('shift_id', 'dp_shift_id', 'pelunasan_shift_id', 'dp_payment_type', 'dp_payment_date', 'pelunasan_payment_date')");
    console.log('Orders table columns:', res.rows.map(r => r.column_name));

    client.end();
}
run().catch(console.error);
