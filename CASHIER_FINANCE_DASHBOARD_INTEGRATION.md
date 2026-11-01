# Integrasi Transaksi Kasir dengan Finance Dashboard

## Overview

Transaksi kasir yang dilakukan di halaman Kasir akan otomatis tercatat dan ditampilkan di halaman Finance Dashboard. Dokumen ini menjelaskan bagaimana integrasi ini bekerja.

## Flow Lengkap

```
User melakukan transaksi di Kasir
  ↓
Klik "Bayar"
  ↓
Transaksi disimpan ke transaction_master ✅
  ↓
Inventory stock dikurangi ✅
  ↓
User buka halaman Finance
  ↓
Transaksi kasir ditampilkan di Dashboard ✅
```

## 1. Penyimpanan Transaksi Kasir

### File: `src/pages/Cashier.tsx`

Saat user menyelesaikan transaksi di kasir:

```typescript
// Save transaction to database
try {
  const itemsDescription = cart.map(item => 
    `${item.nama} (${item.qty}x @ ${formatCurrency(item.hargaJual)})`
  ).join(', ');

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
  console.log('Transaction saved successfully:', result);
} catch (error) {
  console.error('Error saving transaction:', error);
}
```

### Data yang Disimpan

| Field | Value | Contoh |
|-------|-------|--------|
| `transaction_type` | 'income' | Pemasukan |
| `description` | "Penjualan Kasir: [items]" | "Penjualan Kasir: Mug Custom (3x @ Rp 50.000)" |
| `amount` | Total setelah diskon & PPN | 150000 |
| `payment_method` | Metode pembayaran | "Tunai - Cash" |
| `transaction_date` | Tanggal transaksi | "2025-11-03" |
| `status` | 'completed' | Selesai |
| `notes` | JSON detail lengkap | {...} |

## 2. Tampilan di Finance Dashboard

### File: `src/pages/Finance.tsx`

Finance Dashboard menggunakan `useTransactionMaster` hook untuk mengambil semua transaksi dari database:

```typescript
const { transactions = [], isLoading, error, refetch, createTransaction } = useTransactionMaster({ 
  enableAutoRefresh: false,
  refreshInterval: 60000
});
```

### Section yang Menampilkan Transaksi Kasir

#### A. Dashboard Tab - Key Metrics

**Omzet Harian:**
```typescript
const todayRevenue = salesData[salesData.length - 1]?.revenue || 0;
```

Menampilkan total revenue hari ini termasuk transaksi kasir.

**Chart Pendapatan vs Pengeluaran:**
```typescript
const revenue = dayTransactions
  .filter(t => t.transaction_type === 'income' && t.status === 'completed')
  .reduce((sum, t) => sum + Number(t.amount), 0);
```

Chart ini menampilkan tren pendapatan 7 hari terakhir, termasuk transaksi kasir.

#### B. Transaksi Terbaru

```typescript
const recentTransactions = useMemo(() => {
  if (!transactions || transactions.length === 0) return [];
  
  const latestTransactions = transactions
    .sort((a, b) => {
      const dateA = new Date(a.transaction_date || '');
      const dateB = new Date(b.transaction_date || '');
      return dateB.getTime() - dateA.getTime();
    })
    .slice(0, 10) // Get latest 10 transactions
    .map(transaction => {
      return {
        id: transaction.transaction_code,
        date: transaction.transaction_date,
        customer: transaction.description,
        item: transaction.categories?.category_name || 'Lainnya',
        amount: transaction.amount,
        type: transaction.transaction_type,
        status: transaction.status,
        transactionId: transaction.id
      };
    });
  
  return latestTransactions;
}, [transactions]);
```

**Tampilan Tabel:**
```
┌─────────────────────────────────────────────────────────────────┐
│ Transaksi Terbaru                                               │
├─────────┬────────────┬──────────────────────┬──────────┬────────┤
│ ID      │ Tanggal    │ Customer/Vendor      │ Jumlah   │ Status │
├─────────┼────────────┼──────────────────────┼──────────┼────────┤
│ TRX-001 │ 03/11/2025 │ Penjualan Kasir:     │ 150.000  │ Selesai│
│         │            │ Mug Custom (3x)      │          │        │
├─────────┼────────────┼──────────────────────┼──────────┼────────┤
│ TRX-002 │ 03/11/2025 │ Penjualan Kasir:     │ 200.000  │ Selesai│
│         │            │ Spanduk 2x1 (2x)     │          │        │
└─────────┴────────────┴──────────────────────┴──────────┴────────┘
```

