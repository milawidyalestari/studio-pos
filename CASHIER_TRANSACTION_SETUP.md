# Cashier Transaction System Setup

## Overview
Sistem cashier transaction untuk mencatat setiap transaksi penjualan di kasir dengan detail produk, pembayaran, dan informasi lainnya.

## Database Schema

### Table: `cashier_transaction`

```sql
CREATE TABLE cashier_transaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code VARCHAR(50) NOT NULL UNIQUE,
  products JSONB NOT NULL DEFAULT '[]'::jsonb,
  category VARCHAR(100),
  sub_total BIGINT NOT NULL DEFAULT 0,
  uang_diterima BIGINT NOT NULL DEFAULT 0,
  uang_kembalian BIGINT NOT NULL DEFAULT 0,
  ppn BIGINT DEFAULT 0,
  discount BIGINT DEFAULT 0,
  payment_method VARCHAR(50) NOT NULL,
  receipt_printed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  created_by UUID REFERENCES auth.users(id),
  account_id UUID REFERENCES public.accounts(id)
);
```

## Column Descriptions

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key, auto-generated |
| `transaction_code` | VARCHAR(50) | Unique transaction identifier (e.g., TRX-1234567890-1234) |
| `products` | JSONB | Array of products with details: `[{id, name, quantity, price, subtotal, category}]` |
| `category` | VARCHAR(100) | Transaction category (optional) |
| `sub_total` | BIGINT | Total amount in smallest currency unit |
| `uang_diterima` | BIGINT | Amount received from customer |
| `uang_kembalian` | BIGINT | Change amount |
| `ppn` | BIGINT | Tax/PPN amount |
| `discount` | BIGINT | Discount amount |
| `payment_method` | VARCHAR(50) | Payment method (cash, transfer, card, etc.) |
| `receipt_printed` | BOOLEAN | Flag indicating if receipt has been printed |
| `created_at` | TIMESTAMP | Transaction creation timestamp |
| `updated_at` | TIMESTAMP | Last update timestamp |
| `created_by` | UUID | User ID who created the transaction |
| `account_id` | UUID | Associated account ID |

## TypeScript Types

### CashierProduct
```typescript
interface CashierProduct {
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
```

### CashierTransaction
```typescript
interface CashierTransaction {
  id: string;
  transaction_code: string;
  products: CashierProduct[];
  category?: string;
  sub_total: number;
  uang_diterima: number;
  uang_kembalian: number;
  ppn: number;
  discount: number;
  payment_method: string;
  receipt_printed: boolean;
  created_at: string;
  updated_at: string;
  created_by?: string;
  account_id?: string;
}
```

## Services

### CashierTransactionService

Located at: `src/services/cashierTransactionService.ts`

#### Methods

**saveCashierTransaction(transaction: CashierTransactionInsert)**
- Saves a new cashier transaction to database
- Returns: `CashierTransaction | null`

**getCashierTransaction(id: string)**
- Fetches a single transaction by ID
- Returns: `CashierTransaction | null`

**getCashierTransactionByCode(code: string)**
- Fetches a transaction by transaction code
- Returns: `CashierTransaction | null`

**getCashierTransactions(limit, offset, filters)**
- Fetches multiple transactions with pagination and filtering
- Returns: `{ data: CashierTransaction[], count: number }`

**updateCashierTransaction(id: string, updates: Partial<CashierTransactionInsert>)**
- Updates an existing transaction
- Returns: `CashierTransaction | null`

**markReceiptPrinted(id: string)**
- Marks receipt as printed
- Returns: `boolean`

**getTransactionSummary(date_from: string, date_to: string)**
- Gets transaction summary for date range
- Returns: Summary object with totals by payment method

**deleteCashierTransaction(id: string)**
- Deletes a transaction
- Returns: `boolean`

## React Hook

### useCashierTransaction()

Located at: `src/hooks/use-cashier-transaction.ts`

#### Usage Example

```typescript
import { useCashierTransaction } from '@/hooks/use-cashier-transaction';

export function CashierPage() {
  const {
    loading,
    error,
    transactions,
    saveCashierTransaction,
    fetchCashierTransactions,
    markReceiptPrinted,
  } = useCashierTransaction();

  // Save transaction after payment
  const handlePayment = async (products, total, received, change, method) => {
    const result = await saveCashierTransaction(
      products,
      total,
      received,
      change,
      method,
      0, // ppn
      0  // discount
    );

    if (result) {
      console.log('Transaction saved:', result.transaction_code);
    }
  };

  // Fetch transactions
  const handleFetchTransactions = async () => {
    const result = await fetchCashierTransactions(50, 0, {
      payment_method: 'cash',
      date_from: '2025-01-01',
      date_to: '2025-01-31',
    });
    console.log('Transactions:', result.data);
  };

  return (
    <div>
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      {/* Your UI here */}
    </div>
  );
}
```

## Migration

The migration file is located at:
```
supabase/migrations/20250712000003_create_cashier_transaction_table.sql
```

To apply the migration:
```bash
supabase migration up
```

## Features

✅ Automatic transaction code generation  
✅ JSONB array storage for products  
✅ Payment method tracking  
✅ Tax and discount support  
✅ Receipt printing flag  
✅ User and account tracking  
✅ Automatic timestamp management  
✅ Row-level security (RLS) enabled  
✅ Indexed for performance  

## Integration with Cashier Page

To integrate with your cashier page:

1. Import the hook:
```typescript
import { useCashierTransaction } from '@/hooks/use-cashier-transaction';
```

2. Call the hook in your component:
```typescript
const { saveCashierTransaction } = useCashierTransaction();
```

3. After payment is completed, save the transaction:
```typescript
await saveCashierTransaction(
  cartItems,           // products array
  totalAmount,         // sub_total
  amountReceived,      // uang_diterima
  change,              // uang_kembalian
  paymentMethod,       // 'cash', 'transfer', etc.
  taxAmount,           // ppn
  discountAmount       // discount
);
```

## Notes

- All monetary values are stored as BIGINT (in smallest currency unit, e.g., cents)
- Products are stored as JSONB for flexibility
- Transaction codes are auto-generated but can be customized
- Receipt printing status is tracked for audit purposes
- RLS policies ensure data security
