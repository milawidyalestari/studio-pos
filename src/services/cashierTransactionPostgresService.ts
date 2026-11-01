import { Pool, QueryResult } from 'pg';
import { CashierTransaction, CashierTransactionInsert, CashierProduct } from '../types/cashierTransaction';

/**
 * Cashier Transaction Service for PostgreSQL
 * Handles all cashier transaction operations using direct PostgreSQL connection
 */

class CashierTransactionPostgresService {
  private pool: Pool | null = null;

  /**
   * Initialize database connection pool
   */
  initializePool(connectionString: string): void {
    try {
      this.pool = new Pool({
        connectionString,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
      });

      this.pool.on('error', (err) => {
        console.error('Unexpected error on idle client', err);
      });

      console.log('PostgreSQL connection pool initialized');
    } catch (error) {
      console.error('Error initializing connection pool:', error);
    }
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
    if (!this.pool) {
      console.error('Database pool not initialized');
      return null;
    }

    try {
      // ALWAYS generate new transaction code - backend is single source of truth
      // Ignore any transaction_code provided from frontend
      transaction.transaction_code = await this.generateTransactionCode();
      console.log('🔢 Generated transaction code:', transaction.transaction_code);

      const query = `
        INSERT INTO cashier_transaction (
          transaction_code,
          products,
          category,
          sub_total,
          uang_diterima,
          uang_kembalian,
          ppn,
          discount,
          payment_method,
          receipt_printed,
          created_by,
          account_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING *;
      `;

      const values = [
        transaction.transaction_code,
        JSON.stringify(transaction.products),
        transaction.category || null,
        transaction.sub_total,
        transaction.uang_diterima,
        transaction.uang_kembalian,
        transaction.ppn || 0,
        transaction.discount || 0,
        transaction.payment_method,
        transaction.receipt_printed || false,
        transaction.created_by || null,
        transaction.account_id || null,
      ];

      const result: QueryResult = await this.pool.query(query, values);
      return result.rows[0] as CashierTransaction;
    } catch (error) {
      console.error('Error saving cashier transaction:', error);
      return null;
    }
  }

  /**
   * Get cashier transaction by ID
   */
  async getCashierTransaction(id: string): Promise<CashierTransaction | null> {
    if (!this.pool) {
      console.error('Database pool not initialized');
      return null;
    }

    try {
      const query = 'SELECT * FROM cashier_transaction WHERE id = $1;';
      const result: QueryResult = await this.pool.query(query, [id]);
      return result.rows[0] as CashierTransaction || null;
    } catch (error) {
      console.error('Error fetching cashier transaction:', error);
      return null;
    }
  }