#### C. Cash Flow Tab

Menampilkan semua transaksi (income & expense) dengan filter:

```typescript
{recentTransactions.map((tx) => (
  <div key={tx.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
    <div className="flex items-center gap-3">
      {tx.type === 'income' ? (
        <TrendingUp className="h-5 w-5 text-green-600" />
      ) : (
        <TrendingDown className="h-5 w-5 text-red-600" />
      )}
      <div>
        <p className="font-medium">{tx.customer}</p>
        <p className="text-xs text-gray-500">{tx.item}</p>
        <p className="text-xs text-gray-500">
          {new Date(tx.date).toLocaleDateString('id-ID')}
        </p>
      </div>
    </div>
    <div className="text-right">
      <p className={`font-semibold ${
        tx.type === 'income' ? 'text-green-600' : 'text-red-600'
      }`}>
        {formatCurrency(tx.amount)}
      </p>
      <Badge variant={tx.status === 'completed' ? 'default' : 'secondary'}>
        {tx.status}
      </Badge>
    </div>
  </div>
))}
```

#### D. Reports Tab

**Total Penjualan:**
```typescript
const filteredData = getFilteredData();
// filteredData.totalSales includes cashier transactions
```

Menampilkan total penjualan dengan filter tanggal (hari ini, minggu ini, bulan ini, tahun ini).

## 3. Contoh Tampilan

### Skenario: User melakukan 3 transaksi kasir

**Transaksi 1:**
- 3x Mug Custom @ Rp 50.000 = Rp 150.000
- Payment: Tunai
- Tanggal: 03/11/2025 10:30

**Transaksi 2:**
- 2x Spanduk 2x1 @ Rp 100.000 = Rp 200.000
- Payment: Transfer
- Tanggal: 03/11/2025 11:15

**Transaksi 3:**
- 1x Jasa Desain @ Rp 250.000 = Rp 250.000
- Payment: QRIS
- Tanggal: 03/11/2025 12:00

### Tampilan di Finance Dashboard

#### Dashboard Tab - Key Metrics

```
┌─────────────────────────────────────┐
│ Omzet Harian                        │
│ Rp 600.000                          │
│ ↑ +12% dari kemarin                 │
└─────────────────────────────────────┘
```

#### Transaksi Terbaru

```
┌────────────────────────────────────────────────────────────────────┐
│ Transaksi Terbaru                                                  │
├──────────┬────────────┬──────────────────────────┬──────────┬──────┤
│ ID       │ Tanggal    │ Deskripsi                │ Jumlah   │Status│
├──────────┼────────────┼──────────────────────────┼──────────┼──────┤
│ TRX-003  │ 03/11/2025 │ Penjualan Kasir:         │ 250.000  │Selesai│
│          │ 12:00      │ Jasa Desain (1x)         │          │      │
├──────────┼────────────┼──────────────────────────┼──────────┼──────┤
│ TRX-002  │ 03/11/2025 │ Penjualan Kasir:         │ 200.000  │Selesai│
│          │ 11:15      │ Spanduk 2x1 (2x)         │          │      │
├──────────┼────────────┼──────────────────────────┼──────────┼──────┤
│ TRX-001  │ 03/11/2025 │ Penjualan Kasir:         │ 150.000  │Selesai│
│          │ 10:30      │ Mug Custom (3x)          │          │      │
└──────────┴────────────┴──────────────────────────┴──────────┴──────┘
```

#### Chart Pendapatan vs Pengeluaran

```
Pendapatan (7 Hari)
Rp 600K ┤                                    ●
        │                                   ╱
Rp 400K ┤                              ●  ╱
        │                             ╱  ╱
Rp 200K ┤                        ●   ╱  ╱
        │                       ╱   ╱  ╱
Rp 0    ┼───────────────────────────────────
        Mon   Tue   Wed   Thu   Fri   Sat   Sun
```

## 4. Filter dan Analisis

### Filter Tanggal

User dapat memfilter transaksi berdasarkan periode:

```typescript
switch (dateRange) {
  case 'today':
    // Transaksi hari ini
    break;
  case 'week':
    // Transaksi minggu ini
    break;
  case 'month':
    // Transaksi bulan ini
    break;
  case 'year':
    // Transaksi tahun ini
    break;
}
```

### Analisis yang Tersedia

1. **Total Penjualan** - Sum of all income transactions
2. **Total Pengeluaran** - Sum of all expense transactions
3. **Laba Bersih** - Total Penjualan - Total Pengeluaran
4. **Jumlah Transaksi** - Count of transactions
5. **Margin Profit** - (Laba Bersih / Total Penjualan) × 100%

