const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

// Single instance lock - must run before any startup work (config loading, DB init, windows).
// A second process would share userData but cannot open Chromium's locked localStorage,
// so its renderer sees no 'database_setup_completed' flag and shows the setup wizard again.
// The lock is held by the OS for this process and is released automatically on exit or crash.
const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
    // Another instance is already running (or still starting up) - it receives
    // 'second-instance' and focuses itself. Exit immediately without initializing anything.
    app.exit(0);
}

// Load environment variables
require('dotenv').config();

// Secure storage for database credentials
const SecureStorage = require('./secureStorage');
const secureStorage = new SecureStorage();

// Database imports
const { Pool } = require('pg');
const fs = require('fs');
const { promisify } = require('util');
const readFile = promisify(fs.readFile);

// Set environment - force production in packaged app
process.env.NODE_ENV = app.isPackaged ? 'production' : (process.env.NODE_ENV || 'development');

// Hide console window on Windows
if (gotSingleInstanceLock && process.platform === 'win32') {
    // Hide the console window using Windows API
    try {
        const { exec } = require('child_process');
        exec('powershell -Command "Add-Type -Name Win32 -Namespace Console -MemberDefinition \'[DllImport(\\"kernel32.dll\\")] public static extern IntPtr GetConsoleWindow(); [DllImport(\\"user32.dll\\")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);\'; $console = [Console.Win32]::GetConsoleWindow(); [Console.Win32]::ShowWindow($console, 0)"', (error) => {
            if (error) {
                // Fallback - console will remain visible
                console.log('Console window hiding not available');
            }
        });
    } catch (e) {
        // Fallback - console will remain visible
        console.log('Console window hiding not available');
    }
}

// Development flags - only enable in development
const isDevelopment = !app.isPackaged && process.env.NODE_ENV === 'development';
const enableDevTools = isDevelopment && process.argv.includes('--dev');
const enableLogging = isDevelopment && process.argv.includes('--enable-logging');
const enableDebug = isDevelopment && process.argv.includes('--inspect');

// Set App User Model ID for Windows (fixes taskbar icon)
if (process.platform === 'win32') {
    app.setAppUserModelId('com.studio-pos.app');
}

// Global reference to prevent garbage collection
let mainWindow;
let splashWindow;
let dbPool = null;
let viteProcess = null;

// Database configuration - persisted in userData/db-config.json
let currentDbConfig = null;

// Path for persistent config file
const getDbConfigPath = () => path.join(app.getPath('userData'), 'db-config.json');

// Save current config to disk so it survives restarts
const saveDbConfigToDisk = () => {
    try {
        if (!currentDbConfig) return;
        fs.writeFileSync(getDbConfigPath(), JSON.stringify(currentDbConfig, null, 2), 'utf8');
        console.log('💾 Database config saved to disk:', getDbConfigPath());
    } catch (err) {
        console.error('❌ Failed to save db config to disk:', err.message);
    }
};

// Load config from disk (used at startup)
const loadDbConfigFromDisk = () => {
    try {
        const configPath = getDbConfigPath();
        if (!fs.existsSync(configPath)) {
            console.log('ℹ️  No saved db-config.json found, using .env / defaults');
            return null;
        }
        const raw = fs.readFileSync(configPath, 'utf8');
        const loaded = JSON.parse(raw);
        console.log('📂 Loaded database config from disk:', loaded.host, ':', loaded.port, '/', loaded.database);
        return loaded;
    } catch (err) {
        console.error('❌ Failed to load db config from disk:', err.message);
        return null;
    }
};

const getDatabaseConfig = () => {
    const userDataPath = app.getPath('userData');
    const dbPath = path.join(userDataPath, 'studio_pos.db');

    // Use currentDbConfig if already set, otherwise use .env values as fallback
    const base = currentDbConfig || {
        host: process.env.DB_HOST || 'localhost',
        port: parseInt(process.env.DB_PORT || '5432'),
        database: process.env.DB_NAME || 'studiopos',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || ''
    };

    return {
        ...base,
        sqlitePath: dbPath
    };
};

// Create cashier_transaction table if not exists
const createCashierTransactionTable = async () => {
    try {
        if (!dbPool || !dbPool.query) {
            console.log('⚠️ Database not available for creating cashier_transaction table');
            return;
        }

        // Check if table exists
        const checkTableQuery = `
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'cashier_transaction'
      );
    `;

        const tableExists = await dbPool.query(checkTableQuery);

        if (tableExists.rows[0].exists) {
            console.log('✅ cashier_transaction table already exists');
            return;
        }

        console.log('📝 Creating cashier_transaction table...');

        // Read migration file
        const migrationPath = path.join(__dirname, '..', 'database', 'migrations', 'create_cashier_transaction_table.sql');
        const migrationSQL = await readFile(migrationPath, 'utf8');

        // Execute migration
        const queries = migrationSQL.split(';').filter(q => q.trim());
        for (const query of queries) {
            if (query.trim()) {
                await dbPool.query(query);
            }
        }

        console.log('✅ cashier_transaction table created successfully');
    } catch (error) {
        console.error('❌ Error creating cashier_transaction table:', error);
    }
};

const executeShiftMigrations = async () => {
    if (!dbPool) return;
    try {
        console.log('📝 Running shift migrations...');

        // 1. Create cashier_shifts table (inline - avoids $$ parsing issues)
        await dbPool.query(`
            CREATE TABLE IF NOT EXISTS cashier_shifts (
                id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
                user_id UUID NOT NULL REFERENCES employees(id),
                start_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
                end_time TIMESTAMP WITH TIME ZONE,
                starting_cash NUMERIC(15, 2) NOT NULL DEFAULT 0,
                actual_ending_cash NUMERIC(15, 2),
                expected_ending_cash NUMERIC(15, 2),
                status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
                notes TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_cashier_shifts_user_id ON cashier_shifts(user_id)`);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_cashier_shifts_status ON cashier_shifts(status)`);

        // 2. Add shift_id to cashier_transaction and orders (inline - safe)
        await dbPool.query(`ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES cashier_shifts(id) ON DELETE SET NULL`);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_cashier_transaction_shift_id ON cashier_transaction(shift_id)`);
        await dbPool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES cashier_shifts(id) ON DELETE SET NULL`);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_orders_shift_id ON orders(shift_id)`);

        // 3. Add account_id to payment_types (safe - IF NOT EXISTS skips if already present)
        await dbPool.query(`ALTER TABLE payment_types ADD COLUMN IF NOT EXISTS account_id UUID`);

        // 4. Add payment tracking columns to orders (dp_payment_type, dp_payment_date, pelunasan_payment_date)
        await dbPool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_type UUID`);
        await dbPool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS dp_payment_date TIMESTAMPTZ`);
        await dbPool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS pelunasan_payment_date TIMESTAMPTZ`);

        // 5. Add is_paid and remaining_payment to order_items
        await dbPool.query(`ALTER TABLE order_items ADD COLUMN IF NOT EXISTS is_paid BOOLEAN DEFAULT FALSE`);
        await dbPool.query(`ALTER TABLE order_items ADD COLUMN IF NOT EXISTS remaining_payment NUMERIC(15, 2)`);

        console.log('✅ Shift migrations executed successfully');
    } catch (error) {
        console.error('❌ Error executing shift migrations:', error);
    }
};

const executeTemplateMigrations = async () => {
    if (!dbPool) return;
    try {
        console.log('📝 Running template migrations...');

        if (dbPool.query) {
            // PostgreSQL
            // Try to enable uuid-ossp extension
            await dbPool.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`).catch(e => console.warn('Could not create uuid-ossp:', e.message));
            
            // Check which UUID function is available
            let uuidFunction = 'gen_random_uuid()'; // Default to modern PG
            try {
                const checkFunc = await dbPool.query("SELECT routine_name FROM information_schema.routines WHERE routine_name = 'uuid_generate_v4'");
                if (checkFunc.rows.length > 0) {
                    uuidFunction = 'uuid_generate_v4()';
                }
            } catch (e) {
                console.warn('Error checking UUID functions, using gen_random_uuid() fallback');
            }

            await dbPool.query(`
                CREATE TABLE IF NOT EXISTS order_templates (
                    id UUID PRIMARY KEY DEFAULT ${uuidFunction},
                    name VARCHAR(255) NOT NULL,
                    form_data TEXT NOT NULL,
                    order_list TEXT NOT NULL,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                )
            `);
        } else {
            // SQLite
            await new Promise((resolve, reject) => {
                dbPool.run(`
                    CREATE TABLE IF NOT EXISTS order_templates (
                        id TEXT PRIMARY KEY,
                        name TEXT NOT NULL,
                        form_data TEXT NOT NULL,
                        order_list TEXT NOT NULL,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `, (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }
        console.log('✅ Template migrations executed successfully');
    } catch (error) {
        console.error('❌ Error executing template migrations:', error);
    }
};

// DP (uang muka) untuk transaksi kasir. Setiap pembayaran dicatat sebagai baris tersendiri:
// - baris 'dp'        : sub_total = nominal DP, sisa_tagihan = sisa yang belum dibayar
// - baris 'pelunasan' : sub_total = nominal pelunasan, ref_transaction_code = kode transaksi DP
// - baris 'lunas'     : transaksi biasa (default, termasuk semua data lama)
// Dengan begitu kas per shift & per metode bayar tetap dihitung dari sub_total seperti sebelumnya.
const executeCashierDpMigration = async () => {
    if (!dbPool || !dbPool.query) return;
    try {
        console.log('📝 Running cashier DP migration...');
        await dbPool.query(`ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS payment_stage VARCHAR(20) NOT NULL DEFAULT 'lunas'`);
        await dbPool.query(`ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS total_tagihan BIGINT`);
        await dbPool.query(`ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS sisa_tagihan BIGINT NOT NULL DEFAULT 0`);
        await dbPool.query(`ALTER TABLE cashier_transaction ADD COLUMN IF NOT EXISTS ref_transaction_code VARCHAR(50)`);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_cashier_transaction_payment_stage ON cashier_transaction(payment_stage)`);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_cashier_transaction_ref_code ON cashier_transaction(ref_transaction_code)`);
        console.log('✅ Cashier DP migration executed successfully');
    } catch (error) {
        console.error('❌ Error executing cashier DP migration:', error);
    }
};

// Divisi Advertising: order dengan item & harga manual, kanban sendiri, dan rincian biaya proyek.
// - orders.divisi            : 'umum' (default, semua order lama) atau 'advertising'
// - orders.adv_stage         : survei / desain / produksi / pemasangan / selesai (khusus advertising)
// - orders.lokasi_pemasangan : lokasi pekerjaan
// - order_items.satuan       : satuan bebas (unit, m2, titik, paket, ...)
// - order_costs              : rincian biaya internal per proyek (untuk margin)
const executeAdvertisingMigration = async () => {
    if (!dbPool || !dbPool.query) return;
    try {
        console.log('📝 Running advertising migration...');
        await dbPool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS divisi VARCHAR(30) NOT NULL DEFAULT 'umum'`);
        await dbPool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS adv_stage VARCHAR(20)`);
        await dbPool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS lokasi_pemasangan TEXT`);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_orders_divisi ON orders(divisi)`);
        await dbPool.query(`ALTER TABLE order_items ADD COLUMN IF NOT EXISTS satuan VARCHAR(30)`);

        let uuidFunction = 'gen_random_uuid()';
        try {
            const checkFunc = await dbPool.query("SELECT routine_name FROM information_schema.routines WHERE routine_name = 'uuid_generate_v4'");
            if (checkFunc.rows.length > 0) {
                uuidFunction = 'uuid_generate_v4()';
            }
        } catch (e) {
            console.warn('Error checking UUID functions, using gen_random_uuid() fallback');
        }

        await dbPool.query(`
            CREATE TABLE IF NOT EXISTS order_costs (
                id UUID PRIMARY KEY DEFAULT ${uuidFunction},
                order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
                kategori VARCHAR(50) NOT NULL,
                keterangan TEXT,
                jumlah NUMERIC(15, 2) NOT NULL DEFAULT 0,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
            )
        `);
        await dbPool.query(`CREATE INDEX IF NOT EXISTS idx_order_costs_order_id ON order_costs(order_id)`);
        console.log('✅ Advertising migration executed successfully');
    } catch (error) {
        console.error('❌ Error executing advertising migration:', error);
    }
};

