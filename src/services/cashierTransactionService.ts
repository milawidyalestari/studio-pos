import { databaseService } from './databaseService';
import { CashierTransaction, CashierTransactionInsert, CashierProduct } from '../types/cashierTransaction';

class CashierTransactionService {
  async generateTransactionCode(): Promise<string> {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000);
    return `TRX-${timestamp}-${random}`;
  }

  async saveCashierTransaction(
    transaction: CashierTransactionInsert
  ): Promise<CashierTransaction | null> {
    try {
      if (!transaction.transaction_code) {
        transaction.transaction_code = await this.generateTransactionCode();
      }

      const result = await databaseService.create('cashier_transaction', transaction);

      if (result) {
        return {
          ...result,
          products: typeof result.products === 'string' ? JSON.parse(result.products) : result.products
        } as CashierTransaction;
      }

      return null;
    } catch (error) {
      console.error('Exception saving cashier transaction:', error);
      return null;
    }
  }

  async getCashierTransaction(id: string): Promise<CashierTransaction | null> {
    try {
      const result = await databaseService.query<CashierTransaction>('cashier_transaction', {
        where: { id }
      });

      if (result && result.length > 0) {
        return {
          ...result[0],
          products: typeof result[0].products === 'string' ? JSON.parse(result[0].products) : result[0].products
        };
      }

      return null;
    } catch (error) {
      console.error('Exception fetching cashier transaction:', error);
      return null;
    }
  }

  async getCashierTransactionByCode(code: string): Promise<CashierTransaction | null> {
    try {
      const result = await databaseService.query<CashierTransaction>('cashier_transaction', {
        where: { transaction_code: code }
      });

      if (result && result.length > 0) {
        return {
          ...result[0],
          products: typeof result[0].products === 'string' ? JSON.parse(result[0].products) : result[0].products
        };
      }

      return null;
    } catch (error) {
      console.error('Exception fetching cashier transaction by code:', error);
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
      const where: Record<string, any> = {};

      if (filters?.payment_method) {
        where.payment_method = filters.payment_method;
      }

      if (filters?.date_from) {
        where.created_at = { gte: this.toStartOfDay(filters.date_from) };
      }

      if (filters?.date_to) {
        if (where.created_at) {
          where.created_at.lte = this.toEndOfDay(filters.date_to);
        } else {
          where.created_at = { lte: this.toEndOfDay(filters.date_to) };
        }
      }

      const result = await databaseService.query<CashierTransaction>('cashier_transaction', {
        where: Object.keys(where).length > 0 ? where : undefined,
        orderBy: { column: 'created_at', direction: 'desc' },
        limit,
        offset,
      });

      const countResult = await databaseService.query<CashierTransaction>('cashier_transaction', {
        where: Object.keys(where).length > 0 ? where : undefined,
      });

      const count = countResult.length || 0;

      const data = result.map((row: any) => ({
        ...row,
        products: typeof row.products === 'string' ? JSON.parse(row.products) : row.products
      }));

      return { data: data as CashierTransaction[], count };
    } catch (error) {
      console.error('Exception fetching cashier transactions:', error);
      return { data: [], count: 0 };
    }
  }

  async updateCashierTransaction(
    id: string,
    updates: Partial<CashierTransactionInsert>
  ): Promise<CashierTransaction | null> {
    try {
      const result = await databaseService.update('cashier_transaction', id, updates);

      if (result) {
        return {
          ...result,
          products: typeof result.products === 'string' ? JSON.parse(result.products) : result.products
        } as CashierTransaction;
      }

      return null;
    } catch (error) {
      console.error('Exception updating cashier transaction:', error);
      return null;
    }
  }

  async deleteCashierTransaction(id: string): Promise<boolean> {
    try {
      await databaseService.delete('cashier_transaction', id);
      return true;
    } catch (error) {
      console.error('Exception deleting cashier transaction:', error);
      return false;
    }
  }

  async markReceiptPrinted(id: string): Promise<boolean> {
    try {
      await databaseService.update('cashier_transaction', id, { receipt_printed: true });
      return true;
    } catch (error) {
      console.error('Exception marking receipt as printed:', error);
      return false;
    }
  }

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
    try {
      const result = await databaseService.query<CashierTransaction>('cashier_transaction');

      if (!result || result.length === 0) {
        return null;
      }

      const fromTime = this.toStartOfDay(date_from).getTime();
      const toTime = this.toEndOfDay(date_to).getTime();

      const filtered = result.filter((row: any) => {
        const txTime = new Date(row.created_at).getTime();
        return txTime >= fromTime && txTime <= toTime;
      });

      if (filtered.length === 0) return null;

      const transactions = filtered.map((row: any) => ({
        ...row,
        products: typeof row.products === 'string' ? JSON.parse(row.products) : row.products
      })) as CashierTransaction[];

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

        const method = trx.payment_method || 'unknown';
        summary.by_payment_method[method] = (summary.by_payment_method[method] || 0) + trx.sub_total;
      });

      return summary;
    } catch (error) {
      console.error('Exception getting transaction summary:', error);
      return null;
    }
  }
}

export const cashierTransactionService = new CashierTransactionService();
