/**
 * Cashier Transaction Types
 * Defines the structure for cashier transactions
 */

export interface CashierProduct {
  id: string;
  name: string;
  quantity: number;
  price: number; // unit price
  subtotal: number;
  category?: string;
  description?: string;
  ukuran?: {
    panjang?: string;
    lebar?: string;
  };
}

export interface CashierTransaction {
  id: string;
  transaction_code: string;
  products: CashierProduct[];
  category?: string;
  sub_total: number; // in cents/smallest unit
  uang_diterima: number; // money received
  uang_kembalian: number; // change
  ppn: number; // tax amount
  discount: number; // discount amount
  payment_method: string; // 'cash', 'transfer', 'card', etc.
  receipt_printed: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  account_id?: string;
  shift_id?: string;
}

export interface CashierTransactionInsert {
  transaction_code?: string; // Optional - backend will generate if not provided
  products: CashierProduct[];
  category?: string;
  sub_total: number;
  uang_diterima: number;
  uang_kembalian: number;
  ppn?: number;
  discount?: number;
  payment_method: string;
  receipt_printed?: boolean;
  created_by?: string;
  account_id?: string;
  shift_id?: string;
}

export interface CashierTransactionUpdate {
  transaction_code?: string;
  products?: CashierProduct[];
  category?: string;
  sub_total?: number;
  uang_diterima?: number;
  uang_kembalian?: number;
  ppn?: number;
  discount?: number;
  payment_method?: string;
  receipt_printed?: boolean;
  shift_id?: string;
}
