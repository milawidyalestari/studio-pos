# Cashier Transaction System - PostgreSQL Setup

## Overview
Sistem cashier transaction untuk mencatat setiap transaksi penjualan di kasir menggunakan PostgreSQL standalone (bukan Supabase).

## Database Setup

### 1. Create Database
```bash
createdb studio_pos
```

### 2. Run Migration
```bash
psql -U postgres -d studio_pos -f database/migrations/create_cashier_transaction_table.sql
```

Atau menggunakan psql interactive:
```bash
psql -U postgres -d studio_pos
\i database/migrations/create_cashier_transaction_table.sql
```

### 3. Verify Table Creation
```bash
psql -U postgres -d studio_pos
\dt cashier_transaction
\d cashier_transaction
```

## Environment Configuration

### .env File
```env
# PostgreSQL Connection
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=studio_pos
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_password
POSTGRES_CONNECTION_STRING=postgresql://postgres:your_password@localhost:5432/studio_pos
```

### .env.example
```env
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=studio_pos
POSTGRES_USER=postgres
POSTGRES_PASSWORD=
POSTGRES_CONNECTION_STRING=postgresql://postgres:password@localhost:5432/studio_pos
```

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
  created_by UUID,
  account_id UUID
);
```

## Service Usage

### Initialize Connection Pool

```typescript
import { cashierTransactionPostgresService } from '@/services/cashierTransactionPostgresService';

// In your app initialization (e.g., main.tsx or App.tsx)
const connectionString = process.env.POSTGRES_CONNECTION_STRING;
cashierTransactionPostgresService.initializePool(connectionString);
```

### Save Transaction

```typescript
import { cashierTransactionPostgresService } from '@/services/cashierTransactionPostgresService';
import { CashierTransactionInsert } from '@/types/cashierTransaction';

const transaction: CashierTransactionInsert = {
  transaction_code: 'TRX-1234567890-1234',
  products: [
    {
      id: '1',
      name: 'Kartu Nama 1 Sisi',
      quantity: 1,
      price: 95000,
      subtotal: 95000,
      category: 'Printing',
      description: 'Cetak Foto',
      ukuran: { panjang: '9', lebar: '5' }
    }
  ],
  category: 'Printing',
  sub_total: 95000,
  uang_diterima: 100000,
  uang_kembalian: 5000,
  ppn: 0,
  discount: 0,
  payment_method: 'cash',
  receipt_printed: false
};

const result = await cashierTransactionPostgresService.saveCashierTransaction(transaction);
if (result) {
  console.log('Transaction saved:', result.id);
}
```

### Fetch Transactions

```typescript
// Get all transactions with pagination
const result = await cashierTransactionPostgresService.getCashierTransactions(
  50,  // limit
  0,   // offset
  {
    payment_method: 'cash',
    date_from: '2025-01-01T00:00:00Z',
    date_to: '2025-01-31T23:59:59Z'
  }
);

console.log('Total transactions:', result.count);
console.log('Transactions:', result.data);
```

### Get Transaction Summary

```typescript
const summary = await cashierTransactionPostgresService.getTransactionSummary(
  '2025-01-01T00:00:00Z',
  '2025-01-31T23:59:59Z'
);

console.log('Total transactions:', summary?.total_transactions);
console.log('Total amount:', summary?.total_amount);
console.log('By payment method:', summary?.by_payment_method);
```

### Mark Receipt as Printed

```typescript
const success = await cashierTransactionPostgresService.markReceiptPrinted(transactionId);
if (success) {
  console.log('Receipt marked as printed');
}
```

## Integration with Cashier Page

### Example Implementation

```typescript
import { useState } from 'react';
import { cashierTransactionPostgresService } from '@/services/cashierTransactionPostgresService';
import { CashierProduct } from '@/types/cashierTransaction';

export function CashierPage() {
  const [loading, setLoading] = useState(false);
  const [cartItems, setCartItems] = useState<CashierProduct[]>([]);

  const handlePayment = async (
    totalAmount: number,
    amountReceived: number,
    paymentMethod: string
  ) => {
    setLoading(true);
    try {
      const change = amountReceived - totalAmount;

      const result = await cashierTransactionPostgresService.saveCashierTransaction({
        transaction_code: await cashierTransactionPostgresService.generateTransactionCode(),
        products: cartItems,
        category: 'Retail',
        sub_total: totalAmount,
        uang_diterima: amountReceived,
        uang_kembalian: change,
        ppn: 0,
        discount: 0,
        payment_method: paymentMethod,
        receipt_printed: false
      });

      if (result) {
        console.log('Transaction saved:', result.transaction_code);
        // Clear cart, print receipt, etc.
        setCartItems([]);
      }
    } catch (error) {
      console.error('Payment error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {/* Your cashier UI */}
      <button onClick={() => handlePayment(100000, 100000, 'cash')} disabled={loading}>
        {loading ? 'Processing...' : 'Complete Payment'}
      </button>
    </div>
  );
}
```

## Backup & Restore

### Backup Database
```bash
pg_dump -U postgres studio_pos > backup_studio_pos.sql
```

### Restore Database
```bash
psql -U postgres -d studio_pos < backup_studio_pos.sql
```

## Troubleshooting

### Connection Issues
```bash
# Test connection
psql -U postgres -h localhost -d studio_pos -c "SELECT 1"

# Check PostgreSQL service
sudo systemctl status postgresql  # Linux
brew services list               # macOS
```

### Table Not Found
```bash
# List all tables
psql -U postgres -d studio_pos -c "\dt"

# Check table structure
psql -U postgres -d studio_pos -c "\d cashier_transaction"
```

### UUID Extension
If you get UUID errors, enable the extension:
```bash
psql -U postgres -d studio_pos -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";"
```

## Performance Optimization

### Add More Indexes (Optional)
```sql
-- For faster searches by date range
CREATE INDEX idx_cashier_transaction_created_at_range 
ON cashier_transaction(created_at DESC);

-- For faster searches by payment method and date
CREATE INDEX idx_cashier_transaction_payment_date 
ON cashier_transaction(payment_method, created_at DESC);
```

### Connection Pool Settings
Adjust in `cashierTransactionPostgresService.ts`:
```typescript
this.pool = new Pool({
  connectionString,
  max: 20,              // Maximum connections
  idleTimeoutMillis: 30000,  // Idle timeout
  connectionTimeoutMillis: 2000,  // Connection timeout
});
```

## Files Reference

- **Migration**: `database/migrations/create_cashier_transaction_table.sql`
- **Service**: `src/services/cashierTransactionPostgresService.ts`
- **Types**: `src/types/cashierTransaction.ts`
- **Hook**: `src/hooks/use-cashier-transaction.ts`
- **Documentation**: `CASHIER_TRANSACTION_POSTGRES_SETUP.md`

## Next Steps

1. ✅ Create PostgreSQL database
2. ✅ Run migration
3. ✅ Configure environment variables
4. ✅ Initialize connection pool in app
5. ✅ Integrate with cashier page
6. ✅ Test transaction saving
7. ✅ Implement receipt printing
8. ✅ Add transaction reporting
