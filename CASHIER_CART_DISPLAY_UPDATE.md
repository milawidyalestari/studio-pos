# Update: Tampilan Harga di Keranjang Kasir

## Perubahan

Mengubah tampilan harga di keranjang kasir agar menampilkan **total harga** (qty × harga satuan) yang konsisten dengan input harga, bukan hanya harga satuan.

## Sebelum

```
┌─────────────────────────────────────┐
│ Mug Custom              Rp 50.000  🗑│
└─────────────────────────────────────┘
```

**Masalah:**
- Hanya menampilkan harga satuan (Rp 50.000)
- Tidak jelas berapa quantity
- Tidak konsisten dengan input harga yang menampilkan total

## Sesudah

```
┌─────────────────────────────────────┐
│ Mug Custom             Rp 150.000  🗑│
│ 3x @ Rp 50.000                      │
└─────────────────────────────────────┘
```

**Perbaikan:**
- ✅ Menampilkan total harga (Rp 150.000)
- ✅ Menampilkan quantity dan harga satuan (3x @ Rp 50.000)
- ✅ Konsisten dengan input harga
- ✅ Lebih informatif

## Implementasi

### Kode Sebelum

```tsx
{/* Nama Produk */}
<div className="flex-1">
  <p className="font-medium text-sm">{item.nama}</p>
</div>

{/* Harga */}
<div className="min-w-[120px] text-right">
  <p className="font-semibold text-sm">
    {formatCurrency(item.hargaJual)}  {/* ❌ Hanya harga satuan */}
  </p>
</div>
```

### Kode Sesudah

```tsx
{/* Nama Produk */}
<div className="flex-1">
  <p className="font-medium text-sm">{item.nama}</p>
  <p className="text-xs text-gray-500">
    {item.qty}x @ {formatCurrency(item.hargaJual)}
  </p>
</div>

{/* Total Harga */}
<div className="min-w-[120px] text-right">
  <p className="font-semibold text-sm">
    {formatCurrency(item.manualTotal ?? (item.hargaJual * item.qty))}
  </p>
</div>
```

## Detail Perubahan

### 1. Tambah Info Quantity

```tsx
<p className="text-xs text-gray-500">
  {item.qty}x @ {formatCurrency(item.hargaJual)}
</p>
```

**Menampilkan:**
- `item.qty` = Jumlah quantity
- `item.hargaJual` = Harga per unit
- Format: "3x @ Rp 50.000"

### 2. Ubah Harga Menjadi Total

```tsx
{formatCurrency(item.manualTotal ?? (item.hargaJual * item.qty))}
```

**Logic:**
- Jika ada `manualTotal` → gunakan itu (untuk produk custom price)
- Jika tidak → kalkulasi `hargaJual × qty`

## Konsistensi dengan Input Harga

### Input Harga (saat memilih produk)

```
┌──────────────────────────────────┐
│ ☑ Mug Custom                     │
│   Rp 50.000                      │
│   [-] [3] [+] [Rp 150.000] [→]  │
└──────────────────────────────────┘
```

Input menampilkan: **Rp 150.000** (total)

### Keranjang (setelah ditambahkan)

```
┌─────────────────────────────────────┐
│ Mug Custom             Rp 150.000  🗑│
│ 3x @ Rp 50.000                      │
└─────────────────────────────────────┘
```

Keranjang menampilkan: **Rp 150.000** (total) ✅

**Konsisten!**

## Contoh Tampilan

### Contoh 1: Produk Normal

```
┌─────────────────────────────────────┐
│ Spanduk 2x1            Rp 200.000  🗑│
│ 2x @ Rp 100.000                     │
└─────────────────────────────────────┘
```

- Quantity: 2
- Harga satuan: Rp 100.000
- Total: Rp 200.000

### Contoh 2: Produk dengan Harga Diedit

```
┌─────────────────────────────────────┐
│ Mug Custom             Rp 180.000  🗑│
│ 3x @ Rp 60.000                      │
└─────────────────────────────────────┘
```

- Quantity: 3
- Harga satuan: Rp 60.000 (user edited dari Rp 50.000)
- Total: Rp 180.000

### Contoh 3: Produk dengan Manual Total

```
┌─────────────────────────────────────┐
│ Jasa Desain            Rp 250.000  🗑│
│ 1x @ Rp 0                           │
└─────────────────────────────────────┘
```

- Quantity: 1
- Harga satuan: Rp 0 (tidak ada harga tetap)
- Total: Rp 250.000 (manual input)

## Perhitungan Subtotal

Subtotal tetap menggunakan formula yang sama:

```typescript
const calculateSubtotal = () => {
  return cart.reduce((sum, item) => {
    return sum + (item.manualTotal ?? (item.hargaJual * item.qty));
  }, 0);
};
```

**Contoh:**

```
Cart:
┌─────────────────────────────────────┐
│ Mug Custom             Rp 150.000  🗑│
│ 3x @ Rp 50.000                      │
├─────────────────────────────────────┤
│ Spanduk 2x1            Rp 200.000  🗑│
│ 2x @ Rp 100.000                     │
├─────────────────────────────────────┤
│ Jasa Desain            Rp 250.000  🗑│
│ 1x @ Rp 0                           │
└─────────────────────────────────────┘

Subtotal: Rp 600.000
```

Perhitungan:
- Mug: 50.000 × 3 = 150.000
- Spanduk: 100.000 × 2 = 200.000
- Jasa: 250.000 (manual)
- **Total: 600.000** ✅

## Styling

### Nama Produk
- Font: medium, size: sm
- Warna: default (hitam)

### Info Quantity & Harga Satuan
- Font: regular, size: xs
- Warna: gray-500 (abu-abu)
- Format: "{qty}x @ {harga}"

### Total Harga
- Font: semibold, size: sm
- Warna: default (hitam)
- Alignment: right
- Min width: 120px

## Benefits

1. **✅ Konsistensi**
   - Harga di keranjang = harga di input
   - User tidak bingung

2. **✅ Transparansi**
   - Jelas berapa quantity
   - Jelas berapa harga satuan
   - Jelas berapa total

3. **✅ Informasi Lengkap**
   - Satu pandang langsung tahu semua info
   - Tidak perlu kalkulasi manual

4. **✅ UX Lebih Baik**
   - Mudah dipahami
   - Mudah diverifikasi
   - Mudah di-review sebelum checkout

## Testing

### Test Case 1: Produk Normal

1. Tambahkan produk Rp 50.000 dengan qty 3
2. **Expected di keranjang:**
   - Nama: "Mug Custom"
   - Info: "3x @ Rp 50.000"
   - Total: "Rp 150.000"

### Test Case 2: Edit Harga

1. Pilih produk Rp 50.000, qty 3
2. Edit input harga menjadi Rp 180.000
3. Tambahkan ke keranjang
4. **Expected di keranjang:**
   - Nama: "Mug Custom"
   - Info: "3x @ Rp 60.000"
   - Total: "Rp 180.000"

### Test Case 3: Multiple Items

1. Tambahkan 3 produk berbeda
2. **Expected:**
   - Setiap item menampilkan total yang benar
   - Subtotal = sum of all totals
   - Konsisten dengan perhitungan

## Changelog

**Date:** 2025-11-03

**Changes:**
- ✅ Changed cart item display to show total price instead of unit price
- ✅ Added quantity and unit price info below product name
- ✅ Improved visual consistency with input price display
- ✅ Better UX with more complete information

**Impact:**
- Cart now displays total price (qty × unit price)
- Users can see quantity, unit price, and total at a glance
- Consistent with input price display
- Better transparency and user experience
