# Audit Penggunaan Supabase di Studio POS

## Ringkasan Eksekutif

Ditemukan **6 modul/service utama** yang masih menggunakan Supabase secara langsung sebagai backend, meskipun sebagian besar aplikasi sudah menggunakan abstraksi `dataAccess` dan `databaseManager`.

---

## Modul yang Masih Menggunakan Supabase Langsung

### 1. **orderService.ts** ⚠️ PRIORITAS TINGGI
**Lokasi:** `src/services/orderService.ts`

**Fungsi yang menggunakan Supabase:**
- `reduceMaterialStock()` - Line 22-84
  - Query ke tabel `products`
  - Query ke tabel `product_materials`
  - Query ke tabel `materials`
  - Update tabel `materials`
  - Insert ke tabel `inventory_movements`

- `restoreMaterialStock()` - Line 117-190
  - Query ke tabel `products`
  - Query ke tabel `product_materials`
  - Query ke tabel `materials`
  - Update tabel `materials`
  - Insert ke tabel `inventory_movements`

- `generateOrderNumber()` - Line 316-320
  - Query ke tabel `orders`

- `findExistingOrder()` - Line 382-386
  - Query ke tabel `orders`

- `updateOrderStatus()` - Line 407-450+
  - Query dan update tabel `orders`

**Dampak:** Service ini sangat kritikal karena menangani inventory management dan order processing.

---

### 2. **printService.ts** ⚠️ PRIORITAS SEDANG
**Lokasi:** `src/services/printService.ts`

**Fungsi yang menggunakan Supabase:**
- `updateReceiptPrintedStatus()` - Line 414-418
  - Update tabel `orders` untuk field `receipt_printed`

**Dampak:** Hanya untuk update status cetak, tidak kritikal untuk operasional utama.

---

### 3. **posAccountingService.ts** ⚠️ PRIORITAS TINGGI
**Lokasi:** `src/services/posAccountingService.ts`

**Fungsi yang menggunakan Supabase:**
- `recordPaymentReceipt()` - Line 35-41
  - RPC call: `record_payment_receipt`

- `recordExpense()` - Line 60-66
  - RPC call: `record_expense`

- `getOrderJournalEntries()` - Line 88
  - Query view: `v_order_journal_entries`

- `getSalesSummary()` - Line 117
  - Query view: `v_sales_summary`

- `getOutstandingReceivables()` - Line 150
  - Query view: `v_outstanding_receivables`

- `getCashFlow()` - Line 174
  - Query tabel: `journal_entry_lines` dengan join

- `getAccountBalance()` - Line 228, 240
  - Query tabel: `chart_of_accounts`
  - Query tabel: `journal_entry_lines`

**Dampak:** Sangat kritikal untuk sistem akuntansi dan laporan keuangan.

---

### 4. **paymentMethodAccountService.ts** ⚠️ PRIORITAS TINGGI
**Lokasi:** `src/services/paymentMethodAccountService.ts`

**Fungsi yang menggunakan Supabase:**
- `getPaymentMethodAccounts()` - Line 65
  - Query view: `v_payment_method_accounts`

- `getPaymentMethodAccount()` - Line 87
  - Query view: `v_payment_method_accounts`

- `togglePaymentMethodAccount()` - Line 216
  - Update tabel: `payment_method_accounts`

- `deletePaymentMethodAccount()` - Line 243
  - Delete dari tabel: `payment_method_accounts`

- `getAvailablePaymentMethods()` - Line 266, 277
  - Query tabel: `orders`
  - Query tabel: `payment_method_accounts`

**Dampak:** Penting untuk mapping metode pembayaran ke akun akuntansi.

---

### 5. **notaPrintService.ts** ⚠️ PRIORITAS RENDAH
**Lokasi:** `src/services/notaPrintService.ts`

**Fungsi yang menggunakan Supabase:**
- `markNotaAsPrinted()` - Line 30+
  - Query dan update tabel `orders` untuk field `receipt_printed`

**Dampak:** Mirip dengan printService, hanya untuk tracking status cetak.

---

### 6. **notificationService.ts** ⚠️ PRIORITAS RENDAH
**Lokasi:** `src/services/notificationService.ts`

**Fungsi yang menggunakan Supabase:**
- Kemungkinan ada query untuk notifikasi (perlu verifikasi lebih lanjut)

**Dampak:** Untuk sistem notifikasi, tidak kritikal.

---

## Modul yang SUDAH Menggunakan Abstraksi

✅ **Hooks (Sudah Aman):**
- `use-customers.ts` - Menggunakan `dataAccess`
- `use-orders.ts` - Menggunakan `dataAccess`
- `use-products.ts` - Menggunakan `dataAccess`
- `use-suppliers.ts` - Menggunakan `dataAccess`

✅ **Pages (Sudah Diperbaiki):**
- `MasterData.tsx` - ✅ **FIXED** (1 Nov 2025) - Sudah menggunakan `databaseService` untuk `payment_types`

✅ **Components (Sudah Aman):**
- Sebagian besar komponen sudah menggunakan hooks yang ter-abstraksi

---

## Rekomendasi Migrasi

### Prioritas 1 (Kritikal):
1. **orderService.ts** - Migrasi fungsi inventory management
2. **posAccountingService.ts** - Migrasi fungsi akuntansi
3. **paymentMethodAccountService.ts** - Migrasi fungsi payment mapping

### Prioritas 2 (Sedang):
4. **printService.ts** - Migrasi update status cetak

### Prioritas 3 (Rendah):
5. **notaPrintService.ts** - Migrasi update status nota
6. **notificationService.ts** - Migrasi sistem notifikasi

---

## Strategi Migrasi

### Opsi A: Extend dataAccess
Tambahkan method baru di `dataAccess` untuk operasi yang kompleks:
- `reduceInventory()`
- `restoreInventory()`
- `getJournalEntries()`
- `recordPayment()`
- dll.

### Opsi B: Dual Support
Modifikasi service untuk support kedua backend:
```typescript
const db = databaseManager.getClient();
if (db.type === 'supabase') {
  // Supabase logic
} else {
  // SQLite logic via electron IPC
}
```

### Opsi C: Service Layer Abstraction
Buat abstraction layer khusus untuk operasi kompleks yang tidak cocok di dataAccess.

---

## Catatan Penting

1. **RPC Functions**: Service `posAccountingService` menggunakan RPC functions yang perlu di-implementasi ulang untuk SQLite
2. **Database Views**: Beberapa query menggunakan views (`v_*`) yang perlu di-mapping ke query biasa
3. **Transaction Support**: Operasi inventory memerlukan transaction support yang proper
4. **Testing**: Setiap migrasi harus di-test dengan kedua backend (Supabase & SQLite)

---

## Statistik

- **Total files dengan referensi Supabase:** 46 files
- **Total matches kata "supabase":** 361 matches
- **Services yang perlu migrasi:** 6 services
- **Hooks yang sudah aman:** 4 hooks
- **Estimasi effort:** 2-3 minggu untuk migrasi lengkap

---

**Dibuat pada:** 1 November 2025
**Versi:** 1.0
