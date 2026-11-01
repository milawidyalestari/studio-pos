# Cashier Payment Type Integration Guide

## Overview
Integrasi ENUM `payment_type_category` pada halaman Kasir untuk menampilkan kembalian hanya untuk pembayaran dengan tipe **'Tunai'**.

## Changes Made

### 1. Import Payment Types Hook
```typescript
import { usePaymentTypes } from "@/hooks/usePaymentTypes";
```

### 2. Fetch Payment Types Data
```typescript
// Get payment types from database
const { data: paymentTypes = [], isLoading: isLoadingPaymentTypes } = usePaymentTypes();

// Filter only active payment types
const activePaymentTypes = paymentTypes || [];
```

### 3. Update Payment Method Selection
Dropdown sekarang menampilkan:
- **Tipe** (Digital/Card/Tunai) 
- **Payment Method** (QRIS, Transfer, Cash, dll)

```typescript
<SelectContent>
  {activePaymentTypes.map((paymentType: any) => (
    <SelectItem 
      key={paymentType.id} 
      value={paymentType.id}
      data-type={paymentType.type}
    >
      {paymentType.type} - {paymentType.payment_method}
    </SelectItem>
  ))}
</SelectContent>
```

### 4. Conditional Change Display
Kembalian **hanya ditampilkan** jika tipe pembayaran = **'Tunai'**:

```typescript
{(() => {
  // Find selected payment type
  const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
  const isTunai = selectedPaymentType?.type === 'Tunai';
  
  // Show change calculation only for 'Tunai' type
  if (isTunai && cashReceived) {
    const total = calculateTotal();
    const received = parseFloat(cashReceived || '0');
    const change = received - total;
    return (
      <div className="text-sm">
        <div className={change < 0 ? 'text-red-600' : 'text-green-600'}>
          {change < 0 ? (
            <>Kurang: {formatCurrency(Math.abs(change))}</>
          ) : (
            <>Kembalian: {formatCurrency(change)}</>
          )}
        </div>
      </div>
    );
  }
  return null;
})()}
```

### 5. Update Transaction Validation
Validasi uang diterima **hanya untuk tipe 'Tunai'**:

```typescript
// Find selected payment type
const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
const isTunai = selectedPaymentType?.type === 'Tunai';

// Jika pembayaran tunai, pastikan uang diterima mencukupi
if (isTunai) {
  const total = calculateTotal();
  const received = parseFloat(cashReceived || '0');
  if (isNaN(received) || received <= 0) {
    alert('Masukkan jumlah uang tunai yang diterima.');
    return;
  }
  if (received < total) {
    const shortage = total - received;
    alert(`Uang diterima kurang: ${formatCurrency(shortage)}`);
    return;
  }
}
```

## User Experience Flow

### Scenario 1: Pembayaran Tunai (Cash)
1. User memilih metode pembayaran: **"Tunai - Cash"**
2. Input "Uang Diterima" muncul
3. User memasukkan jumlah uang: **Rp 100.000**
4. **Kembalian otomatis dihitung dan ditampilkan**: "Kembalian: Rp 15.000"
5. Jika uang kurang, tampil: "Kurang: Rp 5.000" (warna merah)

### Scenario 2: Pembayaran Digital (QRIS/E-wallet)
1. User memilih metode pembayaran: **"Digital - QRIS"**
2. Input "Jumlah Pembayaran" muncul
3. User memasukkan jumlah: **Rp 85.000**
4. **Tidak ada kembalian yang ditampilkan** (karena bukan tunai)
5. User klik "Bayar" → Transaksi selesai

### Scenario 3: Pembayaran Card
1. User memilih metode pembayaran: **"Card - Debit Card"**
2. Input "Jumlah Pembayaran" muncul
3. User memasukkan jumlah: **Rp 85.000**
4. **Tidak ada kembalian yang ditampilkan** (karena bukan tunai)
5. User klik "Bayar" → Transaksi selesai

## Benefits

✅ **Smart Change Calculation** - Kembalian hanya dihitung untuk pembayaran tunai
✅ **Better UX** - User tidak bingung dengan kembalian pada pembayaran non-tunai
✅ **Type Safety** - Menggunakan ENUM dari database
✅ **Flexible** - Mudah menambah tipe pembayaran baru
✅ **Consistent** - Sesuai dengan standar akuntansi

## Database Requirements

Pastikan tabel `payment_types` sudah memiliki ENUM type:

```sql
-- Check if ENUM exists
SELECT typname, enumlabel 
FROM pg_type t 
JOIN pg_enum e ON t.oid = e.enumtypid 
WHERE typname = 'payment_type_category';

-- Expected output:
-- payment_type_category | Digital
-- payment_type_category | Card
-- payment_type_category | Tunai
```

## Testing Checklist

- [ ] Pilih pembayaran "Tunai" → Kembalian muncul
- [ ] Pilih pembayaran "Digital" → Kembalian tidak muncul
- [ ] Pilih pembayaran "Card" → Kembalian tidak muncul
- [ ] Input uang tunai kurang → Error message muncul
- [ ] Input uang tunai cukup → Kembalian dihitung dengan benar
- [ ] Transaksi berhasil → Alert menampilkan tipe pembayaran yang benar
- [ ] Reset form → Payment method kembali ke empty

## Future Enhancements

1. **Auto-fill jumlah pembayaran** untuk non-tunai dengan total transaksi
2. **Payment method icons** untuk visual yang lebih baik
3. **Payment history** untuk tracking metode pembayaran yang sering digunakan
4. **Quick select** untuk metode pembayaran favorit
