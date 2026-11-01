import { useMemo } from 'react';
import { useOrders } from './useOrders';
import { usePaymentTypes } from './usePaymentTypes';
import { useExpenses, Expense } from './useExpenses';
import { cashierTransactionElectronService } from '@/services/cashierTransactionElectronService';
import { useQuery } from '@tanstack/react-query';
import { isSameDay, isToday, isThisWeek, isThisMonth, isThisYear } from 'date-fns';

/**
 * Unified transaction data structure
 * Menggabungkan data dari orders dan cashier transactions
 */
export interface UnifiedTransaction {
  id: string;
  type: 'order' | 'cashier' | 'expense'; // Sumber data
  transaction_code: string;
  customer_name?: string;
  amount: number; // Total amount / sub_total
  date: Date;
  payment_method?: string;
  products: Array<{
    name: string;
    quantity: number;
    price: number;
    subTotal: number; // Actual sub_total from database for accurate revenue calculation
  }>;
  discount?: number;
  tax?: number;
  status?: string;
}

/**
 * Dashboard unified data
 * Menggabungkan statistik dari kedua sumber
 */
export interface DashboardUnifiedData {
  totalRevenue: number;
  totalExpenses: number;
  netRevenue: number;
  totalTransactions: number;
  transactionsByPaymentMethod: Record<string, number>;
  topProducts: Array<{
    name: string;
    quantity: number;
    revenue: number;
  }>;
  recentTransactions: UnifiedTransaction[];
  dailyRevenue: Array<{
    date: string;
    revenue: number;
    transactionCount: number;
  }>;
  monthlyRevenue: Array<{
    month: string;
    revenue: number;
    transactionCount: number;
  }>;
}

/**
 * Hook untuk mengambil dan menggabungkan data dashboard dari dua sumber
 * - Orders (dari tabel orders)
 * - Cashier Transactions (dari tabel cashier_transaction)
 */
