# Bug Fix Analysis - Studio POS System

**Created:** March 11, 2026  
**Issues:** 3 Critical Issues

## 1. 🔴 Issue: Tutup Kasir (Close Shift) - Transaction Not Balance

### Problem
Ketika menutup kasir, ada gap besar antara **expected cash** dan **actual cash** yang tercatat di sistem, meskipun transaksi yang diproses berada dalam shift yang sama pada waktu tutup shift.

### Root Cause
**Filter logika yang berbeda** antara:
- Sistem menghitung `shift.expected_ending_cash` saat shift dibuka
- Pada tutup kasir, sistem meng-query transaksi dari `cashier_transactions` dan `orders` table
- Ada perbedaan dalam cara perhitungan total payment, terutama untuk:
  - **Cashier Transactions** (POS tunai): menggunakan `sub_total` field
  - **SPK Orders** (order items): menggunakan `order_items.sub_total` 
  - **Down Payment + Pelunasan**: diambil dari `orders` table dengan pengecekan `dp_shift_id` dan `pelunasan_shift_id`

### Technical Details

**File:** `src/components/cashier/CloseShiftModal.tsx`

**Masalah Perhitungan:**
```typescript
// Line ~200: totalRevenue calculation
const totalRevenue = shiftTx.reduce((s, t) => s + (t.sub_total || 0), 0) + totalDp + totalPelunasan;

// Ini hanya menambahkan:
// 1. cashier_transactions.sub_total
// 2. orders.down_payment (filtered by dp_shift_id)  
// 3. orders.pelunasan (filtered by pelunasan_shift_id)
```

**Potensi Gap:**
1. ✅ Transaksi dari cashier sudah include (sub_total)
2. ✅ DP dan Pelunasan dari orders sudah include
3. ❌ **TAPI:** Jika ada order items yang dibayar di shift ini tapi tidak tertrack dengan benar di shift_id
4. ❌ **TAPI:** Discount dan PPN mungkin tidak sama antara waktu order dibuat vs waktu query
5. ❌ **TAPI:** Rounding errors pada prorata calculation untuk category breakdown

### Impact
- Kasir melihat discrepancy besar antara expected dan actual
- Laporan tutup kasir tidak akurat
- Susah audit transaksi

### Recommended Fix
1. **Add shift transaction history logging** - Track setiap payment masuk/keluar dari shift
2. **Verify shift_id assignment** - Pastikan semua transaksi yg masuk saat shift adalah ada shift_id yang benar
3. **Add transaction reconciliation view** - Show detail breakdown yang mana transaksi yang masuk di shift ini
4. **Improve rounding** - Use proper decimal arithmetic untuk payment breakdown

---

## 2. 🔴 Issue: Bayar Button Terkadang Error

### Problem
Ketika mengklik tombol **Bayar** di kasir, terkadang terjadi error dan transaksi tidak tersimpan.

### Root Cause
**Async Operation Issues** di `handleCompleteTransaction()`:
1. **Error not properly caught** - Multiple try-catch blocks yg masing-masing bisa gagal:
   - `databaseService.create('transaction_master')` 
   - `cashierTransactionElectronService.saveCashierTransaction()`
   - `reduceMaterialStock()`

2. **Race condition** - Reset cart terjadi sebelum semua operation selesai
3. **No retry mechanism** - Jika gagal sekali, tidak ada fallback
4. **Electron API call might fail** - `window.electronAPI.orders.getAll()` di BayarTagihanModal

**File:** `src/pages/Cashier.tsx`

**Current Flow (Line 497+):**
```typescript
const handleCompleteTransaction = async () => {
  // 1. Validation
  // 2. Open cash drawer (might fail, but continues)
  // 3. Save to transaction_master - ❌ if error, shows notification but continues
  // 4. Save to cashier_transaction - ❌ if error, returns early
  // 5. Reduce inventory stock - ❌ if error, just logs
  // 6. Show success - ⚠️ but cart reset happens after
  // 7. Reset cart and states - ✅ happens even if some operations failed
  // 8. Open print overlay or trigger cash drawer
}
```