// Tabel pengaturan aplikasi (key/value) yang dipakai bersama semua komputer, mis. pembulatan harga.
// Struktur sama dengan definisi app_settings di src/lib/001_initial_schema.sql.
const executeAppSettingsMigration = async () => {
    if (!dbPool) return;
    try {
        console.log('📝 Running app_settings migration...');

        if (dbPool.query) {
            // PostgreSQL
            let uuidFunction = 'gen_random_uuid()';
            try {
                const checkFunc = await dbPool.query("SELECT routine_name FROM information_schema.routines WHERE routine_name = 'uuid_generate_v4'");
                if (checkFunc.rows.length > 0) {
                    uuidFunction = 'uuid_generate_v4()';
                }
            } catch (e) {
                console.warn('Error checking UUID functions, using gen_random_uuid() fallback');
            }

            await dbPool.query(`
                CREATE TABLE IF NOT EXISTS app_settings (
                    id UUID PRIMARY KEY DEFAULT ${uuidFunction},
                    key VARCHAR(100) UNIQUE NOT NULL,
                    value TEXT,
                    type VARCHAR(50) DEFAULT 'string',
                    description TEXT,
                    is_public BOOLEAN DEFAULT false,
                    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
                )
            `);
        } else {
            // SQLite
            await new Promise((resolve, reject) => {
                dbPool.run(`
                    CREATE TABLE IF NOT EXISTS app_settings (
                        id TEXT PRIMARY KEY,
                        key TEXT UNIQUE NOT NULL,
                        value TEXT,
                        type TEXT DEFAULT 'string',
                        description TEXT,
                        is_public INTEGER DEFAULT 0,
                        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
                    )
                `, (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }
        console.log('✅ app_settings migration executed successfully');
    } catch (error) {
        console.error('❌ Error executing app_settings migration:', error);
    }
};

const executeRenameStatusMigration = async () => {
    if (!dbPool) return;
    try {
        console.log('📝 Running status rename migration...');
        if (dbPool.query) {
            // PostgreSQL
            await dbPool.query("UPDATE order_statuses SET name = 'Menunggu Pembayaran' WHERE name = 'Export'");
        } else {
            // SQLite
            await new Promise((resolve, reject) => {
                dbPool.run("UPDATE order_statuses SET name = 'Menunggu Pembayaran' WHERE name = 'Export'", (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }
        console.log('✅ Status renamed successfully');
    } catch (error) {
        console.warn('⚠️ Status rename could not be completed (might not exist yet):', error.message);
    }
};

// Initialize database connection
const initializeDatabase = async () => {
    try {
        // Load persisted config from disk if we don't have one in memory yet
        if (!currentDbConfig) {
            const saved = loadDbConfigFromDisk();
            if (saved) {
                currentDbConfig = saved;
            }
        }
        const config = getDatabaseConfig();

        // Try PostgreSQL first
        try {
            dbPool = new Pool({
                host: config.host,
                port: config.port,
                database: config.database,
                user: config.user,
                password: config.password,
                max: 30,
                idleTimeoutMillis: 30000,
                connectionTimeoutMillis: 15000,
            });

            // Test connection with timeout
            const client = await dbPool.connect();
            await Promise.race([
                client.query('SELECT NOW()'),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Connection timeout after 5 seconds')), 5000)
                )
            ]);
            client.release();

            console.log('✅ Connected to PostgreSQL database');

            // Create cashier_transaction table if not exists
            await createCashierTransactionTable();
            await executeShiftMigrations();
            await executeTemplateMigrations();
            await executeAppSettingsMigration();
            await executeCashierDpMigration();
            await executeAdvertisingMigration();

            return { type: 'postgresql', connected: true };
        } catch (pgError) {
            console.log('⚠️ PostgreSQL connection failed:', pgError.message);

            // If this is a configuration update, don't fallback to SQLite
            if (pgError.code === 'ECONNREFUSED') {
                throw new Error(`Cannot connect to PostgreSQL server at ${config.host}:${config.port}. Please check if PostgreSQL is running and the connection details are correct.`);
            } else if (pgError.code === 'ENOTFOUND') {
                throw new Error(`PostgreSQL server not found at ${config.host}. Please check the host address.`);
            } else if (pgError.code === '28P01') {
                throw new Error(`Authentication failed for user '${config.user}'. Please check the username and password.`);
            } else if (pgError.code === '3D000') {
                throw new Error(`Database '${config.database}' does not exist. Please create the database first.`);
            } else {
                throw new Error(`PostgreSQL connection failed: ${pgError.message}`);
            }
        }
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        return { type: 'none', connected: false, error: error.message };
    }
};

// Create database tables
const createTables = async () => {
    try {
        let schemaPath;

        if (dbPool.query) {
            // PostgreSQL
            schemaPath = path.join(__dirname, '..', 'database', 'supabase-setup.sql');
        } else {
            // SQLite
            schemaPath = path.join(__dirname, '..', 'database', 'sqlite-schema.sql');
        }

        const schema = await readFile(schemaPath, 'utf8');

        if (dbPool.query) {
            // PostgreSQL
            const queries = schema.split(';').filter(q => q.trim());
            for (const query of queries) {
                if (query.trim()) {
                    await dbPool.query(query);
                }
            }
        } else {
            // SQLite
            const queries = schema.split(';').filter(q => q.trim());
            for (const query of queries) {
                if (query.trim()) {
                    await new Promise((resolve, reject) => {
                        dbPool.run(query, (err) => {
                            if (err) reject(err);
                            else resolve();
                        });
                    });
                }
            }
        }

        // Create default admin user
        await createDefaultUser();

        console.log('✅ Database tables and default data created successfully');
        
        // Execute status rename migration
        await executeRenameStatusMigration();
    } catch (error) {
        console.error('❌ Error creating tables:', error);
    }
};

// Create default admin user
const createDefaultUser = async () => {
    try {
        const adminUser = {
            id: 'admin',
            username: 'admin',
            password: 'admin123', // In production, this should be hashed
            email: 'admin@studio-pos.com',
            role: 'Administrator', // Fix role name
            full_name: 'Administrator',
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };

        if (dbPool.query) {
            // PostgreSQL
            await dbPool.query(`
        INSERT INTO users (id, username, password, email, role, full_name, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        ON CONFLICT (id) DO NOTHING
      `, [
                adminUser.id, adminUser.username, adminUser.password, adminUser.email,
                adminUser.role, adminUser.full_name, adminUser.is_active,
                adminUser.created_at, adminUser.updated_at
            ]);
        } else {
            // SQLite
            await new Promise((resolve, reject) => {
                dbPool.run(`
          INSERT OR IGNORE INTO users (id, username, password, email, role, full_name, is_active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `, [
                    adminUser.id, adminUser.username, adminUser.password, adminUser.email,
                    adminUser.role, adminUser.full_name, adminUser.is_active,
                    adminUser.created_at, adminUser.updated_at
                ], (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }

        console.log('✅ Default admin user created (admin/admin123)');
    } catch (error) {
        console.error('❌ Error creating default user:', error);
    }
};

// IPC Handlers for database operations
const setupIpcHandlers = () => {
    // Database configuration handler
    ipcMain.handle('database:updateConfig', async (event, config) => {
        try {
            console.log('🔧 Updating database configuration:', config);

            // Update current configuration
            if (config.connection) {
                currentDbConfig = {
                    host: config.connection.host || 'localhost',
                    port: config.connection.port || 5432,
                    database: config.connection.database || 'studiopos',
                    user: config.connection.username || 'postgres',
                    password: config.connection.password || ''
                };
                // Persist to disk so the config survives restarts
                saveDbConfigToDisk();
            }

            // Close existing connection
            if (dbPool) {
                try {
                    if (dbPool.end) {
                        await dbPool.end();
                    }
                } catch (closeError) {
                    console.warn('Warning: Error closing existing connection:', closeError.message);
                }
                dbPool = null;
            }

            // Reinitialize with new config
            const result = await initializeDatabase();
            if (!result.connected) {
                throw new Error(result.error || 'Database initialization failed');
            }

            console.log('✅ Database configuration updated successfully:', currentDbConfig);
            return { success: true, config: currentDbConfig, type: result.type };
        } catch (error) {
            console.error('❌ Database config update error:', error);
            return { success: false, error: error.message };
        }
    });

    // Get current database config (for Settings page pre-fill)
    ipcMain.handle('database:getConfig', async () => {
        try {
            // Return in-memory config, or load from disk
            const saved = currentDbConfig || loadDbConfigFromDisk();
            if (!saved) {
                // Return defaults for first-time setup
                return {
                    success: true,
                    config: {
                        host: process.env.DB_HOST || 'localhost',
                        port: parseInt(process.env.DB_PORT || '5432'),
                        database: process.env.DB_NAME || 'studiopos',
                        user: process.env.DB_USER || 'postgres',
                        password: process.env.DB_PASSWORD || ''
                    }
                };
            }
            return { success: true, config: saved };
        } catch (error) {
            return { success: false, error: error.message };
        }
    });

    // Get database info

    ipcMain.handle('database:getInfo', async () => {
        try {
            if (!dbPool) {
                return { type: 'none', connected: false };
            }

            if (dbPool.query) {
                // PostgreSQL
                const result = await dbPool.query('SELECT NOW() as current_time');
                return {
                    type: 'postgresql',
                    connected: true,
                    currentTime: result.rows[0].current_time
                };
            } else {
                // SQLite
                return { type: 'sqlite', connected: true };
            }
        } catch (error) {
            return { type: 'none', connected: false, error: error.message };
        }
    });

    // Query data
    ipcMain.handle('database:query', async (event, { table, options = {} }) => {
        try {
            if (!dbPool) throw new Error('Database not initialized');

            let query = `SELECT * FROM ${table}`;
            const params = [];

            // Add WHERE clause
            if (options.where) {
                const whereConditions = Object.entries(options.where)
                    .map(([key, value], index) => {
                        params.push(value);
                        return `${key} = $${index + 1}`;
                    })
                    .join(' AND ');
                query += ` WHERE ${whereConditions}`;
            }

            // Add ORDER BY
            if (options.orderBy && options.orderBy.column) {
                const direction = options.orderBy.direction ? options.orderBy.direction.toUpperCase() : 'ASC';
                query += ` ORDER BY ${options.orderBy.column} ${direction}`;
            }

            // Add LIMIT
            if (options.limit) {
                query += ` LIMIT ${options.limit}`;
            }

            if (dbPool.query) {
                // PostgreSQL
                const result = await dbPool.query(query, params);

                // Parse JSON fields for cashier_transaction table
                if (table === 'cashier_transaction' && result.rows) {
                    result.rows = result.rows.map(row => {
                        if (row.products && typeof row.products === 'string') {
                            try {
                                row.products = JSON.parse(row.products);
                            } catch (e) {
                                console.error('Error parsing products JSON:', e);
                            }
                        }
                        return row;
                    });
                }

                return result.rows;
            } else {
                // SQLite
                return new Promise((resolve, reject) => {
                    dbPool.all(query, params, (err, rows) => {
                        if (err) reject(err);
                        else resolve(rows);
                    });
                });
            }
        } catch (error) {
            console.error('Query error:', error);
            throw error;
        }
    });

    // Optimized orders fetch - single JOIN query instead of N+1
    ipcMain.handle('orders:getAll', async () => {
        try {
            if (!dbPool) throw new Error('Database not initialized');

            if (dbPool.query) {
                const ordersResult = await dbPool.query(`
          SELECT
            o.*,
            json_agg(DISTINCT jsonb_build_object(
              'id', oi.id,
              'order_id', oi.order_id,
              'item_name', oi.item_name,
              'bahan', oi.bahan,
              'panjang', oi.panjang,
              'lebar', oi.lebar,
              'quantity', oi.quantity,
              'finishing', oi.finishing,
              'unit_price', oi.unit_price,
              'sub_total', oi.sub_total,
              'description', oi.description,
              'satuan', to_jsonb(oi)->>'satuan',
              'is_paid', COALESCE(oi.is_paid, false),
              'remaining_payment', oi.remaining_payment
            )) FILTER (WHERE oi.id IS NOT NULL) AS order_items,
            json_build_object('id', os.id, 'name', os.name) AS order_statuses,
            json_build_object('id', adm.id, 'nama', adm.nama) AS admin,
            json_build_object('id', des.id, 'nama', des.nama) AS desainer
          FROM orders o
          LEFT JOIN order_items oi ON oi.order_id = o.id
          LEFT JOIN order_statuses os ON os.id = o.status_id
          LEFT JOIN employees adm ON adm.id = o.admin_id
          LEFT JOIN employees des ON des.id = o.desainer_id
          GROUP BY o.id, os.id, os.name, adm.id, adm.nama, des.id, des.nama
          ORDER BY o.created_at DESC
        `);

                return ordersResult.rows.map(row => ({
                    ...row,
                    order_items: row.order_items || [],
                    order_statuses: row.order_statuses?.id ? row.order_statuses : null,
                    admin: row.admin?.id ? row.admin : null,
                    desainer: row.desainer?.id ? row.desainer : null,
                    // payment_type is a plain text column on orders, no JOIN needed
                    payment_types: row.payment_type ? { payment_method: row.payment_type } : null,
                }));
            } else {
                // SQLite fallback
                const orders = await new Promise((resolve, reject) => {
                    dbPool.all('SELECT * FROM orders ORDER BY created_at DESC', [], (err, rows) => {
                        if (err) reject(err);
                        else resolve(rows || []);
                    });
                });
                return orders;
            }
        } catch (error) {
            console.error('orders:getAll error:', error);
            throw error;
        }
    });

    // Create record
    // Helper function to clean data values
    const cleanDataValue = (value) => {
        // Convert string "null" to actual null
        if (value === 'null' || value === 'NULL') {
            return null;
        }
        return value;
    };

    // Helper function to filter null UUIDs
    const filterNullUUIDs = (data) => {
        const cleaned = {};
        for (const [key, value] of Object.entries(data)) {
            const cleanedValue = cleanDataValue(value);
            // Skip null values for UUID columns (id and foreign keys)
            if (cleanedValue === null && (key === 'id' || key.endsWith('_id'))) {
                continue;
            }
            cleaned[key] = cleanedValue;
        }
        return cleaned;
    };

    ipcMain.handle('database:create', async (event, { table, data }) => {
        try {
            if (!dbPool) throw new Error('Database not initialized');

            // Clean the data to remove null UUIDs
            const cleanedData = filterNullUUIDs(data);

            // Convert JSON/JSONB fields to string for PostgreSQL
            // For cashier_transaction table, products field needs to be JSON string
            if (table === 'cashier_transaction' && cleanedData.products) {
                if (typeof cleanedData.products === 'object') {
                    cleanedData.products = JSON.stringify(cleanedData.products);
                }
            }

            const columns = Object.keys(cleanedData);
            const values = Object.values(cleanedData);

            if (columns.length === 0) {
                throw new Error('No valid data to insert after cleaning');
            }

            const placeholders = values.map((_, index) => `$${index + 1}`);

            // Quote column names to avoid SQL syntax errors with reserved words
            const quotedColumns = columns.map(col => `"${col}"`).join(', ');

            const query = `
        INSERT INTO ${table} (${quotedColumns}) 
        VALUES (${placeholders.join(', ')}) 
        RETURNING *
      `;

            if (dbPool.query) {
                // PostgreSQL
                const result = await dbPool.query(query, values);
                return result.rows[0];
            } else {
                // SQLite
                return new Promise((resolve, reject) => {
                    dbPool.run(query, values, function (err) {
                        if (err) reject(err);
                        else {
                            // Get the inserted record
                            dbPool.get(`SELECT * FROM ${table} WHERE id = ?`, [this.lastID], (err, row) => {
                                if (err) reject(err);
                                else resolve(row);
                            });
                        }
                    });
                });
            }
        } catch (error) {
            console.error('Create error:', error);
            throw error;
        }
    });

    // Update record
    ipcMain.handle('database:update', async (event, { table, id, data }) => {
        try {
            if (!dbPool) throw new Error('Database not initialized');

            // Quote column names to avoid SQL syntax errors
            const updates = Object.entries(data)
                .map(([key, value], index) => `"${key}" = $${index + 1}`)
                .join(', ');
            const values = Object.values(data);

            const query = `
        UPDATE ${table} 
        SET ${updates} 
        WHERE id = $${values.length + 1}
        RETURNING *
      `;

            if (dbPool.query) {
                // PostgreSQL
                const result = await dbPool.query(query, [...values, id]);
                return result.rows[0];
            } else {
                // SQLite
                return new Promise((resolve, reject) => {
                    dbPool.run(query, [...values, id], function (err) {
                        if (err) reject(err);
                        else {
                            // Get the updated record
                            dbPool.get(`SELECT * FROM ${table} WHERE id = ?`, [id], (err, row) => {
                                if (err) reject(err);
                                else resolve(row);
                            });
                        }
                    });
                });
            }
        } catch (error) {
            console.error('Update error:', error);
            throw error;
        }
    });

    // Delete record
    ipcMain.handle('database:delete', async (event, { table, id }) => {
        try {
            if (!dbPool) throw new Error('Database not initialized');

            const query = `DELETE FROM ${table} WHERE id = $1`;

            if (dbPool.query) {
                // PostgreSQL
                await dbPool.query(query, [id]);
            } else {
                // SQLite
                await new Promise((resolve, reject) => {
                    dbPool.run(query, [id], (err) => {
                        if (err) reject(err);
                        else resolve();
                    });
                });
            }
        } catch (error) {
            console.error('Delete error:', error);
            throw error;
        }
    });

    // Delete record with WHERE clause (for composite keys)
    ipcMain.handle('database:deleteWhere', async (event, { table, where }) => {
        try {
            if (!dbPool) throw new Error('Database not initialized');

            const params = [];
            const whereConditions = Object.entries(where)
                .map(([key, value], index) => {
                    params.push(value);
                    return `${key} = $${index + 1}`;
                })
                .join(' AND ');

            const query = `DELETE FROM ${table} WHERE ${whereConditions}`;

            if (dbPool.query) {
                // PostgreSQL
                const result = await dbPool.query(query, params);
                return { deletedCount: result.rowCount };
            } else {
                // SQLite
                return new Promise((resolve, reject) => {
                    dbPool.run(query, params, function (err) {
                        if (err) reject(err);
                        else resolve({ deletedCount: this.changes });
                    });
                });
            }
        } catch (error) {
            console.error('Delete where error:', error);
            throw error;
        }
    });

    // Transaction
    ipcMain.handle('database:transaction', async (event, { operations }) => {
        try {
            if (!dbPool) throw new Error('Database not initialized');

            if (dbPool.query) {
                // PostgreSQL transaction
                const client = await dbPool.connect();
                try {
                    await client.query('BEGIN');
                    const results = [];

                    for (const operation of operations) {
                        if (operation.type === 'create') {
                            const columns = Object.keys(operation.data);
                            const values = Object.values(operation.data);
                            const placeholders = values.map((_, index) => `$${index + 1}`);

                            const query = `
                INSERT INTO ${operation.table} (${columns.join(', ')}) 
                VALUES (${placeholders.join(', ')}) 
                RETURNING *
              `;

                            const result = await client.query(query, values);
                            results.push(result.rows[0]);
                        } else if (operation.type === 'update') {
                            const updates = Object.entries(operation.data)
                                .map(([key, value], index) => `${key} = $${index + 1}`)
                                .join(', ');
                            const values = Object.values(operation.data);

                            const query = `
                UPDATE ${operation.table} 
                SET ${updates} 
                WHERE id = $${values.length + 1}
                RETURNING *
              `;

                            const result = await client.query(query, [...values, operation.id]);
                            results.push(result.rows[0]);
                        } else if (operation.type === 'delete') {
                            const query = `DELETE FROM ${operation.table} WHERE id = $1`;
                            await client.query(query, [operation.id]);
                            results.push({ deleted: true });
                        }
                    }

                    await client.query('COMMIT');
                    return results;
                } catch (error) {
                    await client.query('ROLLBACK');
                    throw error;
                } finally {
                    client.release();
                }
            } else {
                // SQLite transaction
                return new Promise((resolve, reject) => {
                    dbPool.serialize(() => {
                        dbPool.run('BEGIN TRANSACTION');

                        const results = [];
                        let operationIndex = 0;

                        const processNextOperation = () => {
                            if (operationIndex >= operations.length) {
                                dbPool.run('COMMIT', (err) => {
                                    if (err) reject(err);
                                    else resolve(results);
                                });
                                return;
                            }

                            const operation = operations[operationIndex];

                            if (operation.type === 'create') {
                                const columns = Object.keys(operation.data);
                                const values = Object.values(operation.data);
                                const placeholders = values.map(() => '?').join(', ');

                                const query = `
                  INSERT INTO ${operation.table} (${columns.join(', ')}) 
                  VALUES (${placeholders})
                `;

                                dbPool.run(query, values, function (err) {
                                    if (err) {
                                        dbPool.run('ROLLBACK');
                                        reject(err);
                                        return;
                                    }

                                    // Get the inserted record
                                    dbPool.get(`SELECT * FROM ${operation.table} WHERE id = ?`, [this.lastID], (err, row) => {
                                        if (err) {
                                            dbPool.run('ROLLBACK');
                                            reject(err);
                                            return;
                                        }
                                        results.push(row);
                                        operationIndex++;
                                        processNextOperation();
                                    });
                                });
                            } else if (operation.type === 'update') {
                                const updates = Object.entries(operation.data)
                                    .map(([key]) => `${key} = ?`)
                                    .join(', ');
                                const values = Object.values(operation.data);

                                const query = `
                  UPDATE ${operation.table} 
                  SET ${updates} 
                  WHERE id = ?
                `;

                                dbPool.run(query, [...values, operation.id], function (err) {
                                    if (err) {
                                        dbPool.run('ROLLBACK');
                                        reject(err);
                                        return;
                                    }

                                    // Get the updated record
                                    dbPool.get(`SELECT * FROM ${operation.table} WHERE id = ?`, [operation.id], (err, row) => {
                                        if (err) {
                                            dbPool.run('ROLLBACK');
                                            reject(err);
                                            return;
                                        }
                                        results.push(row);
                                        operationIndex++;
                                        processNextOperation();
                                    });
                                });
                            } else if (operation.type === 'delete') {
                                const query = `DELETE FROM ${operation.table} WHERE id = ?`;
                                dbPool.run(query, [operation.id], (err) => {
                                    if (err) {
                                        dbPool.run('ROLLBACK');
                                        reject(err);
                                        return;
                                    }
                                    results.push({ deleted: true });
                                    operationIndex++;
                                    processNextOperation();
                                });
                            }
                        };

                        processNextOperation();
                    });
                });
            }
        } catch (error) {
            console.error('Transaction error:', error);
            throw error;
        }
    });

    // User authentication handlers
    console.log('🔐 Registering auth:login handler...');

    // Define dummy users for fallback
    const DUMMY_USERS = [
        {
            id: 'admin',
            username: 'admin',
            password: 'admin123',
            email: 'admin@studio-pos.com',
            role: 'Administrator',
            full_name: 'Administrator',
            is_active: true
        },
        {
            id: 'manager',
            username: 'manager',
            password: 'manager123',
            email: 'manager@studio-pos.com',
            role: 'Manager',
            full_name: 'Manager User',
            is_active: true
        },
        {
            id: 'cashier',
            username: 'cashier',
            password: 'cashier123',
            email: 'cashier@studio-pos.com',
            role: 'Cashier',
            full_name: 'Cashier User',
            is_active: true
        }
    ];

    ipcMain.handle('auth:login', async (event, { username, password }) => {
        try {
            console.log('🔐 Login attempt received:', { username, password: '***' });

            // Check if database is configured (credentials exist in secure storage)
            const hasCredentials = await secureStorage.hasCredentials();
            console.log('🔐 Database configured:', hasCredentials);

            // If database is not configured (after logout), only allow admin login
            if (!hasCredentials && username !== 'admin') {
                console.log('❌ Database not configured - only admin login allowed');
                return null;
            }

            console.log('🔐 Database pool status:', dbPool ? 'Available' : 'Not available');

            let user = null;

            // Only try to reinitialize database if we have valid credentials
            // After logout, credentials are deleted so we skip database queries entirely
            if (hasCredentials && (!dbPool && currentDbConfig && currentDbConfig.password)) {
                try {
                    console.log('🔄 Reinitializing database connection after logout...');
                    const dbStatus = await initializeDatabase();
                    if (dbStatus.connected) {
                        console.log('✅ Database reinitialized successfully');
                    } else {
                        console.log('⚠️ Database reinitialization failed, will use fallback');
                    }
                } catch (reinitError) {
                    console.warn('⚠️ Failed to reinitialize database:', reinitError.message);
                    // Ensure dbPool is null if reinitialization fails
                    dbPool = null;
                }
            }

            // Try database first if available and configured
            if (hasCredentials && dbPool) {
                try {
                    let query, params;
                    if (dbPool.query) {
                        // PostgreSQL - try EMPLOYEES table first (primary authentication source)
                        console.log('🔍 Querying employees table for username:', username);
                        query = 'SELECT * FROM employees WHERE username = $1 LIMIT 1';
                        params = [username];

                        try {
                            let result = await dbPool.query(query, params);
                            user = result.rows[0] || null;
                            console.log('📊 Employees query result:', user ? 'Found' : 'Not found');
                        } catch (employeesError) {
                            console.warn('⚠️ Employees table query error:', employeesError.message);
                        }

                        // If not found in employees, try users table as fallback
                        if (!user) {
                            console.log('🔍 User not in employees, trying users table...');
                            try {
                                query = 'SELECT * FROM users WHERE username = $1 LIMIT 1';
                                let result = await dbPool.query(query, params);
                                user = result.rows[0] || null;
                                console.log('📊 Users query result:', user ? 'Found' : 'Not found');
                            } catch (usersError) {
                                console.warn('⚠️ Users table query error (this is OK if table does not exist):', usersError.message);
                            }
                        }
                    } else {
                        // SQLite
                        query = 'SELECT * FROM employees WHERE username = ? LIMIT 1';
                        params = [username];

                        user = await new Promise((resolve, reject) => {
                            dbPool.get(query, params, (err, row) => {
                                if (err) {
                                    console.warn('⚠️ SQLite employees query error:', err.message);
                                    resolve(null);
                                } else {
                                    resolve(row || null);
                                }
                            });
                        });

                        // If not found in employees, try users table
                        if (!user) {
                            query = 'SELECT * FROM users WHERE username = ? LIMIT 1';
                            user = await new Promise((resolve, reject) => {
                                dbPool.get(query, params, (err, row) => {
                                    if (err) {
                                        console.warn('⚠️ SQLite users query error:', err.message);
                                        resolve(null);
                                    } else {
                                        resolve(row || null);
                                    }
                                });
                            });
                        }
                    }

                    // Verify password if user found
                    if (user && user.password) {
                        const bcrypt = require('bcryptjs');
                        let passwordMatch = false;

                        // Check if password is hashed
                        if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
                            console.log('🔐 Verifying bcrypt hashed password...');
                            passwordMatch = await bcrypt.compare(password, user.password);
                            console.log('🔐 Bcrypt verification:', passwordMatch ? 'Match' : 'No match');
                        } else {
                            // Plain text comparison
                            passwordMatch = password === user.password;
                            console.log('🔐 Plain text verification:', passwordMatch ? 'Match' : 'No match');
                        }

                        if (!passwordMatch) {
                            console.log('🔐 Password mismatch for user:', username);
                            user = null;
                        }
                    } else if (!user) {
                        console.log('🔐 User not found in any database table:', username);
                    }

                    // Fix role name if found
                    if (user && user.role === 'admin') {
                        user.role = 'Administrator';
                    }

                    if (user) {
                        console.log('✅ Login successful from database:', { username: user.username, role: user.role });
                        return user;
                    }
                } catch (dbError) {
                    console.warn('⚠️ Database query error:', dbError.message);
                    console.log('🔄 Falling back to dummy users...');
                }
            }

            // Fallback to dummy users if database unavailable or user not found
            if (!user) {
                const dummyUser = DUMMY_USERS.find(u => u.username === username && u.password === password);
                if (dummyUser) {
                    console.log('✅ Login successful with dummy user:', { username: dummyUser.username, role: dummyUser.role });
                    return {
                        ...dummyUser,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                    };
                }
            }

            console.log('❌ Login failed: Invalid credentials');
            console.log(`📝 Attempted username: ${username}`);
            console.log('📝 Available dummy users:', DUMMY_USERS.map(u => u.username).join(', '));
            return null;

        } catch (error) {
            console.error('❌ Login error:', error);

            // Last resort: check dummy users
            const dummyUser = DUMMY_USERS.find(u => u.username === username && u.password === password);
            if (dummyUser) {
                console.log('✅ Login successful with fallback dummy user:', { username: dummyUser.username, role: dummyUser.role });
                return {
                    ...dummyUser,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
            }

            console.log('❌ All authentication methods failed');
            return null;
        }
    });

    // Shift Management Handlers
    async function attachShiftBreakdown(shift, windowEnd) {
        // Get all payment types from DB first to ensure we know all possible methods
        const ptRes = await dbPool.query('SELECT id, payment_method FROM payment_types');
        const paymentTypes = ptRes.rows;

        // Group cashier transactions by payment method
        const cashierTxRes = await dbPool.query(`
          SELECT payment_method, SUM(sub_total) as amount
          FROM cashier_transaction
          WHERE shift_id = $1
          GROUP BY payment_method
        `, [shift.id]);

        // Group orders by payment method for DP
        const orderDpTxRes = await dbPool.query(`
          SELECT
            COALESCE(pt.payment_method, 'Tunai') as payment_method,
            SUM(COALESCE(down_payment, 0)) as amount
          FROM orders o
          LEFT JOIN payment_types pt ON CAST(pt.id AS VARCHAR) = CAST(o.dp_payment_type AS VARCHAR)
          WHERE o.dp_shift_id = $1
          GROUP BY COALESCE(pt.payment_method, 'Tunai')
        `, [shift.id]);

        // Group orders by payment method for Pelunasan
        const orderPelunasanTxRes = await dbPool.query(`
          SELECT
            COALESCE(pt.payment_method, 'Tunai') as payment_method,
            SUM(COALESCE(pelunasan, 0)) as amount
          FROM orders o
          LEFT JOIN payment_types pt ON CAST(pt.id AS VARCHAR) = CAST(o.payment_type AS VARCHAR)
          WHERE o.pelunasan_shift_id = $1
          GROUP BY COALESCE(pt.payment_method, 'Tunai')
        `, [shift.id]);

        // Combine the results into a dynamic breakdown map
        const breakdown = {};

        // Initialize breakdown with all known payment types (so they show up even if 0)
        paymentTypes.forEach(pt => {
            if (pt.payment_method) {
                breakdown[pt.payment_method] = 0;
            }
        });

        // Add cashier transactions
        cashierTxRes.rows.forEach(row => {
            const method = row.payment_method || 'Unknown';
            breakdown[method] = (breakdown[method] || 0) + (parseFloat(row.amount) || 0);
        });

        // Add order DP transactions
        orderDpTxRes.rows.forEach(row => {
            const method = row.payment_method || 'Unknown';
            breakdown[method] = (breakdown[method] || 0) + (parseFloat(row.amount) || 0);
        });

        // Add order Pelunasan transactions
        orderPelunasanTxRes.rows.forEach(row => {
            const method = row.payment_method || 'Unknown';
            breakdown[method] = (breakdown[method] || 0) + (parseFloat(row.amount) || 0);
        });

        shift.payment_breakdown = breakdown;

        // Query expenses that occurred during this shift's time window
        const shiftStart = shift.start_time;
        const expenseRes = await dbPool.query(`
          SELECT
            COALESCE(payment_method, 'Tunai') as payment_method,
            SUM(amount) as amount
          FROM expenses
          WHERE created_at >= $1 AND created_at <= $2
          GROUP BY COALESCE(payment_method, 'Tunai')
        `, [shiftStart, windowEnd]);

        const expenseBreakdown = {};
        expenseRes.rows.forEach(row => {
            const method = row.payment_method || 'Tunai';
            expenseBreakdown[method] = (expenseBreakdown[method] || 0) + (parseFloat(row.amount) || 0);
        });

        shift.expense_breakdown = expenseBreakdown;

        // Calculate expected ending cash by extracting only the "Tunai" / "Cash" amounts
        let totalCashSales = 0;
        Object.entries(breakdown).forEach(([method, amount]) => {
            if (method.toLowerCase().includes('tunai') || method.toLowerCase().includes('cash')) {
                totalCashSales += amount;
            }
        });

        // Subtract cash expenses from expected ending cash
        let totalCashExpenses = 0;
        Object.entries(expenseBreakdown).forEach(([method, amount]) => {
            if (method.toLowerCase().includes('tunai') || method.toLowerCase().includes('cash')) {
                totalCashExpenses += amount;
            }
        });

        shift.current_cash_sales = totalCashSales;
        return parseFloat(shift.starting_cash) + totalCashSales - totalCashExpenses;
    }

    ipcMain.handle('shift:getActive', async (event, { user_id }) => {
        try {
            if (!dbPool) return { error: 'Database not connected' };
            const res = await dbPool.query(`
        SELECT * FROM cashier_shifts
        WHERE user_id = $1 AND status = 'open'
        ORDER BY start_time DESC LIMIT 1
      `, [user_id]);

            if (res.rows.length > 0) {
                const shift = res.rows[0];
                const computedExpected = await attachShiftBreakdown(shift, new Date().toISOString());
                shift.expected_ending_cash = computedExpected;
                return { data: shift };
            }
            return { data: null };
        } catch (error) {
            console.error('Error in shift:getActive:', error);
            return { error: error.message };
        }
    });

    ipcMain.handle('shift:getDetail', async (event, { shift_id }) => {
        try {
            if (!dbPool) return { error: 'Database not connected' };
            let res;
            try {
                res = await dbPool.query(`
                    SELECT s.*, u.username, u.username as full_name
                    FROM cashier_shifts s
                    LEFT JOIN employees u ON s.user_id = u.id
                    WHERE s.id = $1
                    LIMIT 1
                `, [shift_id]);
            } catch (employeesError) {
                console.warn('Failed to query shift detail joining with employees, falling back to users table:', employeesError.message);
                res = await dbPool.query(`
                    SELECT s.*, u.username, u.username as full_name
                    FROM cashier_shifts s
                    LEFT JOIN users u ON s.user_id = u.id
                    WHERE s.id = $1
                    LIMIT 1
                `, [shift_id]);
            }

            if (res.rows.length === 0) {
                return { error: 'Shift tidak ditemukan.' };
            }

            const shift = res.rows[0];
            shift.user_name = shift.full_name || shift.username || '-';
            const windowEnd = shift.end_time ? new Date(shift.end_time).toISOString() : new Date().toISOString();
            const computedExpected = await attachShiftBreakdown(shift, windowEnd);

            shift.starting_cash = parseFloat(shift.starting_cash) || 0;
            shift.actual_ending_cash = shift.actual_ending_cash !== null && shift.actual_ending_cash !== undefined
                ? parseFloat(shift.actual_ending_cash)
                : null;

            // Keep stored expected_ending_cash for closed shifts so it matches the value saved at close time
            if (shift.status === 'closed' && shift.expected_ending_cash !== null && shift.expected_ending_cash !== undefined) {
                shift.expected_ending_cash = parseFloat(shift.expected_ending_cash);
            } else {
                shift.expected_ending_cash = computedExpected;
            }
            shift.computed_expected_ending_cash = computedExpected;

            // Fetch all cashier transactions belonging strictly to this shift (no row cap)
            const txRes = await dbPool.query(`
                SELECT * FROM cashier_transaction
                WHERE shift_id = $1
                ORDER BY created_at ASC
            `, [shift.id]);

            const transactions = txRes.rows.map(tx => {
                if (tx && typeof tx.products === 'string') {
                    try {
                        tx.products = JSON.parse(tx.products);
                    } catch (e) {
                        tx.products = [];
                    }
                }
                return tx;
            });

            return { data: { shift, transactions } };
        } catch (error) {
            console.error('Error in shift:getDetail:', error);
            return { error: error.message };
        }
    });

    console.log('🔄 Registering shift:open handler...');
    ipcMain.handle('shift:open', async (event, { user_id, starting_cash }) => {
        try {
            if (!dbPool) return { error: 'Database not connected' };

            // Check if already has open shift
            const checkRes = await dbPool.query(`
        SELECT id FROM cashier_shifts WHERE user_id = $1 AND status = 'open'
      `, [user_id]);

            if (checkRes.rows.length > 0) {
                return { error: 'Kasir sudah memiliki shift aktif.' };
            }

            const res = await dbPool.query(`
        INSERT INTO cashier_shifts (user_id, starting_cash, status)
        VALUES ($1, $2, 'open')
        RETURNING *
      `, [user_id, starting_cash]);

            return { data: res.rows[0] };
        } catch (error) {
            console.error('Error in shift:open:', error);
            return { error: error.message };
        }
    });

    ipcMain.handle('shift:close', async (event, { shift_id, actual_ending_cash, expected_ending_cash, notes }) => {
        try {
            if (!dbPool) return { error: 'Database not connected' };
            const res = await dbPool.query(`
        UPDATE cashier_shifts 
        SET status = 'closed', end_time = NOW(), actual_ending_cash = $1, expected_ending_cash = $2, notes = $3
        WHERE id = $4 AND status = 'open'
        RETURNING *
      `, [actual_ending_cash, expected_ending_cash, notes, shift_id]);

            if (res.rows.length === 0) {
                return { error: 'Shift tidak ditemukan atau sudah ditutup.' };
            }

            return { data: res.rows[0] };
        } catch (error) {
            console.error('Error in shift:close:', error);
            return { error: error.message };
        }
    });

    ipcMain.handle('shift:getHistory', async () => {
        try {
            if (!dbPool) return { error: 'Database not connected' };
            let res;
            try {
                // Try querying employees table first (primary user table in POS database schema)
                res = await dbPool.query(`
                    SELECT s.*, u.username, u.username as full_name
                    FROM cashier_shifts s
                    LEFT JOIN employees u ON s.user_id = u.id
                    ORDER BY s.start_time DESC
                    LIMIT 100
                `);
            } catch (employeesError) {
                console.warn('Failed to query shifts joining with employees, falling back to users table:', employeesError.message);
                // Fallback to users table if employees table does not exist
                res = await dbPool.query(`
                    SELECT s.*, u.username, u.username as full_name
                    FROM cashier_shifts s
                    LEFT JOIN users u ON s.user_id = u.id
                    ORDER BY s.start_time DESC
                    LIMIT 100
                `);
            }
            return { data: res.rows };
        } catch (error) {
            console.error('Error in shift:getHistory:', error);
            try { require('fs').writeFileSync('c:\\Main Folder\\Downloads\\studio-post\\studio-pos\\shift_error.log', error.message || error.toString()); } catch (e) { }
            return { error: error.message };
        }
    });


    // Check if database is configured (for login flow control)
    ipcMain.handle('auth:checkDatabaseSetup', async () => {
        try {
            const hasCredentials = await secureStorage.hasCredentials();
            console.log('🔍 Database setup check:', hasCredentials ? 'Configured' : 'Not configured');
            return { configured: hasCredentials };
        } catch (error) {
            console.error('❌ Error checking database setup:', error);
            return { configured: false, error: error.message };
        }
    });

    ipcMain.handle('auth:getCurrentUser', async () => {
        // This would typically get from session, but for now return null
        return null;
    });

    // Logout handler - reset database connection and clear config
    ipcMain.handle('auth:logout', async () => {
        try {
            console.log('🔐 Logout handler called - closing database connection and clearing config');

            // Close existing database connection
            if (dbPool) {
                try {
                    if (dbPool.end) {
                        // PostgreSQL pool
                        await dbPool.end();
                        console.log('✅ PostgreSQL connection pool closed');
                    } else if (dbPool.close) {
                        // SQLite connection
                        dbPool.close();
                        console.log('✅ SQLite connection closed');
                    }
                } catch (closeError) {
                    console.warn('⚠️ Error closing database connection:', closeError.message);
                }

                // Reset pool reference
                dbPool = null;
                console.log('✅ Database pool reset');
            }

            // Delete stored database credentials from secure storage
            try {
                const deleted = await secureStorage.deleteCredentials();
                if (deleted) {
                    console.log('✅ Database credentials deleted from secure storage');
                } else {
                    console.log('⚠️ No credentials found to delete');
                }
            } catch (deleteError) {
                console.warn('⚠️ Error deleting credentials:', deleteError.message);
            }

            // Clear current database config
            currentDbConfig = null;
            console.log('✅ Database configuration cleared');

            return { success: true, message: 'Logout successful, database connection and config cleared' };
        } catch (error) {
            console.error('❌ Logout error:', error);
            return { success: false, error: error.message };
        }
    });

    // Test handler to verify IPC communication
    ipcMain.handle('auth:test', async () => {
        console.log('🧪 Auth test handler called');
        return { success: true, message: 'Auth handlers are working' };
    });

    // File dialog handlers
    ipcMain.handle('dialog:showOpenDialog', async (event, options) => {
        return await dialog.showOpenDialog(mainWindow, options);
    });

    ipcMain.handle('dialog:showSaveDialog', async (event, options) => {
        return await dialog.showSaveDialog(mainWindow, options);
    });

    // Window control handlers
    ipcMain.handle('window:setTransparent', async (event, transparent = true) => {
        try {
            if (mainWindow) {
                mainWindow.setTransparent(transparent);
                return { success: true, transparent };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Set transparent error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window:setFrame', async (event, frame = false) => {
        try {
            if (mainWindow) {
                mainWindow.setFrame(frame);
                return { success: true, frame };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Set frame error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window:setTitleBarStyle', async (event, style = 'hidden') => {
        try {
            if (mainWindow) {
                mainWindow.setTitleBarStyle(style);
                return { success: true, style };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Set title bar style error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window:setVibrancy', async (event, vibrancy = 'under-window') => {
        try {
            if (mainWindow && process.platform === 'darwin') {
                mainWindow.setVibrancy(vibrancy);
                return { success: true, vibrancy };
            }
            return { success: false, error: 'Vibrancy only available on macOS' };
        } catch (error) {
            console.error('Set vibrancy error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window:getWindowInfo', async () => {
        try {
            if (mainWindow) {
                const bounds = mainWindow.getBounds();
                return {
                    success: true,
                    info: {
                        width: bounds.width,
                        height: bounds.height,
                        x: bounds.x,
                        y: bounds.y,
                        isMaximized: mainWindow.isMaximized(),
                        isMinimized: mainWindow.isMinimized(),
                        isVisible: mainWindow.isVisible(),
                        platform: process.platform
                    }
                };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Get window info error:', error);
            return { success: false, error: error.message };
        }
    });

    // Window control handlers (minimize, maximize, close)
    ipcMain.handle('window:minimize', async () => {
        try {
            if (mainWindow) {
                mainWindow.minimize();
                return { success: true };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Minimize window error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window:maximize', async () => {
        try {
            if (mainWindow) {
                if (mainWindow.isMaximized()) {
                    mainWindow.unmaximize();
                } else {
                    mainWindow.maximize();
                }
                return { success: true, isMaximized: mainWindow.isMaximized() };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Maximize window error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window:close', async () => {
        try {
            if (mainWindow) {
                mainWindow.close();
                return { success: true };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Close window error:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('window:setAlwaysOnTop', async (event, alwaysOnTop = true) => {
        try {
            if (mainWindow) {
                mainWindow.setAlwaysOnTop(alwaysOnTop);
                return { success: true, alwaysOnTop };
            }
            return { success: false, error: 'Main window not found' };
        } catch (error) {
            console.error('Set always on top error:', error);
            return { success: false, error: error.message };
        }
    });

    // Cash drawer handlers
    ipcMain.handle('cashdrawer:open', async (event, options = {}) => {
        try {
            const { port = 'COM1', baudRate = 9600, timeout = 5000 } = options;

            // For Windows, we'll use a simple approach with serial port
            // This is a basic implementation - you may need to install additional packages
            let SerialPort;
            try {
                SerialPort = require('serialport').SerialPort;
            } catch (error) {
                console.warn('SerialPort not available:', error.message);
                return Promise.resolve({ success: false, message: 'SerialPort not available' });
            }

            const serialPort = new SerialPort({
                path: port,
                baudRate: baudRate,
                autoOpen: false
            });

            return new Promise((resolve, reject) => {
                const timeoutId = setTimeout(() => {
                    serialPort.close();
                    reject(new Error('Cash drawer timeout'));
                }, timeout);

                serialPort.open((err) => {
                    if (err) {
                        clearTimeout(timeoutId);
                        reject(err);
                        return;
                    }

                    // Send open command (ESC/POS command for cash drawer)
                    // Different printers may use different commands
                    const openCommand = Buffer.from([0x1B, 0x70, 0x00, 0x19, 0xFA]); // ESC p 0 25 250

                    serialPort.write(openCommand, (err) => {
                        clearTimeout(timeoutId);
                        serialPort.close();

                        if (err) {
                            reject(err);
                        } else {
                            resolve({ success: true, message: 'Cash drawer opened successfully' });
                        }
                    });
                });
            });
        } catch (error) {
            console.error('Cash drawer error:', error);
            throw error;
        }
    });

    // Open cash drawer via printer (ESC/POS command sent as raw bytes to the printer)
    ipcMain.handle('cashdrawer:openViaPrinter', async (event, options = {}) => {
        try {
            const { printerName = '' } = options;

            // ESC/POS Cash Drawer command: ESC p m t1 t2
            // Many printers differ on m (0, 1, 48, 49) and t1/t2 requirements.
            // We'll concatenate several standard kick commands to ensure it works on empos t820 and others.
            const drawerCommand = Buffer.concat([
                Buffer.from([0x1B, 0x70, 0x00, 0x19, 0xFA]), // Pin 2
                Buffer.from([0x1B, 0x70, 0x01, 0x19, 0xFA]), // Pin 5
                Buffer.from([0x1B, 0x70, 0x30, 0x32, 0xFA]), // Pin 2 (ASCII '0')
                Buffer.from([0x1B, 0x70, 0x31, 0x32, 0xFA])  // Pin 5 (ASCII '1')
            ]);

            const os = require('os');
            const { exec } = require('child_process');
            const tempFile = path.join(os.tmpdir(), 'cashdrawer_cmd.bin');

            // Write raw ESC/POS bytes to temp file
            fs.writeFileSync(tempFile, drawerCommand);

            console.log('cashdrawer:openViaPrinter - printerName:', printerName || '(akan detect otomatis)');

            return new Promise((resolve) => {
                const cleanUp = () => { try { fs.unlinkSync(tempFile); } catch(e) {} };

                // Helper: send via PowerShell raw print (most reliable on Windows)
                const sendViaPowerShell = (targetPrinter) => {
                    // PowerShell: open printer handle, write raw bytes, flush, close
                    const psScript = `
$printerName = '${targetPrinter.replace(/'/g, "''")}';
$bytes = [System.IO.File]::ReadAllBytes('${tempFile.replace(/\\/g, '\\\\')}');
Add-Type -TypeDefinition @"
using System; using System.Runtime.InteropServices;
public class RawPrint {
    [DllImport("winspool.drv", EntryPoint="OpenPrinterA")] public static extern bool OpenPrinter(string n, out IntPtr h, IntPtr d);
    [DllImport("winspool.drv", EntryPoint="StartDocPrinterA")] public static extern int StartDoc(IntPtr h, int l, [In,MarshalAs(UnmanagedType.LPStruct)] DOC di);
    [DllImport("winspool.drv", EntryPoint="StartPagePrinter")] public static extern bool StartPage(IntPtr h);
    [DllImport("winspool.drv", EntryPoint="WritePrinter")] public static extern bool Write(IntPtr h, IntPtr p, int c, out int w);
    [DllImport("winspool.drv", EntryPoint="EndPagePrinter")] public static extern bool EndPage(IntPtr h);
    [DllImport("winspool.drv", EntryPoint="EndDocPrinter")] public static extern bool EndDoc(IntPtr h);
    [DllImport("winspool.drv", EntryPoint="ClosePrinter")] public static extern bool Close(IntPtr h);
    [StructLayout(LayoutKind.Sequential)] public class DOC { public string pDocName; public string pOutputFile; public string pDataType; }
}
"@
$h=[IntPtr]::Zero; [RawPrint]::OpenPrinter($printerName,[ref]$h,[IntPtr]::Zero)|Out-Null;
$d=New-Object RawPrint+DOC; $d.pDocName="CD"; $d.pDataType="RAW";
[RawPrint]::StartDoc($h,1,$d)|Out-Null; [RawPrint]::StartPage($h)|Out-Null;
$p=[Runtime.InteropServices.Marshal]::AllocHGlobal($bytes.Length);
[Runtime.InteropServices.Marshal]::Copy($bytes,0,$p,$bytes.Length);
$w=0; [RawPrint]::Write($h,$p,$bytes.Length,[ref]$w)|Out-Null;
[Runtime.InteropServices.Marshal]::FreeHGlobal($p);
[RawPrint]::EndPage($h)|Out-Null; [RawPrint]::EndDoc($h)|Out-Null; [RawPrint]::Close($h)|Out-Null;
Write-Host "OK:$w";`.trim();

                    const psScriptFile = path.join(os.tmpdir(), 'cashdrawer_script.ps1');
                    fs.writeFileSync(psScriptFile, psScript);

                    exec(`powershell -ExecutionPolicy Bypass -NoProfile -NonInteractive -File "${psScriptFile}"`, { timeout: 10000 }, (err, stdout, stderr) => {
                        cleanUp();
                        try { fs.unlinkSync(psScriptFile); } catch(e) {}
                        
                        if (err) {
                            console.error('cashdrawer PS error:', err.message, stderr);
                            // Fallback: copy /B
                            const f2 = path.join(os.tmpdir(), 'cashdrawer_cmd2.bin');
                            fs.writeFileSync(f2, drawerCommand);
                            exec(`copy /B "${f2}" "\\\\.\\${targetPrinter}"`, (err2) => {
                                try { fs.unlinkSync(f2); } catch(e) {}
                                if (err2) return resolve({ success: false, message: 'Semua method gagal: ' + err2.message });
                                return resolve({ success: true, message: 'Laci dibuka via copy/B: ' + targetPrinter });
                            });
                        } else {
                            console.log('cashdrawer PS stdout:', stdout.trim());
                            return resolve({ success: true, message: 'Laci dibuka via PowerShell: ' + targetPrinter });
                        }
                    });
                };

                if (printerName && printerName.trim() !== '') {
                    // Printer name sudah diberikan - langsung pakai
                    sendViaPowerShell(printerName.trim());
                } else {
                    // Tidak ada nama printer — deteksi default printer via PowerShell
                    exec(`powershell -NoProfile -NonInteractive -Command "(Get-WmiObject -Class Win32_Printer | Where-Object { $_.Default -eq $true }).Name"`, { timeout: 5000 }, (err, stdout) => {
                        if (!err && stdout && stdout.trim()) {
                            const defaultPrinter = stdout.trim();
                            console.log('cashdrawer: detected default printer:', defaultPrinter);
                            sendViaPowerShell(defaultPrinter);
                        } else {
                            // Fallback: ambil printer pertama via PowerShell
                            exec(`powershell -NoProfile -NonInteractive -Command "(Get-WmiObject -Class Win32_Printer | Select-Object -First 1).Name"`, { timeout: 5000 }, (err2, stdout2) => {
                                if (!err2 && stdout2 && stdout2.trim()) {
                                    const firstPrinter = stdout2.trim();
                                    console.log('cashdrawer: using first printer:', firstPrinter);
                                    sendViaPowerShell(firstPrinter);
                                } else {
                                    cleanUp();
                                    return resolve({ success: false, message: 'Tidak dapat mendeteksi printer. Pastikan printer terinstall.' });
                                }
                            });
                        }
                    });
                }
            });
        } catch (error) {
            console.error('cashdrawer:openViaPrinter error:', error);
            return { success: false, message: error.message };
        }
    });

    ipcMain.handle('cashdrawer:test', async (event, options = {}) => {
        try {
            // Test if cash drawer is available
            const { port = 'COM1' } = options;

            // Check if port exists
            const { SerialPort } = require('serialport');
            const ports = await SerialPort.list();

            const availablePort = ports.find(p => p.path === port);

            if (!availablePort) {
                return {
                    available: false,
                    message: `Port ${port} not found. Available ports: ${ports.map(p => p.path).join(', ')}`
                };
            }

            return {
                available: true,
                message: `Port ${port} is available`,
                portInfo: availablePort
            };
        } catch (error) {
            console.error('Cash drawer test error:', error);
            return {
                available: false,
                message: `Error testing cash drawer: ${error.message}`
            };
        }
    });

    ipcMain.handle('cashdrawer:listPorts', async () => {
        try {
            const { SerialPort } = require('serialport');
            const ports = await SerialPort.list();

            return {
                success: true,
                ports: ports.map(port => ({
                    path: port.path,
                    manufacturer: port.manufacturer,
                    serialNumber: port.serialNumber,
                    pnpId: port.pnpId,
                    locationId: port.locationId,
                    vendorId: port.vendorId,
                    productId: port.productId
                }))
            };
        } catch (error) {
            console.error('List ports error:', error);
            return {
                success: false,
                error: error.message,
                ports: []
            };
        }
    });

    // Secure Database Configuration Handlers

    // Save database configuration securely
    ipcMain.handle('db:save-config', async (event, config) => {
        try {
            console.log('💾 Saving database configuration securely...');

            // Save to secure storage
            await secureStorage.saveCredentials(config);

            // Update current config
            currentDbConfig = config;

            // Close existing connection
            if (dbPool) {
                try {
                    if (dbPool.end) {
                        await dbPool.end();
                    }
                } catch (closeError) {
                    console.warn('Warning: Error closing existing connection:', closeError.message);
                }
                dbPool = null;
            }

            // Initialize database with new config
            const result = await initializeDatabase();

            if (!result.connected) {
                return {
                    success: false,
                    error: result.error || 'Failed to connect to database'
                };
            }

            // Create tables if needed
            await createTables();

            console.log('✅ Database configuration saved and connected successfully');
            return { success: true, message: 'Database configuration saved successfully' };
        } catch (error) {
            console.error('❌ Error saving database configuration:', error);
            return { success: false, error: error.message };
        }
    });

    // Load database configuration (without password for security)
    ipcMain.handle('db:load-config', async () => {
        try {
            if (!currentDbConfig) {
                currentDbConfig = await secureStorage.loadCredentials();
            }

            // Return config without password for security
            return {
                success: true,
                config: {
                    host: currentDbConfig.host,
                    port: currentDbConfig.port,
                    database: currentDbConfig.database,
                    user: currentDbConfig.user,
                    hasPassword: !!currentDbConfig.password
                }
            };
        } catch (error) {
            console.error('❌ Error loading database configuration:', error);
            return { success: false, error: error.message };
        }
    });

    // Test database connection
    ipcMain.handle('db:test-connection', async (event, config) => {
        try {
            console.log('🔍 Testing database connection...');

            // Create temporary pool for testing
            const testPool = new Pool({
                host: config.host,
                port: config.port,
                database: config.database,
                user: config.user,
                password: config.password,
                max: 1,
                connectionTimeoutMillis: 5000,
            });

            // Test connection
            const client = await testPool.connect();
            await client.query('SELECT NOW()');
            client.release();

            // Close test pool
            await testPool.end();

            console.log('✅ Database connection test successful');
            return {
                success: true,
                message: 'Connection successful! Database is reachable.'
            };
        } catch (error) {
            console.error('❌ Database connection test failed:', error);

            let errorMessage = 'Connection failed: ';
            if (error.code === 'ECONNREFUSED') {
                errorMessage += `Cannot connect to PostgreSQL server at ${config.host}:${config.port}. Please check if PostgreSQL is running.`;
            } else if (error.code === 'ENOTFOUND') {
                errorMessage += `PostgreSQL server not found at ${config.host}. Please check the host address.`;
            } else if (error.code === '28P01') {
                errorMessage += `Authentication failed for user '${config.user}'. Please check the username and password.`;
            } else if (error.code === '3D000') {
                errorMessage += `Database '${config.database}' does not exist. Please create the database first.`;
            } else {
                errorMessage += error.message;
            }

            return { success: false, error: errorMessage };
        }
    });

    // Printing handlers
    ipcMain.handle('print:print', async (event, options) => {
        try {
            const { html, printer, copies, pageWidth } = options;

            console.log('🖨️ Native printing started:', { printer, pageWidth });

            const workerWindow = new BrowserWindow({
                show: false,
                webPreferences: {
                    nodeIntegration: false,
                    contextIsolation: true
                }
            });

            await workerWindow.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));

            return new Promise((resolve, reject) => {
                workerWindow.webContents.print({
                    silent: true,
                    deviceName: (printer && printer.trim() !== '') ? printer : undefined,
                    copies: copies ? parseInt(copies) : 1,
                    printBackground: true
                    // Removed manual margins and pageSize config as it often causes silent print to fail
                }, (success, errorType) => {
                    if (!success) {
                        console.error('Print failed:', errorType);
                        resolve(false);
                    } else {
                        console.log('Print success');
                        resolve(true);
                    }
                    // Close window after a small delay to ensure print job is sent
                    setTimeout(() => {
                        workerWindow.close();
                    }, 1000);
                });
            });
        } catch (error) {
            console.error('Print error:', error);
            return false;
        }
    });

    ipcMain.handle('print:getPrinters', async (event) => {
        try {
            const win = BrowserWindow.fromWebContents(event.sender);
            if (!win) return [];
            return await win.webContents.getPrintersAsync();
        } catch (error) {
            console.error('Get printers error:', error);
            return [];
        }
    });

    console.log('✅ All IPC handlers registered successfully');
};

// Window configuration options
const windowConfigs = {
    // Standard window (default) - now transparent
    standard: {
        width: 1200,
        height: 800,
        transparent: true,
        frame: false,
        titleBarStyle: 'hiddenInset',
        minWidth: 1024,
        minHeight: 600,
        resizable: true,
        maximizable: true,
        hasShadow: false, // No shadow for clean look
        backgroundColor: '#00000000', // Fully transparent background
        center: true, // Center window on screen
        show: false, // Don't show until ready
        skipTaskbar: false, // Show in taskbar
        alwaysOnTop: false, // Don't always stay on top
    },

    // Transparent window without frame
    transparent: {
        width: 1200,
        height: 800,
        transparent: true,
        frame: false,
        titleBarStyle: 'hidden',
        minWidth: 1024,
        minHeight: 600,
        resizable: true,
        maximizable: true,
        hasShadow: false, // Shadow disabled for transparent windows
        backgroundColor: '#00000000', // Fully transparent background
        center: true, // Center window on screen
        show: false, // Don't show until ready
        skipTaskbar: false, // Show in taskbar
        alwaysOnTop: false, // Don't always stay on top
        vibrancy: 'under-window', // macOS only
        visualEffectState: 'active', // macOS only
    },

    // Frameless window with custom title bar
    frameless: {
        width: 1200,
        height: 800,
        transparent: true,
        frame: false,
        titleBarStyle: 'hidden',
        minWidth: 1024,
        minHeight: 600,
        resizable: true,
        maximizable: true,
        hasShadow: true,
        backgroundColor: '#00000000', // Fully transparent background
        center: true, // Center window on screen
        show: false, // Don't show until ready
        skipTaskbar: false, // Show in taskbar
        alwaysOnTop: false, // Don't always stay on top
    },

    // Login window - completely transparent with floating card
    login: {
        width: 500,
        height: 600,
        transparent: true,
        frame: false,
        titleBarStyle: 'hidden',
        minWidth: 400,
        minHeight: 500,
        resizable: false,
        maximizable: false,
        hasShadow: false, // No shadow for clean look
        backgroundColor: '#00000000', // Fully transparent background
        center: true, // Center window on screen
        show: false, // Don't show until ready
        skipTaskbar: false, // Show in taskbar
        alwaysOnTop: true, // Stay on top during login
    }
};

// Get window configuration from environment or default
const getWindowConfig = () => {
    const configType = process.env.WINDOW_TYPE || 'standard';
    return windowConfigs[configType] || windowConfigs.standard;
};

// Start Vite dev server for development
const startViteServer = () => {
    if (!isDev) return;

    console.log('🚀 Starting Vite dev server...');

    viteProcess = spawn('npm', ['run', 'dev:electron'], {
        stdio: 'pipe', // Hide console output
        shell: true,
        windowsHide: true, // Hide console window on Windows
        detached: false
    });

    // Handle Vite output silently
    viteProcess.stdout.on('data', (data) => {
        // Only log important messages, not all Vite output
        const output = data.toString();
        if (output.includes('ready in') || output.includes('Local:')) {
            console.log('✅ Vite server ready');
        }
    });

    viteProcess.stderr.on('data', (data) => {
        // Only log errors, not warnings
        const output = data.toString();
        if (output.includes('Error:') || output.includes('error:')) {
            console.error('❌ Vite server error:', output);
        }
    });

    viteProcess.on('error', (error) => {
        console.error('❌ Vite server error:', error);
    });

    viteProcess.on('exit', (code) => {
        if (code !== 0) {
            console.log('🔄 Vite server exited with code:', code);
        }
    });
};

// Create splash screen
const createSplashScreen = () => {
    splashWindow = new BrowserWindow({
        width: 480,
        height: 270,
        frame: false, // Borderless window
        alwaysOnTop: true,
        transparent: false,
        resizable: false,
        center: true,
        backgroundColor: '#ffffff', // Sama dengan background splash, mencegah kedipan warna lain
        hasShadow: true, // Ada shadow untuk depth
        skipTaskbar: true, // Don't show in taskbar
        icon: path.join(__dirname, 'assets', 'icon.png'), // Set icon for Windows
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            enableRemoteModule: false,
        },
        show: false,
        // Hide console window on Windows
        ...(process.platform === 'win32' && { windowsHide: true }),
    });

    // Load splash screen sederhana (gaya banner seperti Photoshop/Corel)
    // Versi gelap tersedia di splash-minimal.html (ganti juga backgroundColor ke '#1b1d23')
    const splashPath = path.join(__dirname, 'splash-minimal-light.html');
    splashWindow.loadFile(splashPath, { query: { v: app.getVersion() } });

    // Show splash screen when ready
    splashWindow.once('ready-to-show', () => {
        splashWindow.show();
    });

    return splashWindow;
};

// Create main window
const createWindow = () => {
    const config = getWindowConfig();

    mainWindow = new BrowserWindow({
        width: config.width,
        height: config.height,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            enableRemoteModule: false,
            preload: path.join(__dirname, 'preload.js'),
            // Development settings
            devTools: isDevelopment, // Enable DevTools in development
            webSecurity: true,
        },
        icon: path.join(__dirname, 'assets', 'icon.png'),
        show: false,
        // Window appearance
        transparent: config.transparent,
        frame: config.frame,
        titleBarStyle: config.titleBarStyle,
        hasShadow: config.hasShadow,
        vibrancy: config.vibrancy,
        visualEffectState: config.visualEffectState,

        // Window behavior
        minWidth: config.minWidth,
        minHeight: config.minHeight,
        resizable: config.resizable,
        maximizable: config.maximizable,

        // Hide console window on Windows
        ...(process.platform === 'win32' && { windowsHide: true }),
    });

    // Load the app
    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');

        // Development tools - always open in development mode
        if (isDevelopment) {
            mainWindow.webContents.openDevTools();
        }

        // Enable hot reload in development
        if (isDevelopment) {
            mainWindow.webContents.on('did-fail-load', () => {
                console.log('Page failed to load, retrying...');
                setTimeout(() => {
                    mainWindow.loadURL('http://localhost:5173');
                }, 1000);
            });
        }
    } else {
        // Production mode - load from built files
        const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
        console.log('Loading production app from:', indexPath);

        // Check if file exists
        if (require('fs').existsSync(indexPath)) {
            mainWindow.loadFile(indexPath);
        } else {
            console.error('❌ index.html not found at:', indexPath);
            // Fallback - try different paths
            const altPath = path.join(process.resourcesPath, 'app', 'dist', 'index.html');
            console.log('Trying alternative path:', altPath);
            if (require('fs').existsSync(altPath)) {
                mainWindow.loadFile(altPath);
            } else {
                console.error('❌ Alternative path also not found');
                // Try app.asar path
                const asarPath = path.join(process.resourcesPath, 'app.asar', 'dist', 'index.html');
                console.log('Trying asar path:', asarPath);
                if (require('fs').existsSync(asarPath)) {
                    mainWindow.loadFile(asarPath);
                } else {
                    console.error('❌ All paths failed');
                    // Try resources path
                    const resourcesPath = path.join(process.resourcesPath, 'dist', 'index.html');
                    console.log('Trying resources path:', resourcesPath);
                    if (require('fs').existsSync(resourcesPath)) {
                        mainWindow.loadFile(resourcesPath);
                    } else {
                        console.error('❌ All paths failed');
                        // Show error dialog
                        const { dialog } = require('electron');
                        dialog.showErrorBox('App Loading Error', 'Could not find application files. Please reinstall the application.');
                    }
                }
            }
        }
    }

    // Show window when ready
    mainWindow.once('ready-to-show', () => {
        // Close splash screen if it exists
        if (splashWindow) {
            splashWindow.close();
            splashWindow = null;
        }

        mainWindow.show();

        // Log only in development
        if (isDevelopment) {
            console.log('🎯 Main window ready');
            console.log('🔧 Development mode:', isDevelopment);
            console.log('📦 App packaged:', app.isPackaged);
            console.log('🛠️ DevTools enabled:', enableDevTools);
            console.log('📝 Logging enabled:', enableLogging);
            console.log('📂 App path:', app.getAppPath());
            console.log('📂 Resources path:', process.resourcesPath);
        }

        // Ensure DevTools are closed in production
        if (!isDevelopment && !isDev) {
            mainWindow.webContents.closeDevTools();
        }
    });

    // Handle load failures
    mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
        console.error('❌ Failed to load:', errorDescription, 'URL:', validatedURL);
    });

    // Handle console messages from renderer (only in development)
    if (isDevelopment) {
        mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
            console.log('Renderer console:', level, message);
        });
    }

    // Handle window closed
    mainWindow.on('closed', () => {
        mainWindow = null;
    });

    // Handle window minimize/restore events
    mainWindow.on('minimize', () => {
        console.log('Window minimized');
    });

    mainWindow.on('restore', () => {
        console.log('Window restored');
        // Ensure window is properly restored
        if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
        }
    });

    // Handle when window is shown from taskbar
    mainWindow.on('show', () => {
        console.log('Window shown from taskbar');
        // Force window to be visible and focused
        if (mainWindow && mainWindow.isMinimized()) {
            mainWindow.restore();
        }
        mainWindow.focus();
    });

    // Handle taskbar click (Windows)
    mainWindow.on('focus', () => {
        console.log('Window focused');
    });

    // Handle when window is hidden
    mainWindow.on('hide', () => {
        console.log('Window hidden');
    });
};

// Someone tried to launch the app again while this instance is running (or still loading).
// Do not create anything new - just bring the existing window to the front.
app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed() && (mainWindow.isVisible() || mainWindow.isMinimized())) {
        if (mainWindow.isMinimized()) {
            mainWindow.restore();
        }
        mainWindow.show();
        mainWindow.focus();
    } else if (splashWindow && !splashWindow.isDestroyed()) {
        // Still starting up - keep the current startup going, just surface the splash screen
        splashWindow.show();
        splashWindow.focus();
    }
});

// App event handlers
app.whenReady().then(async () => {
    // Duplicate instance is exiting - never run startup/DB initialization here
    if (!gotSingleInstanceLock) {
        return;
    }

    if (isDevelopment) {
        console.log('🚀 Starting Studio POS Electron app...');
    }

    // Start Vite dev server first if in development
    if (isDev) {
        startViteServer();
        // Wait a bit for Vite to start
        await new Promise(resolve => setTimeout(resolve, 3000));
    }

    // Load database credentials from secure storage
    console.log('🔐 Loading database credentials from secure storage...');
    currentDbConfig = await secureStorage.loadCredentials();
    console.log('✅ Database configuration loaded');

    // Setup IPC handlers FIRST - before anything else
    console.log('🔧 Setting up IPC handlers...');
    setupIpcHandlers();
    console.log('✅ IPC handlers registered successfully');

    // Show splash screen after handlers are registered
    createSplashScreen();

    // Initialize database only if password is configured
    if (currentDbConfig && currentDbConfig.password) {
        console.log('🔌 Attempting to connect to database...');
        const dbStatus = await initializeDatabase();
        if (isDevelopment) {
            console.log('Database status:', dbStatus);
        }

        if (dbStatus.connected) {
            // Create tables if they don't exist
            await createTables();
        }
    } else {
        console.log('ℹ️ Database not configured. Please configure in Settings.');
    }

    // Create window after everything is ready
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        } else {
            // If window exists but is minimized, restore it
            if (mainWindow && mainWindow.isMinimized()) {
                mainWindow.restore();
                mainWindow.show();
                mainWindow.focus();
            } else if (mainWindow && !mainWindow.isVisible()) {
                mainWindow.show();
                mainWindow.focus();
            }
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        // Kill Vite process when app closes
        if (viteProcess) {
            viteProcess.kill();
        }
        app.quit();
    }
});

app.on('before-quit', async () => {
    // Kill Vite process
    if (viteProcess) {
        viteProcess.kill();
    }

    // Close database connection
    if (dbPool) {
        if (dbPool.end) {
            await dbPool.end();
        } else {
            dbPool.close();
        }
    }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
