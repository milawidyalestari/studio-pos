/**
 * Database Service - Native PostgreSQL Database Abstraction Layer
 * 
 * This service provides a unified interface for all database operations
 * using PostgreSQL via Electron IPC or LocalStorage fallback
 * 
 * NOTE: Supabase support has been removed - using native PostgreSQL only
 */

// Database configuration interface
export interface DatabaseConfig {
  mode: 'development' | 'production';
  type: 'postgresql' | 'sqlite' | 'local';
  connection?: {
    host?: string;
    port?: number;
    database?: string;
    username?: string;
    password?: string;
  };
}

// Query options interface
export interface QueryOptions {
  select?: string;
  where?: Record<string, any>;
  orderBy?: { column: string; direction: 'asc' | 'desc' };
  limit?: number;
  offset?: number;
}

// Database adapter interface
export interface DatabaseAdapter {
  query<T>(table: string, options?: QueryOptions): Promise<T[]>;
  create<T>(table: string, data: Omit<T, 'id'>): Promise<T>;
  update<T>(table: string, id: string, data: Partial<T>): Promise<T>;
  delete(table: string, id: string): Promise<void>;
  isConnected(): Promise<boolean>;
  getInfo(): Promise<{ type: string; isConnected: boolean; mode: string }>;
}

// LocalStorage Adapter (for demo mode or fallback)
class LocalStorageAdapter implements DatabaseAdapter {
  private getStorageKey(table: string): string {
    return `studio_pos_${table}`;
  }

  async query<T>(table: string, options?: QueryOptions): Promise<T[]> {
    try {
      const data = JSON.parse(localStorage.getItem(this.getStorageKey(table)) || '[]');

      let filteredData = data;

      if (options?.where) {
        filteredData = data.filter((item: any) => {
          return Object.entries(options.where!).every(([key, value]) => {
            return item[key] === value;
          });
        });
      }

      if (options?.orderBy) {
        filteredData.sort((a: any, b: any) => {
          const aVal = a[options.orderBy!.column];
          const bVal = b[options.orderBy!.column];
          const direction = options.orderBy!.direction === 'asc' ? 1 : -1;
          return aVal > bVal ? direction : aVal < bVal ? -direction : 0;
        });
      }

      if (options?.limit) {
        filteredData = filteredData.slice(0, options.limit);
      }

      if (options?.offset) {
        filteredData = filteredData.slice(options.offset);
      }

      return filteredData;
    } catch (error) {
      console.error('LocalStorage query error:', error);
      return [];
    }
  }

  async create<T>(table: string, data: Omit<T, 'id'>): Promise<T> {
    try {
      const items = await this.query<T>(table);
      const newItem = {
        ...data,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      } as T;

      items.push(newItem);
      localStorage.setItem(this.getStorageKey(table), JSON.stringify(items));
      return newItem;
    } catch (error) {
      console.error('LocalStorage create error:', error);
      throw error;
    }
  }

  async update<T>(table: string, id: string, data: Partial<T>): Promise<T> {
    try {
      const items = await this.query<T>(table);
      const index = items.findIndex((item: any) => item.id === id);

      if (index === -1) {
        throw new Error(`Item with id ${id} not found`);
      }

      items[index] = {
        ...items[index],
        ...data,
        updated_at: new Date().toISOString()
      };

      localStorage.setItem(this.getStorageKey(table), JSON.stringify(items));
      return items[index];
    } catch (error) {
      console.error('LocalStorage update error:', error);
      throw error;
    }
  }

  async delete(table: string, id: string): Promise<void> {
    try {
      const items = await this.query<any>(table);
      const filteredItems = items.filter((item: any) => item.id !== id);
      localStorage.setItem(this.getStorageKey(table), JSON.stringify(filteredItems));
    } catch (error) {
      console.error('LocalStorage delete error:', error);
      throw error;
    }
  }

  async isConnected(): Promise<boolean> {
    return true; // LocalStorage is always available
  }

  async getInfo(): Promise<{ type: string; isConnected: boolean; mode: string }> {
    return {
      type: 'local',
      isConnected: true,
      mode: 'development'
    };
  }
}