**Issues:**
- Line 641: `if (!cashierResult || !cashierResult.transaction_code) { return; }` - Good but transaction_master might already be saved
- Line 663: Stock reduction error is silent - user doesn't know
- Line 668: General catch block but error is already shown
- Line 707: `refetchTransactions()` - Happens before cart is reset, might cause race condition
- Line 722+: If print overlay is NOT shown, a blank print job is sent which might not work

### Impact
- Transaksi hilang atau tidak tersimpan ke database
- Inventory tidak berkurang meskipun sudah dijual
- User confusion: "Apakah transaksi sudah tersimpan?"

### Recommended Fix
1. **Better error handling** - Wrap each critical operation dengan proper error recovery
2. **Transaction integrity** - Ensure semua operasi selesai atau semua gagal (atomic)
3. **User feedback** - Show detailed error message di mana operasi gagal
4. **Retry mechanism** - Untuk operasi yang critical
5. **Logging** - Log setiap step untuk debugging

---

## 3. 🔴 Issue: Print Nota After Order Edit - Item List Berubah

### Problem
Ketika mengedit orderan dan kemudian mencetak nota/RO, **list item yang ditampilkan adalah versi sebelum di-edit**, bukan versi terbaru.

### Root Cause
**Stale State / Cache Issue** di Transaction page:

**File:** `src/pages/Transaction.tsx`

**Current Flow (Line 618+):**
```typescript
const handlePrintNota = async (orderId: string) => {
  try {
    // Find the order data - ❌ menggunakan orders state
    const order = orders.find(o => o.id === orderId);
    if (!order) {
      console.error('Order not found');
      return;
    }

    // Set order data for print overlay - ❌ stale data!
    setPrintOrderData(order);
    setShowPrintOverlay(true);
  } catch (error) {
    console.error('Error in handlePrintNota:', error);
  }
};
```

**Why It's Stale:**
1. Order edit triggers `queryClient.invalidateQueries({ queryKey: ['orders'] })`
2. BUT di `handlePrintNota`, kita langsung ambil dari `orders` state
3. React Query re-fetch terjadi ASYNC, belum tentu selesai saat user klik print
4. Jadi `orders` state mungkin masih punya old data dari cache

**di PrintOverlay (Line 1900+):**
```tsx
// orderList ditarik dari printOrderData.order_items
orderList={(printOrderData.order_items || []).map((item: any) => {
  // ... mapping ...
  return {
    id: item.id,
    item: displayName,
    quantity: Number(item.quantity) || 0,
    subTotal: Number(item.sub_total) || 0,
    // ... other fields ...
  };
})}
```

**The Issue:**
- `printOrderData` adalah snapshot dari waktu user klik print button
- Jika order_items berubah sebelum user klik print, `printOrderData` masih punya versi lama
- Tidak ada re-fetch atau validation bahwa data yang akan di-print adalah terbaru

### Impact
- Print nota menampilkan item yg sudah diedit menjadi item lama
- User bingung: "Kok item berubah?"
- Laporan/bukti nota menjadi tidak akurat

### Recommended Fix
1. **Force refetch before print** - Jangan pakai cache, ambil fresh data dari database
2. **Add validation** - Check apakah data yang akan di-print sudah latest
3. **Show data source** - Tampilkan timestamp kapan order_items terakhir diupdate
4. **Add warning** - Jika data baru saja di-edit, tampilkan warning "Data baru saja diubah, yakin mau print?"

---

## Summary of Issues

| Issue | Severity | Category | Files Affected |
|-------|----------|----------|-----------------|
| Tutup Kasir Balance Gap | 🔴 High | Logic/Calculation | CloseShiftModal.tsx |
| Bayar Button Error | 🔴 High | Error Handling | Cashier.tsx, cashierTransactionElectronService.ts |
| Print Nota Stale Data | 🔴 High | State Management | Transaction.tsx, PrintOverlay.tsx |

---

## Next Steps
1. ✅ Create detailed fixes untuk ketiga issues
2. ✅ Update error handling di Cashier bayar function
3. ✅ Refactor print nota logic untuk fetch fresh data
4. ✅ Add logging untuk tutup kasir reconciliation
5. ✅ Test semua scenario
6. ✅ Create user documentation untuk troubleshooting
