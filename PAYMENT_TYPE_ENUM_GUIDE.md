# Payment Type ENUM Implementation Guide

## Overview
Implementasi ENUM type untuk kolom `type` pada tabel `payment_types` untuk memastikan konsistensi data dan validasi di level database.

## ENUM Values
```sql
CREATE TYPE payment_type_category AS ENUM ('Digital', 'Card', 'Tunai');
```

### Kategori Pembayaran:
1. **Digital** - Pembayaran digital seperti QRIS, E-wallet (GoPay, OVO, Dana, dll)
2. **Card** - Pembayaran kartu (Debit Card, Credit Card)
3. **Tunai** - Pembayaran tunai (Cash)

## Database Migration

### Untuk PostgreSQL Lokal
Jalankan script berikut:
```bash
psql -U your_username -d your_database -f scripts/add-payment-type-enum.sql
```

Atau jalankan SQL langsung:
```sql
-- Create ENUM type
CREATE TYPE payment_type_category AS ENUM ('Digital', 'Card', 'Tunai');

-- Alter table to use ENUM
ALTER TABLE public.payment_types 
ALTER COLUMN type TYPE payment_type_category 
USING type::payment_type_category;
```

### Untuk Supabase
Migration file sudah dibuat di:
```
supabase/migrations/20250102000001_add_payment_type_enum.sql
```

Push migration ke Supabase:
```bash
npx supabase db push
```

Atau apply manual melalui Supabase Dashboard → SQL Editor.

## TypeScript Types

Interface TypeScript sudah diupdate di `src/hooks/usePaymentTypes.ts`:

```typescript
export type PaymentTypeCategory = 'Digital' | 'Card' | 'Tunai';

export interface PaymentType {
  id: string;
  code: string;
  type: PaymentTypeCategory;  // Now uses ENUM type
  payment_method: string;
  account_id?: string;
  created_at: string;
  updated_at: string;
}
```

## UI Implementation

Form field di `MasterData.tsx` sudah menggunakan select dengan opsi yang sesuai:

```typescript
{ 
  key: 'type', 
  label: 'Tipe', 
  type: 'select' as const, 
  required: true, 
  options: [
    { value: 'Digital', label: 'Digital' },
    { value: 'Card', label: 'Card' },
    { value: 'Tunai', label: 'Tunai' }
  ]
}
```

## Benefits

1. **Data Integrity** - Database akan menolak nilai yang tidak valid
2. **Type Safety** - TypeScript akan memberikan error jika menggunakan nilai yang salah
3. **Consistency** - Memastikan semua data menggunakan nilai yang sama
4. **Performance** - ENUM lebih efisien daripada VARCHAR untuk nilai yang terbatas
5. **Documentation** - Nilai yang valid terdokumentasi di level database

## Example Usage

### Menambah Payment Type Baru
```typescript
const newPaymentType = {
  code: 'QRIS001',
  type: 'Digital',  // Must be one of: 'Digital', 'Card', 'Tunai'
  payment_method: 'QRIS',
  account_id: 'some-uuid'
};

await databaseService.create('payment_types', newPaymentType);
```

### Query dengan Filter
```sql
-- Get all digital payment types
SELECT * FROM payment_types WHERE type = 'Digital';

-- Get all non-cash payment types
SELECT * FROM payment_types WHERE type != 'Tunai';
```

## Rollback (Jika Diperlukan)

Jika perlu rollback perubahan:

```sql
-- Convert back to VARCHAR
ALTER TABLE public.payment_types 
ALTER COLUMN type TYPE VARCHAR(50) 
USING type::text;

-- Drop the ENUM type
DROP TYPE payment_type_category;
```

## Testing

Setelah migration, test dengan:

1. **Valid Insert**:
```sql
INSERT INTO payment_types (code, type, payment_method) 
VALUES ('TEST001', 'Digital', 'QRIS');
```

2. **Invalid Insert (Should Fail)**:
```sql
INSERT INTO payment_types (code, type, payment_method) 
VALUES ('TEST002', 'Invalid', 'Test');
-- Error: invalid input value for enum payment_type_category: "Invalid"
```

## Notes

- Pastikan semua data existing sudah menggunakan salah satu dari 3 nilai ENUM sebelum migration
- Jika ada data dengan nilai lain, migration akan gagal
- Update aplikasi untuk menggunakan nilai ENUM yang baru sebelum deploy ke production
