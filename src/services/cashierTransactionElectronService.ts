import { CashierTransaction, CashierTransactionInsert } from '../types/cashierTransaction';

/**
 * Cashier Transaction Electron Service
 * Uses Electron IPC to communicate with database backend
 */

class CashierTransactionElectronService {
  private getElectronAPI() {
    if (typeof window !== 'undefined' && (window as any).electronAPI?.database) {
      return (window as any).electronAPI.database;
    }
    return null;
  }

  /**
   * Generate unique transaction code
   */
  async generateTransactionCode(): Promise<string> {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000);
    return `TRX-${timestamp}-${random}`;
  }

  /**
   * Save cashier transaction to database
   */
  async saveCashierTransaction(
    transaction: CashierTransactionInsert
  ): Promise<CashierTransaction | null> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return null;
      }

      // ALWAYS generate new transaction code - backend is single source of truth
      // Ignore any transaction_code provided from frontend
      transaction.transaction_code = await this.generateTransactionCode();
      console.log('🔢 Generated transaction code:', transaction.transaction_code);

      // Stringify products array for database storage
      const transactionData = {
        ...transaction,
        products: JSON.stringify(transaction.products)
      };

      const result = await db.create('cashier_transaction', transactionData);

      // Parse products back to array for return value
      if (result && typeof result.products === 'string') {
        result.products = JSON.parse(result.products);
      }

      return result as CashierTransaction;
    } catch (error) {
      console.error('Exception saving cashier transaction:', error);
      return null;
    }
  }

  /**
   * Get cashier transaction by ID
   */
  async getCashierTransaction(id: string): Promise<CashierTransaction | null> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return null;
      }

      const results = await db.query('cashier_transaction', {
        where: { id },
        limit: 1
      });

      return results && results.length > 0 ? results[0] as CashierTransaction : null;
    } catch (error) {
      console.error('Exception fetching cashier transaction:', error);
      return null;
    }
  }

  /**
   * Get cashier transaction by transaction code
   */
  async getCashierTransactionByCode(code: string): Promise<CashierTransaction | null> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return null;
      }

      const results = await db.query('cashier_transaction', {
        where: { transaction_code: code },
        limit: 1
      });

      return results && results.length > 0 ? results[0] as CashierTransaction : null;
    } catch (error) {
      console.error('Exception fetching cashier transaction by code:', error);
      return null;
    }
  }

  /**
   * Transaksi DP yang masih punya sisa tagihan (belum dilunasi), terbaru dulu
   */
  async getOutstandingDpTransactions(): Promise<CashierTransaction[]> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return [];
      }

      const results = (await db.query('cashier_transaction', {
        where: { payment_stage: 'dp' },
        orderBy: { column: 'created_at', direction: 'desc' }
      })) as CashierTransaction[];

      return (results || []).filter(tx => Number(tx.sisa_tagihan) > 0);
    } catch (error) {
      console.error('Exception fetching outstanding DP transactions:', error);
      return [];
    }
  }

  /**
   * Baris pelunasan yang sudah tercatat untuk suatu transaksi DP
   */
  async getPelunasanForDp(dpTransactionCode: string): Promise<CashierTransaction[]> {
    const db = this.getElectronAPI();
    if (!db) throw new Error('Electron API not available');

    const results = await db.query('cashier_transaction', {
      where: { payment_stage: 'pelunasan', ref_transaction_code: dpTransactionCode }
    });
    return (results || []) as CashierTransaction[];
  }

  private toEndOfDay(dateStr: string): string {
    const d = new Date(dateStr);
    d.setHours(23, 59, 59, 999);
    return d.toISOString();
  }

  private toStartOfDay(dateStr: string): string {
    const d = new Date(dateStr);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }

  /**
   * Get all cashier transactions with pagination
   */
  async getCashierTransactions(
    limit: number = 50,
    offset: number = 0,
    filters?: {
      payment_method?: string;
      date_from?: string;
      date_to?: string;
    }
  ): Promise<{ data: CashierTransaction[]; count: number }> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return { data: [], count: 0 };
      }

      const queryOptions: Record<string, unknown> = {};

      if (filters?.payment_method) {
        queryOptions.where = { payment_method: filters.payment_method };
      }

      if (filters?.date_from || filters?.date_to) {
        const dateFilter: Record<string, string> = {};
        
        if (filters?.date_from) {
          dateFilter.gte = this.toStartOfDay(filters.date_from);
        }
        
        if (filters?.date_to) {
          dateFilter.lte = this.toEndOfDay(filters.date_to);
        }
        
        if (queryOptions.where) {
          (queryOptions.where as any).created_at = dateFilter;
        } else {
          queryOptions.where = { created_at: dateFilter };
        }
      }

      const results = await db.query('cashier_transaction', queryOptions);

      const sortedResults = (results as CashierTransaction[]).sort((a, b) => {
        const dateA = new Date(a.created_at).getTime();
        const dateB = new Date(b.created_at).getTime();
        return dateB - dateA;
      });

      const paginatedResults = sortedResults.slice(offset, offset + limit);

      return {
        data: paginatedResults,
        count: sortedResults.length
      };
    } catch (error) {
      console.error('Exception fetching cashier transactions:', error);
      return { data: [], count: 0 };
    }
  }

  /**
   * Update cashier transaction
   */
  async updateCashierTransaction(
    id: string,
    updates: Partial<CashierTransactionInsert>
  ): Promise<CashierTransaction | null> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return null;
      }

      const result = await db.update('cashier_transaction', id, updates);
      return result as CashierTransaction;
    } catch (error) {
      console.error('Exception updating cashier transaction:', error);
      return null;
    }
  }

  /**
   * Mark receipt as printed
   */
  async markReceiptPrinted(id: string): Promise<boolean> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return false;
      }

      await db.update('cashier_transaction', id, { receipt_printed: true });
      return true;
    } catch (error) {
      console.error('Exception marking receipt as printed:', error);
      return false;
    }
  }

  /**
   * Delete cashier transaction
   */
  async deleteCashierTransaction(id: string): Promise<boolean> {
    try {
      const db = this.getElectronAPI();
      if (!db) {
        console.error('Electron API not available');
        return false;
      }

      await db.delete('cashier_transaction', id);
      return true;
    } catch (error) {
      console.error('Exception deleting cashier transaction:', error);
      return false;
    }
  }
}

export const cashierTransactionElectronService = new CashierTransactionElectronService();