  /**
   * Get cashier transaction by transaction code
   */
  async getCashierTransactionByCode(code: string): Promise<CashierTransaction | null> {
    if (!this.pool) {
      console.error('Database pool not initialized');
      return null;
    }

    try {
      const query = 'SELECT * FROM cashier_transaction WHERE transaction_code = $1;';
      const result: QueryResult = await this.pool.query(query, [code]);
      return result.rows[0] as CashierTransaction || null;
    } catch (error) {
      console.error('Error fetching cashier transaction by code:', error);
      return null;
    }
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
    if (!this.pool) {
      console.error('Database pool not initialized');
      return { data: [], count: 0 };
    }

    try {
      let whereClause = 'WHERE 1=1';
      const params: (string | number | undefined)[] = [];
      let paramCount = 1;

      if (filters?.payment_method) {
        whereClause += ` AND payment_method = $${paramCount}`;
        params.push(filters.payment_method);
        paramCount++;
      }

      if (filters?.date_from) {
        whereClause += ` AND created_at >= $${paramCount}`;
        params.push(this.toStartOfDay(filters.date_from));
        paramCount++;
      }

      if (filters?.date_to) {
        whereClause += ` AND created_at <= $${paramCount}`;
        params.push(this.toEndOfDay(filters.date_to));
        paramCount++;
      }

      // Get count
      const countQuery = `SELECT COUNT(*) as count FROM cashier_transaction ${whereClause};`;
      const countResult: QueryResult = await this.pool.query(countQuery, params);
      const count = parseInt(countResult.rows[0].count, 10);

      // Get data
      const dataQuery = `
        SELECT * FROM cashier_transaction
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT $${paramCount} OFFSET $${paramCount + 1};
      `;
      const dataParams = [...params, limit, offset];
      const dataResult: QueryResult = await this.pool.query(dataQuery, dataParams);

      return {
        data: dataResult.rows as CashierTransaction[],
        count,
      };
    } catch (error) {
      console.error('Error fetching cashier transactions:', error);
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
    if (!this.pool) {
      console.error('Database pool not initialized');
      return null;
    }

    try {
      const fields: string[] = [];
      const values: (string | number | boolean | null | undefined)[] = [];
      let paramCount = 1;

      if (updates.transaction_code !== undefined) {
        fields.push(`transaction_code = $${paramCount}`);
        values.push(updates.transaction_code);
        paramCount++;
      }

      if (updates.products !== undefined) {
        fields.push(`products = $${paramCount}`);
        values.push(JSON.stringify(updates.products));
        paramCount++;
      }

      if (updates.category !== undefined) {
        fields.push(`category = $${paramCount}`);
        values.push(updates.category);
        paramCount++;
      }

      if (updates.sub_total !== undefined) {
        fields.push(`sub_total = $${paramCount}`);
        values.push(updates.sub_total);
        paramCount++;
      }

      if (updates.uang_diterima !== undefined) {
        fields.push(`uang_diterima = $${paramCount}`);
        values.push(updates.uang_diterima);
        paramCount++;
      }

      if (updates.uang_kembalian !== undefined) {
        fields.push(`uang_kembalian = $${paramCount}`);
        values.push(updates.uang_kembalian);
        paramCount++;
      }

      if (updates.ppn !== undefined) {
        fields.push(`ppn = $${paramCount}`);
        values.push(updates.ppn);
        paramCount++;
      }

      if (updates.discount !== undefined) {
        fields.push(`discount = $${paramCount}`);
        values.push(updates.discount);
        paramCount++;
      }

      if (updates.payment_method !== undefined) {
        fields.push(`payment_method = $${paramCount}`);
        values.push(updates.payment_method);
        paramCount++;
      }

      if (updates.receipt_printed !== undefined) {
        fields.push(`receipt_printed = $${paramCount}`);
        values.push(updates.receipt_printed);
        paramCount++;
      }

      if (fields.length === 0) {
        return this.getCashierTransaction(id);
      }

      values.push(id);
      const query = `
        UPDATE cashier_transaction
        SET ${fields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING *;
      `;

      const result: QueryResult = await this.pool.query(query, values);
      return result.rows[0] as CashierTransaction || null;
    } catch (error) {
      console.error('Error updating cashier transaction:', error);
      return null;
    }
  }

  /**
   * Mark receipt as printed
   */
  async markReceiptPrinted(id: string): Promise<boolean> {
    if (!this.pool) {
      console.error('Database pool not initialized');
      return false;
    }

    try {
      const query = `
        UPDATE cashier_transaction
        SET receipt_printed = true
        WHERE id = $1;
      `;
      await this.pool.query(query, [id]);
      return true;
    } catch (error) {
      console.error('Error marking receipt as printed:', error);
      return false;
    }
  }

  /**
   * Get transaction summary for date range
   */
  async getTransactionSummary(
    date_from: string,
    date_to: string
  ): Promise<{
    total_transactions: number;
    total_amount: number;
    total_discount: number;
    total_tax: number;
    by_payment_method: Record<string, number>;
  } | null> {
    if (!this.pool) {
      console.error('Database pool not initialized');
      return null;
    }

    try {
      const query = `
        SELECT * FROM cashier_transaction
        WHERE created_at >= $1 AND created_at <= $2;
      `;
      const result: QueryResult = await this.pool.query(query, [
        this.toStartOfDay(date_from),
        this.toEndOfDay(date_to)
      ]);
      const transactions = result.rows as CashierTransaction[];

      const summary = {
        total_transactions: transactions.length,
        total_amount: 0,
        total_discount: 0,
        total_tax: 0,
        by_payment_method: {} as Record<string, number>,
      };

      transactions.forEach((trx) => {
        summary.total_amount += trx.sub_total;
        summary.total_discount += trx.discount || 0;
        summary.total_tax += trx.ppn || 0;

        if (!summary.by_payment_method[trx.payment_method]) {
          summary.by_payment_method[trx.payment_method] = 0;
        }
        summary.by_payment_method[trx.payment_method] += trx.sub_total;
      });

      return summary;
    } catch (error) {
      console.error('Error fetching transaction summary:', error);
      return null;
    }
  }

  /**
   * Delete cashier transaction
   */
  async deleteCashierTransaction(id: string): Promise<boolean> {
    if (!this.pool) {
      console.error('Database pool not initialized');
      return false;
    }

    try {
      const query = 'DELETE FROM cashier_transaction WHERE id = $1;';
      await this.pool.query(query, [id]);
      return true;
    } catch (error) {
      console.error('Error deleting cashier transaction:', error);
      return false;
    }
  }

  /**
   * Close database connection pool
   */
  async closePool(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      console.log('Database connection pool closed');
    }
  }
}

export const cashierTransactionPostgresService = new CashierTransactionPostgresService();
