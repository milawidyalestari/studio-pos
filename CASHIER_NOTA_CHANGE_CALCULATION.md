# Perhitungan Kembalian - Print Nota Kasir

## Overview
Implementasi perhitungan kembalian otomatis pada print nota kasir dengan visual feedback.

## Calculation Logic

### Formula Perhitungan:
```typescript
const totalAmount = orderData?.totalAmount || 0;
const cashReceived = orderData?.cashReceived || totalAmount;
const changeAmount = cashReceived - totalAmount;
```

### Breakdown:
1. **Total Amount**: Total yang harus dibayar (setelah diskon & PPN)
2. **Cash Received**: Uang yang diterima dari customer
3. **Change Amount**: Kembalian = Uang Diterima - Total

## Visual Feedback

### Preview Component (CashierNotaPreview)
- **Warna Hijau**: Jika kembalian > 0
- **Warna Normal**: Jika kembalian = 0
- **CSS Class**: `text-green-600` untuk kembalian positif

```tsx
<span className={changeAmount > 0 ? 'text-green-600' : ''}>
  {new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR'
  }).format(changeAmount)}
</span>
```

### Print Output (HTML)
- **Inline Style**: `color: #16a34a; font-weight: bold;` untuk kembalian > 0
- **Format**: Rupiah dengan separator ribuan

```html
<span class="payment-value" style="color: #16a34a; font-weight: bold;">
  Rp 50.000
</span>
```

## Example Scenarios

### Scenario 1: Pembayaran Pas
- Total: Rp 100.000
- Bayar: Rp 100.000
- **Kembali: Rp 0** (warna normal)

### Scenario 2: Pembayaran Lebih
- Total: Rp 75.000
- Bayar: Rp 100.000
- **Kembali: Rp 25.000** (warna hijau, bold)

### Scenario 3: Dengan Diskon & PPN
- Subtotal: Rp 100.000
- Diskon: Rp 10.000
- PPN 11%: Rp 9.900
- Total: Rp 99.900
- Bayar: Rp 100.000
- **Kembali: Rp 100** (warna hijau, bold)

## Files Modified

1. **`src/components/print/PrintPreviews.tsx`**
   - Added calculation variables in CashierNotaPreview
   - Updated display to use calculated changeAmount
   - Added green color for positive change

2. **`src/components/PrintOverlay.tsx`**
   - Added calculation in cashier-nota HTML generation
   - Updated HTML output to use calculated values
   - Added inline style for green color on print

## Benefits

1. ✅ **Akurat**: Perhitungan otomatis menghindari kesalahan manual
2. ✅ **Visual**: Warna hijau memudahkan identifikasi kembalian
3. ✅ **Konsisten**: Formula sama di preview dan print output
4. ✅ **Fallback**: Default ke totalAmount jika cashReceived tidak ada
5. ✅ **Format**: Rupiah format dengan separator ribuan

## Testing

### Test Cases:
- [ ] Pembayaran pas (kembalian = 0)
- [ ] Pembayaran lebih (kembalian > 0)
- [ ] Dengan diskon
- [ ] Dengan PPN
- [ ] Dengan diskon + PPN
- [ ] Preview menampilkan warna hijau untuk kembalian > 0
- [ ] Print output menampilkan warna hijau untuk kembalian > 0
- [ ] Format Rupiah benar (Rp 50.000)
