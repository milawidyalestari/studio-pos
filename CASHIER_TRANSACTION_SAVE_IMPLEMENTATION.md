# Implementasi Penyimpanan Transaksi Kasir ke Database

## Overview

Dokumen ini menjelaskan implementasi penyimpanan data transaksi kasir ke tabel `transaction_master` ketika proses pembayaran selesai.

## Perubahan yang Dilakukan

### 1. Import Hook useTransactionMaster

```typescript
import { useTransactionMaster } from "@/hooks/useTransactionMaster";
```

### 2. Inisialisasi Hook

```typescript
const { createTransaction } = useTransactionMaster();
```

### 3. Modifikasi Fungsi handleCompleteTransaction

Menambahkan logika penyimpanan data ke database sebelum menampilkan summary:

```typescript
// Save transaction to database
try {
  // Build item description
  const itemsDescription = cart.map(item => 
    `${item.nama} (${item.qty}x @ ${formatCurrency(item.hargaJual)})`
  ).join(', ');

  // Prepare transaction data
  const transactionData = {
    transaction_type: 'income' as const,
    description: `Penjualan Kasir: ${itemsDescription}`,
    amount: total,
    currency: 'IDR',
    payment_method: paymentMethodName,
    transaction_date: new Date().toISOString().split('T')[0],
    status: 'completed' as const,
    priority: 'normal' as const,
    notes: JSON.stringify({
      items: cart.map(item => ({
        kode: item.kode,
        nama: item.nama,
        qty: item.qty,
        harga: item.hargaJual,
        total: item.manualTotal ?? (item.hargaJual * item.qty)
      })),
      subtotal: subtotal,
      discount: discount,
      ppn: ppn,
      total: total,
      payment_type: selectedPaymentType?.type,
      cash_received: isTunai ? parseCurrencyInput(cashReceived) : total,
      change: isTunai ? parseCurrencyInput(cashReceived) - total : 0
    })
  };

  const result = await createTransaction(transactionData);
  
  if (!result) {
    throw new Error('Gagal menyimpan transaksi ke database');
  }

  console.log('Transaction saved successfully:', result);
} catch (error) {
  console.error('Error saving transaction:', error);
  alert('Transaksi berhasil tetapi gagal menyimpan ke database. Silakan hubungi administrator.');
  // Continue to show summary even if save fails
}
```

## Data yang Disimpan ke Tabel transaction_master

### Kolom Utama

| Kolom | Nilai | Keterangan |
|-------|-------|------------|
| `transaction_code` | Auto-generated | Format: TRX-YYYYMMDD-XXXX |
| `transaction_type` | 'income' | Tipe transaksi penjualan |
| `description` | "Penjualan Kasir: [items]" | Deskripsi item yang dibeli |
| `amount` | Total pembayaran | Setelah diskon dan PPN |
| `currency` | 'IDR' | Mata uang Rupiah |
| `payment_method` | Nama metode pembayaran | Contoh: "Tunai - Cash" |
| `transaction_date` | Tanggal hari ini | Format: YYYY-MM-DD |
| `status` | 'completed' | Status transaksi selesai |
| `priority` | 'normal' | Prioritas normal |
| `notes` | JSON detail transaksi | Detail lengkap dalam format JSON |

### Detail di Kolom notes (JSON)

```json
{
  "items": [
    {
      "kode": "PRD-001",
      "nama": "Produk A",
      "qty": 2,
      "harga": 50000,
      "total": 100000
    }
  ],
  "subtotal": 100000,
  "discount": 10000,
  "ppn": 9900,
  "total": 99900,
  "payment_type": "Tunai",
  "cash_received": 100000,
  "change": 100
}
```

## Alur Proses

```
1. User menambahkan produk ke cart
   ↓
2. User memilih metode pembayaran
   ↓
3. User memasukkan jumlah uang (untuk tunai)
   ↓
4. User klik tombol "Bayar"
   ↓
5. Validasi data (keranjang, payment method, jumlah uang)
   ↓
6. Buka cash drawer
   ↓
7. SIMPAN KE DATABASE (transaction_master)
   ↓
8. Tampilkan summary transaksi
   ↓
9. Reset form
```

## Keuntungan Implementasi

