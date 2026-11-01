# Fix: Format Harga Beli & Harga Jual dengan Pemisah Ribuan (Tanpa Rp)

## 🐛 Masalah

Harga beli dan harga jual di tabel produk menampilkan:
1. ❌ Format dengan prefix "Rp" (seharusnya hanya angka)
2. ❌ Kemungkinan muncul desimal di belakang angka

**Contoh Error**:
```
Harga Beli: Rp 17.000,00  ❌ (dengan Rp dan desimal)
Harga Jual: Rp 175.000,50 ❌ (dengan Rp dan desimal)
```

**Yang Seharusnya**:
```
Harga Beli: 17.000  ✅ (tanpa Rp, tanpa desimal)
Harga Jual: 175.000 ✅ (tanpa Rp, tanpa desimal)
```

---

## 🔍 Root Cause: Kenapa Muncul Desimal?

### 1. **Data dari Database Bertipe String**
Ketika data dari database adalah string (bukan number), JavaScript bisa memperlakukannya sebagai floating point:
```javascript
// Data dari database
const harga = "17000.50";  // String dengan desimal

// Saat di-parse
parseFloat(harga)  // 17000.5 (ada desimal!)
```

### 2. **toLocaleString Tanpa Options**
Jika `toLocaleString()` dipanggil tanpa options, bisa menampilkan desimal default:
```javascript
(17000.5).toLocaleString('id-ID')  
// Output: "17.000,5" ❌ (ada desimal dengan koma)
```

### 3. **Operasi Matematika Menghasilkan Float**
Perhitungan matematika bisa menghasilkan floating point:
```javascript
const total = 17000 / 3;  // 5666.666666...
const harga = 17000 * 1.1;  // 18700.000000001 (floating point error)
```

### 4. **Format Currency yang Salah**
Fungsi `formatCurrency` dari `masterDataHelpers` menambahkan prefix "Rp" yang tidak diinginkan untuk kolom harga beli/jual:
```typescript
// ❌ SALAH untuk harga beli/jual
formatCurrency(17000)  // "Rp 17.000"

// ✅ BENAR untuk harga beli/jual
formatNumber(17000)  // "17.000"
```

---

## ✅ Solusi

### 1. **Fungsi Baru: formatNumber**
Membuat fungsi khusus untuk format angka tanpa prefix "Rp":

```typescript
/**
 * Format angka dengan pemisah ribuan TANPA prefix "Rp"
 * Digunakan untuk harga beli, harga jual, atau angka biasa
 * Contoh: 17000 -> "17.000"
 */
export const formatNumber = (amount: number | string): string => {
  // Konversi ke number jika string
  const numAmount = typeof amount === 'string' 
    ? parseFloat(amount.replace(/[^\d.-]/g, '')) 
    : amount;
  
  // Handle invalid numbers
  if (isNaN(numAmount)) return '0';
  
  // Format dengan pemisah ribuan (titik) tanpa desimal, tanpa prefix Rp
  return Math.round(numAmount).toLocaleString('id-ID', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 0 
  });
};
```

### 2. **Math.round() Menghilangkan Desimal**
Menggunakan `Math.round()` untuk memastikan tidak ada desimal:
```javascript
Math.round(17000.5)  // 17000 ✅
Math.round(17000.9)  // 17001 ✅
Math.round(17000.1)  // 17000 ✅
```

### 3. **Explicit Options untuk toLocaleString**
Menambahkan options untuk memastikan tidak ada desimal:
```typescript
toLocaleString('id-ID', {
  minimumFractionDigits: 0,  // Tidak ada desimal minimum
  maximumFractionDigits: 0   // Tidak ada desimal maksimum
})
```

---

## 📝 File yang Diperbaiki

### 1. **src/utils/formatters.ts**

#### Fungsi Baru: `formatNumber`
```typescript
export const formatNumber = (amount: number | string): string => {
  const numAmount = typeof amount === 'string' 
    ? parseFloat(amount.replace(/[^\d.-]/g, '')) 
    : amount;
  
  if (isNaN(numAmount)) return '0';
  
  return Math.round(numAmount).toLocaleString('id-ID', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 0 
  });
};
```

