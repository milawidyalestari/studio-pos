/**
 * Supabase Client Wrapper - Native PostgreSQL Compatibility Layer
 * 
 * This file provides backward compatibility for code that still uses Supabase syntax
 * All operations are routed through databaseService which uses native PostgreSQL via Electron
 * 
 * NOTE: Supabase is NOT used - this is just a compatibility layer
 */

let wrapperInitialized = false;

// Wrapper untuk backward compatibility - routes everything to databaseService
const createDatabaseWrapper = () => {
  if (!wrapperInitialized) {
    console.log('💾 Supabase not configured, using temporary wrapper');
    wrapperInitialized = true;
  }

  return {
    from: (table: string) => {
      return {
        select: (columns?: string) => ({
          eq: (column: string, value: any) => ({
            single: () => ({
              then: async (callback: (result: any) => void) => {
                try {
                  const { databaseService } = await import('@/services/databaseService');
                  const data = await databaseService.query(table, {
                    select: columns,
                    where: { [column]: value },
                    limit: 1
                  });
                  callback({ data: data[0] || null, error: null });
                } catch (error) {
                  console.error(`Error querying ${table}:`, error);
                  callback({ data: null, error });
                }
              }
            }),
            then: async (callback: (result: any) => void) => {
              try {
                const { databaseService } = await import('@/services/databaseService');
                const data = await databaseService.query(table, {
                  select: columns,
                  where: { [column]: value }
                });
                callback({ data, error: null });
              } catch (error) {
                console.error(`Error querying ${table}:`, error);
                callback({ data: null, error });
              }
            }
          }),
          is: (column: string, value: any) => ({
            then: async (callback: (result: any) => void) => {
              try {
                const { databaseService } = await import('@/services/databaseService');
                const data = await databaseService.query(table, {
                  select: columns,
                  where: { [column]: value }
                });
                callback({ data, error: null });
              } catch (error) {
                console.error(`Error querying ${table}:`, error);
                callback({ data: null, error });
              }
            }
          }),
          order: (column: string, options?: any) => ({
            limit: (count: number) => ({
              then: async (callback: (result: any) => void) => {
                try {
                  const { databaseService } = await import('@/services/databaseService');
                  const data = await databaseService.query(table, {
                    select: columns,
                    orderBy: { column, direction: options?.ascending ? 'asc' : 'desc' },
                    limit: count
                  });
                  callback({ data, error: null });
                } catch (error) {
                  console.error(`Error querying ${table}:`, error);
                  callback({ data: null, error });
                }
              }
            }),
            then: async (callback: (result: any) => void) => {
              try {
                const { databaseService } = await import('@/services/databaseService');
                const data = await databaseService.query(table, {
                  select: columns,
                  orderBy: { column, direction: options?.ascending ? 'asc' : 'desc' }
                });
                callback({ data, error: null });
              } catch (error) {
                console.error(`Error querying ${table}:`, error);
                callback({ data: null, error });
              }
            }
          }),
          limit: (count: number) => ({
            then: async (callback: (result: any) => void) => {
              try {
                const { databaseService } = await import('@/services/databaseService');
                const data = await databaseService.query(table, {
                  select: columns,
                  limit: count
                });
                callback({ data, error: null });
              } catch (error) {
                console.error(`Error querying ${table}:`, error);
                callback({ data: null, error });
              }
            }
          }),
          then: async (callback: (result: any) => void) => {
            try {
              const { databaseService } = await import('@/services/databaseService');
              const data = await databaseService.query(table, {
                select: columns
              });
              callback({ data, error: null });
            } catch (error) {
              console.error(`Error querying ${table}:`, error);
              callback({ data: null, error });
            }
          }
        }),
        insert: (data: any) => ({
          select: () => ({
            single: () => ({
              then: async (callback: (result: any) => void) => {
                try {
                  const { databaseService } = await import('@/services/databaseService');
                  const result = await databaseService.create(table, Array.isArray(data) ? data[0] : data);
                  callback({ data: result, error: null });
                } catch (error) {
                  console.error(`Error inserting into ${table}:`, error);
                  callback({ data: null, error });
                }
              }
            }),
            then: async (callback: (result: any) => void) => {
              try {
                const { databaseService } = await import('@/services/databaseService');
                const result = await databaseService.create(table, Array.isArray(data) ? data[0] : data);
                callback({ data: [result], error: null });
              } catch (error) {
                console.error(`Error inserting into ${table}:`, error);
                callback({ data: null, error });
              }
            }
          }),
          then: async (callback: (result: any) => void) => {
            try {
              const { databaseService } = await import('@/services/databaseService');
              const result = await databaseService.create(table, Array.isArray(data) ? data[0] : data);
              callback({ data: [result], error: null });
            } catch (error) {
              console.error(`Error inserting into ${table}:`, error);
              callback({ data: null, error });
            }
          }
        }),
        update: (data: any) => ({
          eq: (column: string, value: any) => ({
            select: () => ({
              single: () => ({
                then: async (callback: (result: any) => void) => {
                  try {
                    const { databaseService } = await import('@/services/databaseService');
                    // If column is 'id', use directly, otherwise query first
                    if (column === 'id') {
                      const result = await databaseService.update(table, value, data);
                      callback({ data: result, error: null });
                    } else {
                      const items = await databaseService.query(table, {
                        where: { [column]: value },
                        limit: 1
                      }) as any[];
                      if (items.length > 0) {
                        const result = await databaseService.update(table, items[0].id, data);
                        callback({ data: result, error: null });
                      } else {
                        callback({ data: null, error: new Error('Item not found') });
                      }
                    }
                  } catch (error) {
                    console.error(`Error updating ${table}:`, error);
                    callback({ data: null, error });
                  }
                }
              }),
              then: async (callback: (result: any) => void) => {
                try {
                  const { databaseService } = await import('@/services/databaseService');
                  if (column === 'id') {
                    const result = await databaseService.update(table, value, data);
                    callback({ data: [result], error: null });
                  } else {
                    const items = await databaseService.query(table, {
                      where: { [column]: value },
                      limit: 1
                    }) as any[];
                    if (items.length > 0) {
                      const result = await databaseService.update(table, items[0].id, data);
                      callback({ data: [result], error: null });
                    } else {
                      callback({ data: null, error: new Error('Item not found') });
                    }
                  }
                } catch (error) {
                  console.error(`Error updating ${table}:`, error);
                  callback({ data: null, error });
                }
              }
            }),
            then: async (callback: (result: any) => void) => {
              try {
                const { databaseService } = await import('@/services/databaseService');
                if (column === 'id') {
                  const result = await databaseService.update(table, value, data);
                  callback({ data: [result], error: null });
                } else {
                  const items = await databaseService.query(table, {
                    where: { [column]: value },
                    limit: 1
                  }) as any[];
                  if (items.length > 0) {
                    const result = await databaseService.update(table, items[0].id, data);
                    callback({ data: [result], error: null });
                  } else {
                    callback({ data: null, error: new Error('Item not found') });
                  }
                }
              } catch (error) {
                console.error(`Error updating ${table}:`, error);
                callback({ data: null, error });
              }
            }
          })
        }),
        delete: () => ({
          eq: (column: string, value: any) => ({
            then: async (callback: (result: any) => void) => {
              try {
                const { databaseService } = await import('@/services/databaseService');
                if (column === 'id') {
                  await databaseService.delete(table, value);
                  callback({ data: null, error: null });
                } else {
                  const items = await databaseService.query(table, {
                    where: { [column]: value },
                    limit: 1
                  }) as any[];
                  if (items.length > 0) {
                    await databaseService.delete(table, items[0].id);
                    callback({ data: null, error: null });
                  } else {
                    callback({ data: null, error: new Error('Item not found') });
                  }
                }
              } catch (error) {
                console.error(`Error deleting from ${table}:`, error);
                callback({ data: null, error });
              }
            }
          })
        }),
        upsert: (data: any) => ({
          select: () => ({
            single: () => ({
              then: async (callback: (result: any) => void) => {
                try {
                  const { databaseService } = await import('@/services/databaseService');
                  const item = Array.isArray(data) ? data[0] : data;
                  if (item.id) {
                    // Try to update first
                    try {
                      const result = await databaseService.update(table, item.id, item);
                      callback({ data: result, error: null });
                    } catch {
                      // If update fails, create new
                      const result = await databaseService.create(table, item);
                      callback({ data: result, error: null });
                    }
                  } else {
                    const result = await databaseService.create(table, item);
                    callback({ data: result, error: null });
                  }
                } catch (error) {
                  console.error(`Error upserting ${table}:`, error);
                  callback({ data: null, error });
                }
              }
            })
          })
        })
      };
    },
    auth: {
      getUser: () => ({
        then: async (callback: (result: any) => void) => {
          try {
            const { authService } = await import('@/services/authService');
            const user = authService.getCurrentUser();
            callback({ data: { user }, error: null });
          } catch (error) {
            console.error('Error getting user:', error);
            callback({ data: { user: null }, error });
          }
        }
      }),
      signOut: () => ({
        then: async (callback: (result: any) => void) => {
          try {
            const { authService } = await import('@/services/authService');
            await authService.logout();
            callback({ error: null });
          } catch (error) {
            console.error('Error signing out:', error);
            callback({ error });
          }
        }
      })
    },
    channel: (name: string) => {
      console.warn(`⚠️ Realtime channel '${name}' not supported with native database`);
      return {
        on: () => ({ subscribe: () => ({ unsubscribe: () => { } }) }),
        subscribe: () => ({ unsubscribe: () => { } })
      };
    },
    removeChannel: () => {
      // No-op for compatibility
    }
  };
};

// Single wrapper instance
const databaseWrapper = createDatabaseWrapper();

/**
 * Get Supabase-compatible client
 * Always returns the database wrapper (no actual Supabase)
 */
export const getSupabaseClient = (): any => {
  return databaseWrapper;
};

/**
 * Legacy export for backward compatibility
 * @deprecated Use databaseService directly instead
 */
export const supabase = databaseWrapper;

/**
 * Check if database is available
 */
export const isSupabaseAvailable = (): boolean => {
  return true; // Wrapper is always available
};

/**
 * Reset client (no-op for compatibility)
 */
export const resetSupabaseClient = (): void => {
  console.log('🔄 Database client reset');
};