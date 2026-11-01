# Integrasi Halaman Kasir ke Halaman Keuangan

## Overview

Dokumen ini menjelaskan bagaimana transaksi pendapatan dari halaman **Kasir** otomatis muncul di halaman **Keuangan (Finance)**.

## Arsitektur Integrasi

### Alur Data

```
┌─────────────────┐
│  Halaman Kasir  │
│  (Cashier.tsx)  │
└────────┬────────┘
         │
         │ createTransaction()
         ▼
┌─────────────────────────────┐
│  useTransactionMaster Hook  │
│  (Shared Data Layer)        │
└────────┬────────────────────┘
         │
         │ INSERT
         ▼
┌─────────────────────────────┐
│  Database                   │
│  transaction_master table   │
└────────┬────────────────────┘
         │
         │ SELECT (Auto-refresh)
         ▼
┌─────────────────────────────┐
│  useTransactionMaster Hook  │
│  (Shared Data Layer)        │
└────────┬────────────────────┘
         │
         │ transactions[]
         ▼
┌─────────────────┐
│ Halaman Finance │
│  (Finance.tsx)  │
└─────────────────┘
```

## Implementasi Teknis

### 1. Shared Hook: useTransactionMaster

Kedua halaman menggunakan hook yang sama untuk akses data:

**Cashier.tsx:**
```typescript
const { createTransaction } = useTransactionMaster();
```

**Finance.tsx:**
```typescript
const { transactions = [], isLoading, error, refetch, createTransaction } = useTransactionMaster({ 
  enableAutoRefresh: false,
  refreshInterval: 60000
});
```

### 2. Penyimpanan di Kasir

Ketika transaksi selesai di kasir:

```typescript
const transactionData = {
  transaction_type: 'income',
  description: `Penjualan Kasir: ${itemsDescription}`,
  amount: total,
  currency: 'IDR',
  payment_method: paymentMethodName,
  transaction_date: new Date().toISOString().split('T')[0],
  status: 'completed',
  priority: 'normal',
  notes: JSON.stringify({ /* detail transaksi */ })
};

await createTransaction(transactionData);
```

### 3. Tampilan di Finance

Data otomatis muncul di halaman Finance dalam beberapa section:

#### A. Dashboard Cards (Summary)
```typescript
const getFilteredData = useCallback(() => {
  const salesTransactions = filteredTransactions.filter(t => t.transaction_type === 'income');
  const totalSales = salesTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
  
  return {
    totalSales,
    totalExpenses,
    netProfit,
    salesTransactions: salesTransactions.length
  };
}, [transactions, dateRange]);
```

#### B. Recent Transactions List
```typescript
const recentTransactions = useMemo(() => {
  return transactions
    .sort((a, b) => new Date(b.transaction_date) - new Date(a.transaction_date))
    .slice(0, 10)
    .map(transaction => ({
      id: transaction.transaction_code,
      date: transaction.transaction_date,
      customer: transaction.description,
      amount: transaction.amount,
      type: transaction.transaction_type,
      status: transaction.status
    }));
}, [transactions]);
```

#### C. Sales Chart (7 Days)
```typescript
const salesData = useMemo(() => {
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return date.toISOString().split('T')[0];
  }).reverse();
  
  return last7Days.map(date => {
    const dayTransactions = transactions.filter(t => 
      new Date(t.transaction_date).toISOString().split('T')[0] === date
    );
    
    const revenue = dayTransactions
      .filter(t => t.transaction_type === 'income')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
    
    return { date, revenue, expenses, profit };
  });
}, [transactions]);
```

## Fitur yang Tersedia di Halaman Finance

### 1. Dashboard Overview

**Metrics Cards:**
- 💰 **Total Penjualan** - Sum semua transaksi income (termasuk dari kasir)
- 📉 **Total Pengeluaran** - Sum semua transaksi expense
- 📊 **Laba Bersih** - Penjualan - Pengeluaran
- 📈 **Jumlah Transaksi** - Count transaksi penjualan

**Filter Periode:**
- Hari Ini
- Minggu Ini
- Bulan Ini
- Tahun Ini
- Semua Waktu

### 2. Recent Transactions

Menampilkan 10 transaksi terbaru, termasuk:
- Kode Transaksi (TRX-YYYYMMDD-XXXX)
- Tanggal
- Deskripsi (dari kasir: "Penjualan Kasir: [items]")
- Jumlah
- Status (completed)
- Tipe (income/expense)

