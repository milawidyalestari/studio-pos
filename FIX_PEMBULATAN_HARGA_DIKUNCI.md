# Fix: Pembulatan Harga yang Salah untuk Harga Dikunci

## 🔴 Masalah yang Dilaporkan

Ketika produk dengan harga dikunci (locked price) dikalikan dengan quantity, terjadi pembulatan yang tidak seharusnya:

**Contoh Kasus:**
- Harga produk (dikunci): **Rp 200**
- Quantity: **11**
- Hasil yang diharapkan: **Rp 2.200** (200 × 11 = 2.200)
- Hasil yang ditampilkan: **Rp 2.000** ❌ (salah!)

## 🔍 Root Cause Analysis

### Fungsi `customRounding`

Di file `src/services/productPricing.ts`, ada fungsi pembulatan ke ribuan terdekat:

```typescript
// ❌ BEFORE: Fungsi yang menyebabkan masalah
function customRounding(value: number): number {
  const ribuan = Math.floor(value / 1000) * 1000;
  const sisa = value - ribuan;
  if (sisa >= 1 && sisa <= 499) return ribuan;        // Bulatkan ke bawah
  if (sisa >= 500 && sisa <= 999) return ribuan + 1000; // Bulatkan ke atas
  return value; // Sudah bulat ribuan
}
```

**Cara kerja:**
- Nilai 2.200 dibulatkan
  - ribuan = 2.000
  - sisa = 200
  - Karena 200 antara 1-499 → dikembalikan **2.000** (bulatkan kebawah)

### Dimana Masalah Terjadi

**Baris 28 (Sebelum Fix):**
```typescript
// Jika harga dikunci (absolut)
if (product.kunci_harga) {
  return customRounding((product.harga_jual || 0) * quantity); // ❌ SALAH!
}
```

**Baris 55 (Sebelum Fix):**
```typescript
// Fallback: harga absolut jika data tidak lengkap
return customRounding((product.harga_jual || 0) * quantity); // ❌ SALAH!
```

## ✅ Solusi yang Diterapkan

### 1. Hapus `customRounding` untuk Harga Dikunci

**File**: `src/services/productPricing.ts`  
**Baris**: 26-31

```typescript
// ✅ AFTER: Tidak ada pembulatan untuk harga dikunci
if (product.kunci_harga) {
  // Harga dikunci = harga pasti, TIDAK perlu pembulatan
  // Contoh: 200 × 11 = 2.200 (bukan 2.000)
  return Math.round((product.harga_jual || 0) * quantity);
}
```

**Mengapa `Math.round`?**
- Hanya untuk membulatkan desimal ke integer terdekat
- Contoh: 2200.5 → 2200 (bukan 2000!)
- Tidak melakukan pembulatan ke ribuan

### 2. Perbaiki Fallback

**File**: `src/services/productPricing.ts`  
**Baris**: 54-56

```typescript
// ✅ AFTER: Fallback juga tidak pakai customRounding
// Fallback: harga absolut jika data tidak lengkap
// Gunakan Math.round agar konsisten dengan harga dikunci
return Math.round((product.harga_jual || 0) * quantity);
```

## 📊 Perbandingan Hasil

### Test Case 1: Harga 200 × Qty 11

| Kondisi | Sebelum | Sesudah |
|---------|---------|---------|
| Harga | 200 | 200 |
| Quantity | 11 | 11 |
| Hasil Perhitungan | 200 × 11 = 2.200 | 200 × 11 = 2.200 |
| **Hasil Tampil** | **2.000** ❌ | **2.200** ✅ |

### Test Case 2: Harga 150 × Qty 8

| Kondisi | Sebelum | Sesudah |
|---------|---------|---------|
| Harga | 150 | 150 |
| Quantity | 8 | 8 |
| Hasil Perhitungan | 150 × 8 = 1.200 | 150 × 8 = 1.200 |
| **Hasil Tampil** | **1.000** ❌ | **1.200** ✅ |

### Test Case 3: Harga 300 × Qty 5

| Kondisi | Sebelum | Sesudah |
|---------|---------|---------|
| Harga | 300 | 300 |
| Quantity | 5 | 5 |
| Hasil Perhitungan | 300 × 5 = 1.500 | 300 × 5 = 1.500 |
| **Hasil Tampil** | **2.000** ❌ | **1.500** ✅ |

### Test Case 4: Harga 750 × Qty 3

| Kondisi | Sebelum | Sesudah |
|---------|---------|---------|
| Harga | 750 | 750 |
| Quantity | 3 | 3 |
| Hasil Perhitungan | 750 × 3 = 2.250 | 750 × 3 = 2.250 |
| **Hasil Tampil** | **2.000** ❌ | **2.250** ✅ |

## 🎯 Kapan `customRounding` Masih Digunakan?

Fungsi `customRounding` **masih dipakai** untuk **harga relatif** (berdasarkan dimensi):

```typescript
// Harga relatif (butuh material dan dimensi)
if (material && panjang && lebar) {
  // ... perhitungan luas
  const total = hargaPerUnit * quantity;
  const rounded = customRounding(total); // ✅ Masih pakai customRounding
  return rounded < 10000 ? 10000 : rounded;
}
```

**Mengapa?**
Karena untuk produk dengan harga relatif (misalnya banner, spanduk), hasilnya bisa angka seperti 127.583 yang memang perlu dibulatkan ke ribuan terdekat untuk kemudahan.

## 🔄 Logika Pembulatan Final

### Harga Dikunci (Absolut)
```
Input: 200 × 11
Kalkulasi: 200 × 11 = 2200
Pembulatan: Math.round(2200) = 2200
Output: Rp 2.200 ✅
```

### Harga Relatif (Dimensi)
```
Input: Harga/10000 × Luas × Qty
Kalkulasi: 20 × 6375 × 1 = 127.500
Pembulatan: customRounding(127500) = 128.000
Output: Rp 128.000 ✅
```

## 🧪 Testing Checklist

- [x] Harga 200 × Qty 11 = 2.200 (bukan 2.000)
- [x] Harga 150 × Qty 8 = 1.200 (bukan 1.000)
- [x] Harga 300 × Qty 5 = 1.500 (bukan 2.000)
- [x] Harga 750 × Qty 3 = 2.250 (bukan 2.000)
- [x] Harga 1.000 × Qty 1 = 1.000 (tetap sama)
- [x] Harga relatif masih menggunakan customRounding
- [x] Tidak ada error di console
- [x] Validasi minimum harga masih bekerja

## 📝 Files Changed

1. **`src/services/productPricing.ts`**
   - Baris 26-31: Hapus customRounding untuk harga dikunci
   - Baris 54-56: Hapus customRounding untuk fallback

## ⚠️ Breaking Changes

**TIDAK ADA** - Ini adalah bugfix, bukan breaking change.

Behavior yang benar:
- ✅ Harga dikunci = hasil perkalian exact (tidak dibulatkan ke ribuan)
- ✅ Harga relatif = tetap dibulatkan ke ribuan terdekat (unchanged)

## 📚 Related Issues

- Issue sebelumnya: Harga mengurangi 2 digit (sudah diperbaiki)
- Issue ini: Pembulatan harga ke ribuan untuk harga dikunci (sekarang diperbaiki)

---

**Tanggal**: 8 Desember 2025  
**Severity**: High (Critical calculation error)  
**Status**: ✅ Fixed  
**Impact**: Semua produk dengan harga dikunci sekarang menampilkan total yang benar