#### Update `formatCurrencyInput`
```typescript
export const formatCurrencyInput = (value: string | number): string => {
  const stringValue = value.toString().replace(/[^\d]/g, '');
  if (!stringValue) return '';
  const numValue = parseInt(stringValue);
  if (isNaN(numValue)) return '';
  
  // Format dengan pemisah ribuan TANPA desimal
  return numValue.toLocaleString('id-ID', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 0 
  });
};
```

### 2. **src/components/master-data/ProductsTab.tsx**

#### Update Import
```typescript
// ❌ SEBELUM
import { formatCurrency } from '@/utils/masterDataHelpers';

// ✅ SESUDAH
import { formatNumber } from '@/utils/formatters';
```

#### Update Tampilan Harga
```typescript
// ❌ SEBELUM
<td>{formatCurrency(product.harga_beli || 0)}</td>
<td>{formatCurrency(product.harga_jual || 0)}</td>

// ✅ SESUDAH
<td>{formatNumber(product.harga_beli || 0)}</td>
<td>{formatNumber(product.harga_jual || 0)}</td>
```

---

## 🎯 Perbandingan Format

### Harga Beli & Harga Jual
| Angka | Format Lama ❌ | Format Baru ✅ |
|-------|----------------|----------------|
| 17000 | `Rp 17.000` | `17.000` |
| 17000.5 | `Rp 17.000,5` | `17.001` (dibulatkan) |
| 175000 | `Rp 175.000` | `175.000` |
| 1750000 | `Rp 1.750.000` | `1.750.000` |

### Total Pembayaran (Tetap Pakai Rp)
| Angka | Format ✅ |
|-------|-----------|
| 17000 | `Rp 17.000` |
| 175000 | `Rp 175.000` |

---

## 🔧 Kapan Pakai Fungsi Apa?

### 1. **formatNumber** - Untuk Angka Biasa
**Digunakan untuk**:
- ✅ Harga Beli (di tabel produk)
- ✅ Harga Jual (di tabel produk)
- ✅ Stok
- ✅ Quantity
- ✅ Angka-angka lain yang TIDAK butuh prefix "Rp"

```typescript
formatNumber(17000)  // "17.000"
```

### 2. **formatCurrency** - Untuk Currency dengan Rp
**Digunakan untuk**:
- ✅ Total Pembayaran
- ✅ Total Pendapatan
- ✅ Saldo
- ✅ Kembalian
- ✅ Semua yang butuh prefix "Rp"

```typescript
formatCurrency(17000)  // "Rp 17.000"
```

### 3. **formatCurrencyInput** - Untuk Input Field
**Digunakan untuk**:
- ✅ Input harga di form
- ✅ Input jumlah pembayaran
- ✅ Input field yang butuh format real-time saat mengetik

```typescript
formatCurrencyInput(17000)  // "17.000" (untuk ditampilkan di input)
```

### 4. **parseCurrencyInput** - Untuk Parse Input
**Digunakan untuk**:
- ✅ Mengambil nilai number dari input yang sudah diformat
- ✅ Menghapus semua karakter non-digit

```typescript
parseCurrencyInput("17.000")  // 17000
parseCurrencyInput("Rp 17.000")  // 17000
```

---

## 🧪 Testing Checklist

### Visual Testing
- [x] Harga beli di tabel produk menampilkan angka tanpa "Rp"
- [x] Harga jual di tabel produk menampilkan angka tanpa "Rp"
- [x] Tidak ada desimal di harga beli
- [x] Tidak ada desimal di harga jual
- [x] Pemisah ribuan menggunakan titik (.)

### Functional Testing
- [ ] Input harga beli di form dapat menerima angka dengan benar
- [ ] Input harga jual di form dapat menerima angka dengan benar
- [ ] Angka dengan desimal dibulatkan dengan benar
- [ ] Angka negatif ditangani dengan benar
- [ ] Angka 0 ditampilkan sebagai "0"

### Edge Cases
- [ ] Harga 0 ditampilkan sebagai "0"
- [ ] Harga dengan desimal (17000.5) dibulatkan menjadi "17.001"
- [ ] Harga sangat besar (999.999.999) ditampilkan dengan benar
- [ ] String dengan karakter non-digit di-parse dengan benar

---