### 3. Sales Chart

Grafik penjualan 7 hari terakhir yang menampilkan:
- Revenue (termasuk dari kasir)
- Expenses
- Profit

### 4. Filter & Search

- Filter berdasarkan tanggal
- Filter berdasarkan tipe transaksi
- Filter berdasarkan status
- Search berdasarkan deskripsi

## Contoh Tampilan Data Kasir di Finance

### Skenario: Penjualan di Kasir

**Input di Kasir:**
```
Items:
- Mug Printing (2x @ Rp 50.000) = Rp 100.000
- Kaos Custom (1x @ Rp 75.000) = Rp 75.000

Subtotal: Rp 175.000
Diskon: Rp 10.000 (10%)
PPN: Rp 18.150 (11%)
Total: Rp 183.150

Payment: Tunai - Cash
Uang Diterima: Rp 200.000
Kembalian: Rp 16.850
```

**Tampilan di Finance:**

#### Dashboard Cards:
```
┌─────────────────────────┐
│ 💰 Total Penjualan      │
│    Rp 183.150           │
│    +1 transaksi         │
└─────────────────────────┘
```

#### Recent Transactions:
```
┌──────────────────────────────────────────────────────────────┐
│ TRX-20250103-0001 | 03/01/2025                               │
│ Penjualan Kasir: Mug Printing (2x @ Rp 50.000), Kaos...     │
│ Rp 183.150 | Tunai - Cash | ✓ Completed                     │
└──────────────────────────────────────────────────────────────┘
```

#### Sales Chart:
```
Revenue (03/01): Rp 183.150 ↑
```

## Refresh & Real-time Update

### Auto-refresh (Optional)

Finance page dapat dikonfigurasi untuk auto-refresh:

```typescript
const { transactions } = useTransactionMaster({ 
  enableAutoRefresh: true,    // Enable auto-refresh
  refreshInterval: 30000      // Refresh setiap 30 detik
});
```

### Manual Refresh

User dapat manual refresh dengan:
- Klik tombol refresh
- Ganti filter tanggal
- Ganti tab

### Optimistic Updates

Hook `useTransactionMaster` menggunakan optimistic updates:
```typescript
// Setelah createTransaction, data langsung ditambahkan ke state
setTransactions(prev => [newTransaction, ...prev]);
```

## Keuntungan Integrasi

✅ **Real-time** - Data kasir langsung muncul di finance
✅ **Single Source of Truth** - Satu tabel database untuk semua transaksi
✅ **Consistent** - Menggunakan hook yang sama
✅ **Automatic** - Tidak perlu sinkronisasi manual
✅ **Scalable** - Mudah menambah fitur baru
✅ **Maintainable** - Code reuse dengan shared hook

## Testing Integrasi

### Test Case 1: Transaksi Kasir Muncul di Finance

**Steps:**
1. Buka halaman Kasir
2. Tambahkan produk ke cart
3. Pilih metode pembayaran
4. Klik "Bayar"
5. Buka halaman Finance

**Expected Result:**
✓ Transaksi muncul di "Recent Transactions"
✓ Total Penjualan bertambah
✓ Chart revenue bertambah
✓ Status = "Completed"
✓ Tipe = "Income"

### Test Case 2: Filter Tanggal

**Steps:**
1. Lakukan transaksi di kasir hari ini
2. Buka Finance, pilih filter "Hari Ini"
3. Ganti filter ke "Minggu Ini"
4. Ganti filter ke "Bulan Ini"

**Expected Result:**
✓ Filter "Hari Ini" menampilkan transaksi
✓ Filter "Minggu Ini" menampilkan transaksi
✓ Filter "Bulan Ini" menampilkan transaksi
✓ Metrics cards update sesuai filter

### Test Case 3: Multiple Transactions

**Steps:**
1. Lakukan 5 transaksi berbeda di kasir
2. Buka halaman Finance

**Expected Result:**
✓ Semua 5 transaksi muncul di list
✓ Total penjualan = sum semua transaksi
✓ Chart menampilkan akumulasi revenue
✓ Transaksi terurut dari terbaru

### Test Case 4: Detail Transaksi

**Steps:**
1. Lakukan transaksi dengan diskon dan PPN
2. Buka Finance
3. Klik detail transaksi

**Expected Result:**
✓ Deskripsi menampilkan item yang dibeli
✓ Amount sesuai dengan total setelah diskon & PPN
✓ Payment method tercatat
✓ Notes berisi detail lengkap (JSON)

