/**
 * Database Configuration
 * Handles PostgreSQL connection configuration
 */

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  connectionString?: string;
}

/**
 * Get database configuration from environment variables
 */
export const getDatabaseConfig = (): DatabaseConfig => {
  const config: DatabaseConfig = {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432', 10),
    database: process.env.POSTGRES_DB || 'studio_pos',
    user: process.env.POSTGRES_USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD || '',
    connectionString: process.env.POSTGRES_CONNECTION_STRING,
  };

  // Validate required fields
  if (!config.connectionString && !config.password) {
    console.warn(
      'Warning: No PostgreSQL connection string or password provided. ' +
      'Please set POSTGRES_CONNECTION_STRING or POSTGRES_PASSWORD in .env'
    );
  }

  return config;
};

/**
 * Build connection string from config
 */
export const buildConnectionString = (config: DatabaseConfig): string => {
  if (config.connectionString) {
    return config.connectionString;
  }

  return `postgresql://${config.user}:${config.password}@${config.host}:${config.port}/${config.database}`;
};

/**
 * Database connection options
 */
export const DATABASE_POOL_CONFIG = {
  max: 20, // Maximum number of connections
  idleTimeoutMillis: 30000, // 30 seconds
  connectionTimeoutMillis: 2000, // 2 seconds
};

/**
 * Initialize database on app startup
 */
export const initializeDatabase = async (): Promise<void> => {
  try {
    const config = getDatabaseConfig();
    const connectionString = buildConnectionString(config);

    // Import and initialize the service
    const { cashierTransactionPostgresService } = await import(
      '../services/cashierTransactionPostgresService'
    );

    cashierTransactionPostgresService.initializePool(connectionString);
    console.log('✓ Database connection pool initialized');
  } catch (error) {
    console.error('✗ Failed to initialize database:', error);
    throw error;
  }
};

/**
 * Close database connection on app shutdown
 */
export const closeDatabase = async (): Promise<void> => {
  try {
    const { cashierTransactionPostgresService } = await import(
      '../services/cashierTransactionPostgresService'
    );

    await cashierTransactionPostgresService.closePool();
    console.log('✓ Database connection pool closed');
  } catch (error) {
    console.error('✗ Failed to close database:', error);
  }
};