## 📊 Contoh Implementasi

### Tabel Produk
```tsx
<table>
  <thead>
    <tr>
      <th>Kode</th>
      <th>Nama</th>
      <th>Harga Beli</th>
      <th>Harga Jual</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>PRD001</td>
      <td>Produk A</td>
      <td>{formatNumber(product.harga_beli)}</td>  {/* 17.000 ✅ */}
      <td>{formatNumber(product.harga_jual)}</td>  {/* 25.000 ✅ */}
    </tr>
  </tbody>
</table>
```

### Form Input
```tsx
<Input
  type="text"
  value={formData.harga_jual === 0 ? '' : formatCurrencyInput(formData.harga_jual)}
  onChange={(e) => {
    const numValue = parseCurrencyInput(e.target.value);
    setFormData({ ...formData, harga_jual: numValue });
  }}
  placeholder="0"
/>
```

### Total Pembayaran
```tsx
<div className="text-2xl font-bold">
  {formatCurrency(calculateTotal())}  {/* Rp 192.500 ✅ */}
</div>
```

---

## 🔍 Debug: Cara Cek Tipe Data

### Di Console Browser
```javascript
// Cek tipe data harga
console.log(typeof product.harga_beli);  // "string" atau "number"?
console.log(product.harga_beli);  // "17000" atau 17000?

// Cek apakah ada desimal
console.log(product.harga_beli % 1 === 0);  // true = integer, false = ada desimal

// Cek hasil format
console.log(formatNumber(product.harga_beli));  // "17.000"
```

### Di ProductForm.tsx
```typescript
// Log saat input berubah
onChange={(e) => {
  const inputValue = e.target.value;
  const numValue = parseCurrencyInput(inputValue);
  console.log('Input:', inputValue, '→ Parsed:', numValue, '→ Type:', typeof numValue);
  handleInputChange('harga_jual', numValue);
}}
```

---

## ⚠️ Catatan Penting

### 1. **Pembulatan dengan Math.round()**
`Math.round()` membulatkan ke integer terdekat:
- `17000.4` → `17000`
- `17000.5` → `17001` (dibulatkan ke atas)
- `17000.6` → `17001`

### 2. **Floating Point Precision**
JavaScript floating point bisa tidak akurat:
```javascript
0.1 + 0.2  // 0.30000000000000004 ❌
```
Solusi: Gunakan integer untuk perhitungan, atau `Math.round()` untuk hasil akhir.

### 3. **Konsistensi Format**
Pastikan semua tempat yang menampilkan harga beli/jual menggunakan `formatNumber`, bukan `formatCurrency`.

### 4. **Database Schema**
Idealnya, kolom harga di database bertipe `INTEGER` atau `DECIMAL(10,0)`, bukan `VARCHAR` atau `DECIMAL(10,2)`.

---

## ✅ Summary

### Yang Diperbaiki
1. ✅ Fungsi `formatNumber` baru untuk format angka tanpa "Rp"
2. ✅ Update `formatCurrencyInput` untuk menghilangkan desimal
3. ✅ Update `ProductsTab.tsx` untuk menggunakan `formatNumber`
4. ✅ Semua harga beli dan harga jual sekarang tanpa "Rp" dan tanpa desimal

### Root Cause Desimal
1. ❌ Data dari database bertipe string dengan desimal
2. ❌ `toLocaleString()` tanpa options bisa menampilkan desimal
3. ❌ Operasi matematika menghasilkan floating point
4. ❌ Tidak ada `Math.round()` untuk membulatkan

### Solusi
1. ✅ `Math.round()` untuk membulatkan ke integer
2. ✅ Explicit options `minimumFractionDigits: 0, maximumFractionDigits: 0`
3. ✅ Fungsi terpisah untuk angka biasa vs currency
4. ✅ Konsisten menggunakan fungsi yang tepat

### Hasil
- **Harga Beli**: `17.000` (tanpa Rp, tanpa desimal) ✅
- **Harga Jual**: `175.000` (tanpa Rp, tanpa desimal) ✅
- **Total Pembayaran**: `Rp 192.500` (dengan Rp, tanpa desimal) ✅

**Format harga beli dan harga jual sudah diperbaiki!** 🎉
