import { useState, useCallback } from 'react';
import { CashierTransaction, CashierTransactionInsert, CashierProduct } from '../types/cashierTransaction';
import { cashierTransactionService } from '../services/cashierTransactionService';

/**
 * Hook for managing cashier transactions
 */
export const useCashierTransaction = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<CashierTransaction[]>([]);

  /**
   * Save a new cashier transaction
   */
  const saveCashierTransaction = useCallback(
    async (
      products: CashierProduct[],
      subTotal: number,
      uangDiterima: number,
      uangKembalian: number,
      paymentMethod: string,
      ppn: number = 0,
      discount: number = 0,
      category?: string
    ): Promise<CashierTransaction | null> => {
      setLoading(true);
      setError(null);

      try {
        const transactionCode = await cashierTransactionService.generateTransactionCode();
        
        const transaction: CashierTransactionInsert = {
          transaction_code: transactionCode,
          products,
          category,
          sub_total: subTotal,
          uang_diterima: uangDiterima,
          uang_kembalian: uangKembalian,
          ppn,
          discount,
          payment_method: paymentMethod,
          receipt_printed: false,
        };

        const result = await cashierTransactionService.saveCashierTransaction(transaction);
        
        if (!result) {
          setError('Failed to save cashier transaction');
          return null;
        }

        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * Fetch cashier transactions
   */
  const fetchCashierTransactions = useCallback(
    async (
      limit: number = 50,
      offset: number = 0,
      filters?: {
        payment_method?: string;
        date_from?: string;
        date_to?: string;
      }
    ) => {
      setLoading(true);
      setError(null);

      try {
        const result = await cashierTransactionService.getCashierTransactions(
          limit,
          offset,
          filters
        );
        setTransactions(result.data);
        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        return { data: [], count: 0 };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * Get single cashier transaction
   */
  const getCashierTransaction = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await cashierTransactionService.getCashierTransaction(id);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Mark receipt as printed
   */
  const markReceiptPrinted = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);

    try {
      const result = await cashierTransactionService.markReceiptPrinted(id);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Get transaction summary
   */
  const getTransactionSummary = useCallback(
    async (date_from: string, date_to: string) => {
      setLoading(true);
      setError(null);

      try {
        const result = await cashierTransactionService.getTransactionSummary(
          date_from,
          date_to
        );
        return result;
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return {
    loading,
    error,
    transactions,
    saveCashierTransaction,
    fetchCashierTransactions,
    getCashierTransaction,
    markReceiptPrinted,
    getTransactionSummary,
  };
};
