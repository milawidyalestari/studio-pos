/**
 * Script to run database migration
 * Usage: node scripts/run-migration.js <migration-file>
 */

const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

// Database configuration
const config = {
  host: 'localhost',
  port: 5432,
  database: 'studio_pos',
  user: 'postgres',
  password: 'postgres'
};

async function runMigration(migrationFile) {
  const client = new Client(config);
  
  try {
    console.log('Connecting to database...');
    await client.connect();
    console.log('Connected successfully!');
    
    // Read migration file
    const migrationPath = path.join(__dirname, '..', 'database', 'migrations', migrationFile);
    console.log(`Reading migration file: ${migrationPath}`);
    const sql = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute migration
    console.log('Executing migration...');
    await client.query(sql);
    console.log('Migration executed successfully!');
    
  } catch (error) {
    console.error('Error running migration:', error);
    process.exit(1);
  } finally {
    await client.end();
    console.log('Database connection closed.');
  }
}

// Get migration file from command line argument
const migrationFile = process.argv[2];

if (!migrationFile) {
  console.error('Usage: node scripts/run-migration.js <migration-file>');
  console.error('Example: node scripts/run-migration.js add_account_id_to_payment_types.sql');
  process.exit(1);
}

runMigration(migrationFile);
