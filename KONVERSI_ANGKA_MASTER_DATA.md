# Dokumentasi: Konversi Angka di Master Data Produk

## Overview
Dokumen ini menjelaskan konversi angka yang terjadi di balik **Harga Jual** dan **Jumlah Bahan per Unit** pada halaman Master Data Produk.

---

## 1. Harga Jual (Sales Price)

### 📍 Lokasi: `src/components/ProductForm.tsx`

### Penyimpanan dan Tampilan

#### a. **Input Harga (User Interface)**
- User mengetik harga dalam Rupiah, misalnya: **20000**
- Sistem menampilkan dengan format pemisah ribuan: **Rp 20.000**

#### b. **Konversi ke Database**
```typescript
// Baris 728-733 di ProductForm.tsx
const cleanValue = value.replace(/[^0-9]/g, ''); // Hapus karakter non-angka
const numValue = cleanValue === '' ? 0 : parseInt(cleanValue); // Convert ke integer
handleInputChange('harga_jual', numValue); // Simpan sebagai number
```

**Hasil:** Nilai disimpan di database sebagai **INTEGER** tanpa decimal
- Input: `Rp 20.000` (format tampilan)
- Database: `20000` (integer)

---

### Perhitungan Harga berdasarkan Tipe Produk

Sistem memiliki 2 mode perhitungan harga yang berbeda:

#### **Mode 1: Harga Absolut (Harga Dikunci)**
📍 Lokasi: `src/services/productPricing.ts` (Baris 27-28)

```typescript
if (product.kunci_harga) {
  return customRounding((product.harga_jual || 0) * quantity);
}
```

**Penjelasan:**
- Jika checkbox "Kunci Harga" diaktifkan
- Harga dikalikan langsung dengan quantity
- **TIDAK ADA konversi pembagian**
- Contoh: Harga Jual = 20000, Qty = 5 → Total = 100000

---

#### **Mode 2: Harga Relatif (Berdasarkan Dimensi dan Bahan)**  
📍 Lokasi: `src/services/productPricing.ts` (Baris 43-45)

```typescript
// Rumus: lebar_maksimum_bahan * sisi_satunya * (harga_jual/10000) * quantity
const hargaPerUnit = lebarMaks * sisiSatunya * ((product.harga_jual || 0) / 10000);
const total = hargaPerUnit * quantity;
```

### ⚠️ **KONVERSI PENTING: PEMBAGIAN 10000**

**Mengapa dibagi 10000?**

Ini adalah rumus khusus untuk produk dengan harga relatif (tidak dikunci), di mana:

1. **Harga per cm²**: `harga_jual / 10000`
   - Jika harga_jual = 200000
   - Harga per cm² = 200000 / 10000 = **20**

2. **Luas Produk (cm²)**: `lebar_maksimum_bahan × sisi_satunya`
   - Misalnya: 100cm × 150cm = **15000 cm²**

3. **Total Harga per Unit**: `luas × harga_per_cm²`
   - Contoh: 15000 × 20 = **300000**

4. **Total Keseluruhan**: `harga_per_unit × quantity`

**Contoh Kalkulasi Lengkap:**
```
Input dari user:
- Harga Jual: 200000 (disimpan di database)
- Lebar Maksimum Bahan: 100 cm
- Dimensi Order: 150cm × 80cm
- Quantity: 5

Perhitungan:
1. Harga per cm² = 200000 / 10000 = 20
2. Sisi terdekat ke lebar maks = 80cm (lebih dekat ke 100cm)
3. Sisi satunya = 150cm
4. Luas = 100 × 150 = 15000 cm²
5. Harga per unit = 15000 × 20 = 300000
6. Total = 300000 × 5 = 1500000

Hasil: Rp 1.500.000
```

---

## 2. Jumlah Bahan per Unit

### 📍 Lokasi: `src/components/ProductForm.tsx`

### Penyimpanan dan Tampilan

#### a. **Input Jumlah Bahan (User Interface)**
- User mengetik angka langsung, misalnya: **15**
- Ditampilkan sebagai: **15** (tanpa format khusus)