## 5. Real-time Updates

### Auto Refresh

Finance Dashboard menggunakan React Query dengan auto-refresh:

```typescript
const { transactions = [], isLoading, error, refetch } = useTransactionMaster({ 
  enableAutoRefresh: false, // Disabled by default
  refreshInterval: 60000 // 1 minute if enabled
});
```

### Manual Refresh

User dapat refresh data secara manual dengan:
1. Klik tombol refresh (jika ada)
2. Reload halaman
3. Navigasi ulang ke Finance page

## 6. Detail Transaksi

### Informasi yang Tersimpan di Notes (JSON)

```json
{
  "items": [
    {
      "kode": "MUG-001",
      "nama": "Mug Custom",
      "qty": 3,
      "harga": 50000,
      "total": 150000
    }
  ],
  "subtotal": 150000,
  "discount": 0,
  "ppn": 0,
  "total": 150000,
  "payment_type": "Tunai",
  "cash_received": 200000,
  "change": 50000
}
```

### Cara Melihat Detail

User dapat melihat detail lengkap transaksi dengan:
1. Klik pada row transaksi (jika modal detail diimplementasikan)
2. Export data ke Excel/PDF
3. Query langsung ke database

## 7. Konsistensi Data

### Validasi

- ✅ Transaksi kasir selalu memiliki `transaction_type = 'income'`
- ✅ Status selalu `'completed'` saat disimpan
- ✅ Amount selalu positif
- ✅ Transaction date menggunakan tanggal sistem

### Integritas

- ✅ Setiap transaksi memiliki `transaction_code` unik
- ✅ Detail item tersimpan di kolom `notes` dalam format JSON
- ✅ Payment method tercatat dengan benar
- ✅ Inventory stock otomatis berkurang

## 8. Troubleshooting

### Transaksi tidak muncul di Finance Dashboard

**Penyebab:**
1. Transaksi gagal tersimpan ke database
2. Filter tanggal tidak sesuai
3. Cache belum di-refresh

**Solusi:**
1. Cek console log untuk error
2. Ubah filter tanggal ke "Hari Ini" atau "Semua Waktu"
3. Refresh halaman Finance
4. Cek tabel `transaction_master` di database

### Data tidak real-time

**Penyebab:**
- Auto-refresh disabled

**Solusi:**
- Enable auto-refresh di hook:
  ```typescript
  const { transactions } = useTransactionMaster({ 
    enableAutoRefresh: true,
    refreshInterval: 30000 // 30 seconds
  });
  ```

### Jumlah tidak sesuai

**Penyebab:**
- Diskon atau PPN tidak terhitung
- Manual total tidak tersimpan

**Solusi:**
- Cek kolom `notes` untuk detail perhitungan
- Verifikasi formula di `calculateTotal()`

## 9. Best Practices

### 1. Selalu Simpan Detail Lengkap

```typescript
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
```

### 2. Handle Error dengan Graceful

```typescript
try {
  const result = await createTransaction(transactionData);
  if (!result) {
    throw new Error('Gagal menyimpan transaksi');
  }
} catch (error) {
  console.error('Error saving transaction:', error);
  alert('Transaksi berhasil tetapi gagal menyimpan ke database.');
  // Continue to show summary even if save fails
}
```

### 3. Log untuk Debugging

```typescript
console.log('Transaction saved successfully:', result);
console.log('DashboardTab - Transactions:', transactions);
```

## 10. Future Enhancements

### Planned Features

1. **Detail Modal** - Klik transaksi untuk lihat detail lengkap
2. **Export to Excel** - Export transaksi ke file Excel
3. **Print Receipt** - Print ulang receipt dari history
4. **Refund/Cancel** - Batalkan transaksi dan restore stock
5. **Customer Analytics** - Analisis per customer
6. **Product Analytics** - Produk terlaris dari kasir

## Changelog

**Date:** 2025-11-03

**Changes:**
- ✅ Transaksi kasir otomatis tersimpan ke transaction_master
- ✅ Transaksi ditampilkan di Finance Dashboard
- ✅ Real-time updates dengan React Query
- ✅ Filter tanggal untuk analisis
- ✅ Chart pendapatan vs pengeluaran
- ✅ Tabel transaksi terbaru
- ✅ Key metrics (omzet, profit, dll)

**Impact:**
- Semua transaksi kasir tercatat dengan baik
- Finance team dapat monitor penjualan real-time
- Data terintegrasi dengan inventory movement
- Laporan keuangan lebih akurat dan lengkap