✅ **Data Tersimpan** - Semua transaksi kasir tercatat di database
✅ **Audit Trail** - Riwayat transaksi lengkap dengan detail item
✅ **Reporting** - Data dapat digunakan untuk laporan penjualan
✅ **Error Handling** - Transaksi tetap berjalan meski gagal simpan
✅ **Detail Lengkap** - Menyimpan semua informasi termasuk diskon, PPN, kembalian
✅ **Terpisah dari Orders** - Tidak mengganggu tabel orders yang untuk halaman order

## Perbedaan dengan Tabel Orders

| Aspek | transaction_master | orders |
|-------|-------------------|--------|
| **Tujuan** | Transaksi kasir langsung | Order dengan proses workflow |
| **Status** | completed langsung | Bisa pending, processing, done |
| **Detail Item** | Disimpan di notes (JSON) | Disimpan di order_items (relasi) |
| **Customer** | Opsional | Biasanya ada customer_id |
| **Workflow** | Tidak ada | Ada status tracking |
| **Penggunaan** | Point of Sale (Kasir) | Order Management |

## Testing

### Test Case 1: Penjualan Tunai
```
Input:
- Produk: Mug Printing (2x @ Rp 50.000)
- Diskon: 10%
- PPN: Ya (11%)
- Payment: Tunai - Cash
- Uang Diterima: Rp 150.000

Expected Result:
✓ Data tersimpan ke transaction_master
✓ transaction_type = 'income'
✓ amount = Rp 99.900
✓ payment_method = "Tunai - Cash"
✓ status = 'completed'
✓ notes berisi detail items, discount, ppn, change
```

### Test Case 2: Penjualan Digital
```
Input:
- Produk: Kaos Custom (1x @ Rp 75.000)
- Diskon: Rp 5.000
- PPN: Tidak
- Payment: Digital - QRIS

Expected Result:
✓ Data tersimpan ke transaction_master
✓ amount = Rp 70.000
✓ payment_method = "Digital - QRIS"
✓ cash_received = total (tidak ada kembalian)
✓ change = 0
```

### Test Case 3: Error Handling
```
Scenario: Database error saat menyimpan

Expected Result:
✓ Alert muncul: "Transaksi berhasil tetapi gagal menyimpan ke database"
✓ Summary tetap ditampilkan
✓ Form tetap di-reset
✓ Error di-log ke console
```

## Monitoring & Troubleshooting

### Cek Transaksi yang Tersimpan

```sql
-- Lihat transaksi kasir hari ini
SELECT 
  transaction_code,
  description,
  amount,
  payment_method,
  status,
  created_at
FROM transaction_master
WHERE transaction_type = 'income'
  AND transaction_date = CURRENT_DATE
ORDER BY created_at DESC;
```

### Lihat Detail Transaksi

```sql
-- Lihat detail item dari notes
SELECT 
  transaction_code,
  description,
  amount,
  notes::json->'items' as items,
  notes::json->'subtotal' as subtotal,
  notes::json->'discount' as discount,
  notes::json->'ppn' as ppn,
  notes::json->'total' as total
FROM transaction_master
WHERE transaction_code = 'TRX-20250103-0001';
```

### Total Penjualan Hari Ini

```sql
-- Total penjualan kasir hari ini
SELECT 
  COUNT(*) as total_transaksi,
  SUM(amount) as total_penjualan,
  AVG(amount) as rata_rata_transaksi
FROM transaction_master
WHERE transaction_type = 'income'
  AND transaction_date = CURRENT_DATE
  AND status = 'completed';
```

## Future Enhancements

1. **Integrasi dengan Inventory** - Auto-deduct stok produk saat transaksi
2. **Print Receipt** - Generate dan print struk pembayaran
3. **Customer Tracking** - Tambah field customer_id untuk loyalty program
4. **Batch Closing** - Fitur tutup kasir dengan rekap harian
5. **Void Transaction** - Fitur pembatalan transaksi
6. **Refund** - Fitur pengembalian barang

## Changelog

### Version 1.0.0 (2025-01-03)
- ✅ Implementasi penyimpanan transaksi kasir ke transaction_master
- ✅ Detail item disimpan dalam format JSON di kolom notes
- ✅ Support untuk diskon, PPN, dan berbagai metode pembayaran
- ✅ Error handling untuk kegagalan penyimpanan database
- ✅ Auto-generate transaction code
- ✅ Logging untuk debugging

---

**Catatan:** Implementasi ini memisahkan transaksi kasir (transaction_master) dari order management (orders table) untuk menjaga kejelasan fungsi masing-masing tabel.