#### b. **Konversi ke Database**
```typescript
// Baris 686-695 di ProductForm.tsx
<Input
  type="text"
  inputMode="numeric"
  value={materialQuantities[material.value] > 0 ? materialQuantities[material.value].toString() : ''}
  onChange={(e) => {
    const value = e.target.value;
    const cleanValue = value.replace(/[^0-9]/g, ''); // Hanya angka
    const numValue = cleanValue === '' ? 0 : parseInt(cleanValue); // Convert ke integer
    handleQuantityChange(material.value, numValue);
  }}
/>
```

**Hasil:** Nilai disimpan di database sebagai **INTEGER**
- Input: `15`
- Database: `15` (integer)
- **TIDAK ADA konversi pembagian atau pengalian**

---

### Cara Kerja Jumlah Bahan per Unit

#### Penggunaan di `product_materials` Table

Ketika produk disimpan:
```typescript
// Baris 292-295 di ProductForm.tsx
const materialData = selectedMaterials.map((material: any) => ({
  material_id: material.value,
  quantity_per_unit: materialQuantities[material.value] || 0
}));
```

**Contoh:**
```
Produk: Banner
Bahan yang dipilih:
- Flexi (ID: abc-123) → Jumlah: 5 unit per produk
- Tinta (ID: def-456) → Jumlah: 2 unit per produk

Disimpan ke database (product_materials table):
[
  { product_id: 'banner-001', material_id: 'abc-123', quantity_per_unit: 5 },
  { product_id: 'banner-001', material_id: 'def-456', quantity_per_unit: 2 }
]
```

#### Pengurangan Stok Saat Penjualan

Ketika produk terjual:
```
Jika Banner terjual 10 unit:
- Stok Flexi dikurangi: 10 × 5 = 50 unit
- Stok Tinta dikurangi: 10 × 2 = 20 unit
```

---

## Ringkasan Konversi

| Field | Input User | Konversi | Database | Penggunaan |
|-------|-----------|----------|----------|------------|
| **Harga Jual** (Mode Dikunci) | 20.000 | Hapus format → integer | 20000 | Langsung × qty |
| **Harga Jual** (Mode Relatif) | 200.000 | Hapus format → integer | 200000 | **÷ 10000** untuk harga per cm² |
| **Jumlah Bahan** | 15 | Langsung integer | 15 | Langsung × qty produk |

---

## Catatan Penting

### ✅ **Keamanan Data**
- Semua input harga membersihkan karakter non-numerik
- Hanya menerima integer positif
- Validasi di client dan server

### 🔧 **Pembulatan Harga**
Ada fungsi custom rounding yang membulatkan ke ribuan terdekat:
```typescript
function customRounding(value: number): number {
  const ribuan = Math.floor(value / 1000) * 1000;
  const sisa = value - ribuan;
  if (sisa >= 1 && sisa <= 499) return ribuan;
  if (sisa >= 500 && sisa <= 999) return ribuan + 1000;
  return value;
}
```

Contoh pembulatan:
- 1.250 → 1.000
- 1.500 → 2.000
- 12.750 → 13.000

### 💡 **Minimum Price**
Untuk harga relatif, ada minimum Rp 10.000:
```typescript
return rounded < 10000 ? 10000 : rounded;
```

---

## File Terkait

1. **Form Input**: `src/components/ProductForm.tsx`
2. **Kalkulasi Harga**: `src/services/productPricing.ts`
3. **Database Service**: `src/services/databaseService.ts`
4. **Type Definition**: `src/hooks/useProducts.ts`

---

## FAQ

**Q: Mengapa harga jual dibagi 10000 pada mode relatif?**  
A: Ini adalah konversi untuk menghitung harga per cm². Angka 10000 adalah faktor konversi standar yang digunakan dalam sistem ini untuk mengubah harga total menjadi harga per satuan luas.

**Q: Apakah jumlah bahan per unit bisa desimal?**  
A: Tidak, sistem hanya menerima integer (bilangan bulat). Jika memerlukan pecahan, user harus mengkonversi manual (misalnya: 0.5 liter = 500 ml).

**Q: Apa bedanya "Kunci Harga" dan "Harga Relatif"?**  
A: 
- **Kunci Harga**: Harga fix, tidak berubah berdasarkan dimensi
- **Harga Relatif**: Harga dikalkulasi berdasarkan luas (panjang × lebar) dan harga per cm²

---

Dokumentasi ini dibuat pada: 8 Desember 2025