export const useDashboardUnifiedData = (
  dateRange?: 'today' | 'week' | 'month' | 'year' | 'all' | 'custom',
  selectedDate?: Date,
  selectedEndDate?: Date
) => {
  // Disable auto-refresh polling - Finance page handles refresh via page reload every 10 minutes
  const { orders = [], isLoading: ordersLoading } = useOrders({ enableAutoRefresh: false });
  const { data: paymentTypes = [], isLoading: paymentTypesLoading } = usePaymentTypes();

  // Fetch cashier transactions - no polling, just fetch once
  const { data: cashierTransactions = [], isLoading: cashierLoading } = useQuery({
    queryKey: ['cashierTransactions', 'dashboard'],
    queryFn: async () => {
      try {
        const result = await cashierTransactionElectronService.getCashierTransactions(1000, 0);
        return result.data || [];
      } catch (error) {
        console.error('Error fetching cashier transactions:', error);
        return [];
      }
    },
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: true,
  });

  // Fetch expenses
  const { expenses = [], isLoading: expensesLoading } = useExpenses();

  // Proses dan gabungkan data
  const unifiedData = useMemo(() => {
    const transactions: UnifiedTransaction[] = [];

    // Create payment method mapping (UUID -> name)
    const paymentMethodMap = new Map<string, string>();
    paymentTypes.forEach(pt => {
      paymentMethodMap.set(pt.id, pt.payment_method);
    });

    // Helper function to get payment method name with normalization
    const getPaymentMethodName = (paymentMethodId?: string): string => {
      if (!paymentMethodId) return 'Cash';

      // Check if it's a UUID (36 characters with dashes)
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paymentMethodId);

      let methodName: string;

      if (isUUID) {
        // Map UUID to name from payment_types table
        methodName = paymentMethodMap.get(paymentMethodId) || 'Cash';
      } else {
        // It's already a string name
        methodName = paymentMethodId;

        // Check if it has old format "Type - Method" and extract just the method name
        if (methodName.includes(' - ')) {
          const parts = methodName.split(' - ');
          methodName = parts[parts.length - 1].trim(); // Take the last part (method name)
        }
      }

      // Normalize common variations to standard names
      const normalizedMethod = methodName.trim();

      // Map common variations to standard names
      const nameMapping: Record<string, string> = {
        'Tunai': 'Cash',
        'Cash (Tunai)': 'Cash',
        'Tunai (Cash)': 'Cash',
        'tunai': 'Cash',
        'cash': 'Cash',
        'CASH': 'Cash',
        'transfer': 'Transfer',
        'Transfer Bank': 'Transfer',
        'TRANSFER': 'Transfer',
        'qris': 'QRIS',
        'Qris': 'QRIS',
        'QRIS': 'QRIS',
      };

      return nameMapping[normalizedMethod] || normalizedMethod;
    };

    // Normalize orders data
    // Split each order into up to 2 separate transactions: DP and Pelunasan
    // This fixes two bugs:
    // 1. Wrong date: use dp_payment_date / pelunasan_payment_date instead of payment_update
    // 2. Wrong payment method: use dp_payment_type for DP and payment_type for pelunasan
    orders.forEach((order: any) => {
      const downPayment = Number(order.down_payment) || 0;
      const pelunasan = Number(order.pelunasan) || 0;

      // --- DP transaction ---
      if (downPayment > 0) {
        // Use dp_payment_date if available, fallback to payment_update (old data), then created_at
        const dpDate = order.dp_payment_date
          ? new Date(order.dp_payment_date)
          : order.payment_update
            ? new Date(order.payment_update)
            : new Date(order.created_at);

        if (shouldIncludeDate(dpDate, dateRange, selectedDate, selectedEndDate)) {
          // dp_payment_type is the method used for DP specifically
          // fallback to payment_type for old orders that don't have dp_payment_type yet
          const dpMethod = order.dp_payment_type
            ? getPaymentMethodName(order.dp_payment_type)
            : getPaymentMethodName(order.payment_type);

          transactions.push({
            id: `${order.id}-dp`,
            type: 'order',
            transaction_code: `${order.order_number} (DP)`,
            customer_name: order.customer_name || order.customer || '-',
            amount: downPayment,
            date: dpDate,
            payment_method: dpMethod,
            products: (order.order_items || []).map((item: Record<string, any>) => {
              const qty = Number(item.quantity) || 0;
              const subTotal = Number(item.sub_total) || 0;
              const unitPrice = qty > 0 ? subTotal / qty : 0;
              return {
                name: item.item_name,
                quantity: Math.round(qty),
                price: unitPrice,
                subTotal: subTotal,
              };
            }),
            discount: Number(order.discount) || 0,
            tax: Number((order as any).ppn) || 0,
            status: order.order_statuses?.name,
          });
        }
      }

      // --- Pelunasan transaction ---
      if (pelunasan > 0) {
        // Use pelunasan_payment_date if available, fallback to payment_update, then created_at
        const pelunasanDate = order.pelunasan_payment_date
          ? new Date(order.pelunasan_payment_date)
          : order.payment_update
            ? new Date(order.payment_update)
            : new Date(order.created_at);

        if (shouldIncludeDate(pelunasanDate, dateRange, selectedDate, selectedEndDate)) {
          // payment_type holds the pelunasan method (the last overwrite is always pelunasan)
          const pelunasanMethod = getPaymentMethodName(order.payment_type);
          const isFullyPaid = (downPayment + pelunasan) >= (Number(order.total_amount) || 0);
          const statusText = isFullyPaid ? 'Lunas' : 'DP';

          transactions.push({
            id: `${order.id}-pelunasan`,
            type: 'order',
            transaction_code: `${order.order_number} (${statusText})`,
            customer_name: order.customer_name || order.customer || '-',
            amount: pelunasan,
            date: pelunasanDate,
            payment_method: pelunasanMethod,
            products: (order.order_items || []).map((item: Record<string, any>) => {
              const qty = Number(item.quantity) || 0;
              const subTotal = Number(item.sub_total) || 0;
              const unitPrice = qty > 0 ? subTotal / qty : 0;
              return {
                name: item.item_name,
                quantity: Math.round(qty),
                price: unitPrice,
                subTotal: subTotal,
              };
            }),
            discount: Number(order.discount) || 0,
            tax: Number((order as any).ppn) || 0,
            status: order.order_statuses?.name,
          });
        }
      }

      // --- Order with no payments yet (skip) ---
      // Orders with zero DP and zero pelunasan are not counted in financials
    });

    // Normalize cashier transactions data
    cashierTransactions.forEach((transaction: Record<string, any>) => {
      const txDate = new Date(transaction.created_at);

      // Apply date range filter
      if (!shouldIncludeDate(txDate, dateRange, selectedDate, selectedEndDate)) {
        return;
      }

      transactions.push({
        id: transaction.id,
        type: 'cashier',
        transaction_code: transaction.transaction_code,
        customer_name: transaction.customer_name || transaction.customer || 'Umum',
        amount: Number(transaction.sub_total) || 0,
        date: txDate,
        payment_method: getPaymentMethodName(transaction.payment_method),
        products: (transaction.products || []).map((product: Record<string, any>) => {
          const qty = Math.round(Number(product.quantity) || 0);
          const price = Number(product.price) || 0;
          return {
            name: product.name,
            quantity: qty,
            price: price,
            subTotal: price * qty, // Calculate sub_total for cashier items
          };
        }),
        discount: Number(transaction.discount) || 0,
        tax: Number(transaction.ppn) || 0,
      });
    });

    // Normalize expenses data
    expenses.forEach((expense: Expense) => {
      // Use created_at if available to include time, otherwise fallback to expense_date
      const expenseDate = expense.created_at ? new Date(expense.created_at) : new Date(expense.expense_date);

      // Apply date range filter
      if (!shouldIncludeDate(expenseDate, dateRange, selectedDate, selectedEndDate)) {
        return;
      }

      transactions.push({
        id: expense.id,
        type: 'expense',
        transaction_code: expense.expense_code,
        customer_name: '-',
        amount: Number(expense.amount) || 0,
        date: expenseDate,
        payment_method: expense.payment_method || 'Cash',
        products: [{
          name: expense.category,
          quantity: 1,
          price: Number(expense.amount) || 0,
          subTotal: Number(expense.amount) || 0,
        }],
        status: expense.description || expense.category,
      });
    });

    // Sort by date descending
    transactions.sort((a, b) => b.date.getTime() - a.date.getTime());

    return transactions;
  }, [orders, cashierTransactions, expenses, dateRange, selectedDate, selectedEndDate, paymentTypes]);

  // Calculate aggregated statistics
  const statistics = useMemo(() => {
    const stats: DashboardUnifiedData = {
      totalRevenue: 0,
      totalExpenses: 0,
      netRevenue: 0,
      totalTransactions: 0,
      transactionsByPaymentMethod: {},
      topProducts: [],
      recentTransactions: unifiedData.slice(0, 10),
      dailyRevenue: [],
      monthlyRevenue: [],
    };

    // Calculate total revenue (income only) and expenses separately
    unifiedData.forEach(tx => {
      if (tx.type === 'expense') {
        // Count expenses separately
        stats.totalExpenses += tx.amount;
      } else {
        // Only count orders and cashier transactions as revenue
        stats.totalRevenue += tx.amount;
      }
      stats.totalTransactions += 1;

      // Count by payment method (for income only)
      if (tx.type !== 'expense') {
        const method = tx.payment_method || 'Unknown';
        stats.transactionsByPaymentMethod[method] = (stats.transactionsByPaymentMethod[method] || 0) + 1;
      }
    });

    // Calculate net revenue (income - expenses)
    stats.netRevenue = stats.totalRevenue - stats.totalExpenses;

    // Calculate top products using actual subTotal for accurate revenue
    const productMap = new Map<string, { quantity: number; revenue: number }>();
    unifiedData.forEach(tx => {
      tx.products.forEach(product => {
        const existing = productMap.get(product.name) || { quantity: 0, revenue: 0 };
        productMap.set(product.name, {
          quantity: existing.quantity + product.quantity,
          revenue: existing.revenue + product.subTotal, // Use actual sub_total instead of recalculating
        });
      });
    });

    stats.topProducts = Array.from(productMap.entries())
      .map(([name, data]) => ({
        name,
        quantity: data.quantity,
        revenue: data.revenue,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Calculate daily revenue using local date (not UTC)
    const dailyMap = new Map<string, { revenue: number; count: number }>();
    unifiedData.forEach(tx => {
      // Use local date to avoid timezone issues
      // toISOString() converts to UTC which causes date to shift for GMT+8 timezone
      const year = tx.date.getFullYear();
      const month = String(tx.date.getMonth() + 1).padStart(2, '0');
      const day = String(tx.date.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${day}`;

      const existing = dailyMap.get(dateKey) || { revenue: 0, count: 0 };
      dailyMap.set(dateKey, {
        revenue: existing.revenue + tx.amount,
        count: existing.count + 1,
      });
    });

    stats.dailyRevenue = Array.from(dailyMap.entries())
      .map(([date, data]) => ({
        date,
        revenue: data.revenue,
        transactionCount: data.count,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Calculate monthly revenue using local date (not UTC)
    const monthlyMap = new Map<string, { revenue: number; count: number }>();
    unifiedData.forEach(tx => {
      // Use local date to avoid timezone issues
      const year = tx.date.getFullYear();
      const month = String(tx.date.getMonth() + 1).padStart(2, '0');
      const monthKey = `${year}-${month}`; // YYYY-MM

      const existing = monthlyMap.get(monthKey) || { revenue: 0, count: 0 };
      monthlyMap.set(monthKey, {
        revenue: existing.revenue + tx.amount,
        count: existing.count + 1,
      });
    });

    stats.monthlyRevenue = Array.from(monthlyMap.entries())
      .map(([month, data]) => ({
        month,
        revenue: data.revenue,
        transactionCount: data.count,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return stats;
  }, [unifiedData]);

  return {
    transactions: unifiedData,
    statistics,
    isLoading: ordersLoading || cashierLoading || paymentTypesLoading || expensesLoading,
  };
};

/**
 * Helper function untuk filter berdasarkan date range
 */
function shouldIncludeDate(date: Date, dateRange?: string, selectedDate?: Date, selectedEndDate?: Date): boolean {
  if (dateRange === 'custom') {
    if (selectedDate && selectedEndDate) {
      // Create bounds ignoring exact times by comparing midnight times
      const txTime = new Date(date).setHours(0, 0, 0, 0);
      const startTime = new Date(selectedDate).setHours(0, 0, 0, 0);
      const endTime = new Date(selectedEndDate).setHours(0, 0, 0, 0);
      return txTime >= startTime && txTime <= endTime;
    } else if (selectedDate) {
      return isSameDay(date, selectedDate);
    }
  }

  if (selectedDate && !selectedEndDate && dateRange !== 'custom') {
    return isSameDay(date, selectedDate);
  }

  if (!dateRange || dateRange === 'all') {
    return true;
  }

  switch (dateRange) {
    case 'today':
      return isToday(date);
    case 'week':
      return isThisWeek(date);
    case 'month':
      return isThisMonth(date);
    case 'year':
      return isThisYear(date);
    default:
      return true;
  }
}