## Monitoring & Analytics

### Query untuk Monitoring

#### Total Penjualan Kasir Hari Ini
```sql
SELECT 
  COUNT(*) as total_transaksi,
  SUM(amount) as total_penjualan,
  AVG(amount) as rata_rata_transaksi
FROM transaction_master
WHERE transaction_type = 'income'
  AND transaction_date = CURRENT_DATE
  AND description LIKE 'Penjualan Kasir:%'
  AND status = 'completed';
```

#### Top Selling Items (dari notes)
```sql
SELECT 
  notes::json->'items' as items,
  COUNT(*) as frequency,
  SUM(amount) as total_revenue
FROM transaction_master
WHERE transaction_type = 'income'
  AND description LIKE 'Penjualan Kasir:%'
  AND transaction_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY notes::json->'items'
ORDER BY total_revenue DESC
LIMIT 10;
```

#### Payment Method Distribution
```sql
SELECT 
  payment_method,
  COUNT(*) as jumlah_transaksi,
  SUM(amount) as total_amount,
  ROUND(AVG(amount), 2) as rata_rata
FROM transaction_master
WHERE transaction_type = 'income'
  AND description LIKE 'Penjualan Kasir:%'
  AND transaction_date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY payment_method
ORDER BY total_amount DESC;
```

## Troubleshooting

### Issue: Transaksi Kasir Tidak Muncul di Finance

**Kemungkinan Penyebab:**
1. Filter tanggal tidak sesuai
2. Browser cache
3. Hook tidak refresh

**Solusi:**
```typescript
// Manual refresh di Finance
const handleRefresh = async () => {
  await refetch();
};
```

### Issue: Data Tidak Real-time

**Solusi:**
Enable auto-refresh di Finance.tsx:
```typescript
const { transactions } = useTransactionMaster({ 
  enableAutoRefresh: true,
  refreshInterval: 30000 // 30 detik
});
```

### Issue: Metrics Tidak Akurat

**Penyebab:** Filter atau calculation error

**Solusi:**
Cek logic di `getFilteredData()` dan pastikan:
- Filter tanggal benar
- Transaction type filter benar
- Amount calculation benar

## Best Practices

### 1. Consistent Data Format

Pastikan format data dari kasir konsisten:
```typescript
{
  transaction_type: 'income',  // Selalu 'income' untuk penjualan
  status: 'completed',         // Selalu 'completed' untuk kasir
  description: 'Penjualan Kasir: ...',  // Prefix konsisten
  currency: 'IDR'              // Selalu IDR
}
```

### 2. Error Handling

Selalu handle error di kedua sisi:
```typescript
// Di Kasir
try {
  await createTransaction(data);
} catch (error) {
  console.error('Error:', error);
  alert('Gagal menyimpan transaksi');
}

// Di Finance
if (error) {
  return <Alert>Error loading data: {error}</Alert>;
}
```

### 3. Performance Optimization

Gunakan `useMemo` untuk expensive calculations:
```typescript
const salesData = useMemo(() => {
  // Heavy calculation
  return processedData;
}, [transactions, dateRange]);
```

### 4. User Feedback

Berikan feedback visual:
- Loading state saat fetch data
- Success message setelah transaksi
- Error message jika gagal

## Future Enhancements

1. **Real-time Notifications** - Push notification saat ada transaksi baru
2. **Export Reports** - Export data finance ke Excel/PDF
3. **Advanced Analytics** - Dashboard analytics yang lebih detail
4. **Transaction Details Modal** - Modal untuk lihat detail lengkap transaksi
5. **Void/Refund** - Fitur pembatalan/refund transaksi kasir
6. **Cashier Performance** - Tracking performa per kasir

## Changelog

### Version 1.0.0 (2025-01-03)
- ✅ Integrasi otomatis Kasir → Finance via shared hook
- ✅ Real-time data sync
- ✅ Dashboard metrics include kasir transactions
- ✅ Recent transactions list
- ✅ Sales chart dengan data kasir
- ✅ Filter dan search functionality
- ✅ Optimistic updates untuk UX yang lebih baik

---

**Kesimpulan:** Integrasi Kasir ke Finance sudah berjalan otomatis melalui `useTransactionMaster` hook dan tabel `transaction_master`. Tidak diperlukan konfigurasi tambahan.