// Electron Adapter (for native PostgreSQL/SQLite database operations)
class ElectronAdapter implements DatabaseAdapter {
  async query<T>(table: string, options?: QueryOptions): Promise<T[]> {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.query) {
      return await (window as any).electronAPI.database.query(table, options);
    }
    throw new Error('Electron API not available');
  }

  async create<T>(table: string, data: Omit<T, 'id'>): Promise<T> {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.create) {
      return await (window as any).electronAPI.database.create(table, data);
    }
    throw new Error('Electron API not available');
  }

  async update<T>(table: string, id: string, data: Partial<T>): Promise<T> {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.update) {
      return await (window as any).electronAPI.database.update(table, id, data);
    }
    throw new Error('Electron API not available');
  }

  async delete(table: string, id: string): Promise<void> {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.delete) {
      return await (window as any).electronAPI.database.delete(table, id);
    }
    throw new Error('Electron API not available');
  }

  async isConnected(): Promise<boolean> {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.getInfo) {
      try {
        const info = await (window as any).electronAPI.database.getInfo();
        return info?.connected === true;
      } catch {
        return false;
      }
    }
    return false;
  }

  async getInfo(): Promise<{ type: string; isConnected: boolean; mode: string }> {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.getInfo) {
      try {
        const info = await (window as any).electronAPI.database.getInfo();
        return {
          type: info?.type || 'postgresql',
          isConnected: info?.connected === true,
          mode: 'production'
        };
      } catch {
        return { type: 'postgresql', isConnected: false, mode: 'production' };
      }
    }
    return { type: 'electron', isConnected: false, mode: 'production' };
  }
}

// Main Database Service
export class DatabaseService {
  private static instance: DatabaseService;
  private adapter: DatabaseAdapter | null = null;
  private config: DatabaseConfig | null = null;
  private initialized: boolean = false;

  private constructor() { }

  static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  async initialize(): Promise<void> {
    // If already initialized with a real adapter (not local fallback), return
    if (this.initialized && this.adapter && this.adapter.getInfo) {
      const info = await this.adapter.getInfo();
      if (info.type !== 'local') return;
    }

    try {
      console.log('🔄 Initializing DatabaseService...');
      
      // Check if running in Electron - with retries for the API to be ready
      let isElectron = false;
      let retryCount = 0;
      const maxRetries = 5;

      while (retryCount < maxRetries) {
        isElectron = typeof window !== 'undefined' && 
                    (window as any).electronAPI?.database?.query !== undefined;
        if (isElectron) break;
        
        console.log(`⏳ Waiting for Electron API... (${retryCount + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, 500));
        retryCount++;
      }

      if (isElectron) {
        // Use Electron IPC for native database (PostgreSQL/SQLite)
        this.adapter = new ElectronAdapter();
        console.log('🖥️ Using Electron native database (PostgreSQL/SQLite)');
        this.initialized = true;

        // Test connection
        try {
          const isConnected = await this.adapter.isConnected();
          console.log(`✅ Database connected: ${isConnected}`);
        } catch (connError) {
          console.warn('⚠️ Database connection test failed:', connError);
        }
        return;
      }

      // Not running in Electron, use LocalStorage fallback
      console.log('💾 Fallback to LocalStorage (Electron API not detected)');
      this.adapter = new LocalStorageAdapter();
      this.initialized = true;

    } catch (error) {
      console.error('❌ Database initialization failed:', error);
      // Fallback to LocalStorage
      if (!this.adapter) {
        this.adapter = new LocalStorageAdapter();
        this.initialized = true;
      }
      console.log('💾 Fallback to LocalStorage after error');
    }
  }

  // Public API methods
  async query<T>(table: string, options?: QueryOptions): Promise<T[]> {
    if (!this.adapter) {
      await this.initialize();
    }
    return this.adapter!.query<T>(table, options);
  }

  async create<T>(table: string, data: Omit<T, 'id'>): Promise<T> {
    if (!this.adapter) {
      await this.initialize();
    }
    return this.adapter!.create<T>(table, data);
  }

  async update<T>(table: string, id: string, data: Partial<T>): Promise<T> {
    if (!this.adapter) {
      await this.initialize();
    }
    return this.adapter!.update<T>(table, id, data);
  }

  async delete(table: string, id: string): Promise<void> {
    if (!this.adapter) {
      await this.initialize();
    }
    return this.adapter!.delete(table, id);
  }

  async isConnected(): Promise<boolean> {
    if (!this.adapter) {
      await this.initialize();
    }
    return this.adapter!.isConnected();
  }

  async getInfo(): Promise<{ type: string; isConnected: boolean; mode: string }> {
    if (!this.adapter) {
      await this.initialize();
    }
    return this.adapter!.getInfo();
  }
}

// Export singleton instance
export const databaseService = DatabaseService.getInstance();
