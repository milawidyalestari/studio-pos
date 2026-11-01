# Fix: Subtotal Kasir Menampilkan Angka dari Input Harga

## Masalah

Sebelumnya, ada inkonsistensi antara:
1. **Angka yang ditampilkan di input harga** (total price)
2. **Angka yang digunakan untuk menghitung subtotal** (bisa berbeda karena perhitungan ulang)

### Contoh Masalah:
```
User input:
- Quantity: 3
- Harga di input: Rp 100.000 (ditampilkan)

Tapi saat quantity berubah:
- Sistem mengalikan harga satuan dari database × quantity baru
- Input harga berubah otomatis
- User kehilangan kontrol atas harga yang diinput
```

## Solusi

### Perubahan Konsep

**Sebelum:**
- `productPrices[kode]` = Total price (harga × qty)
- Saat qty berubah → total price dikalkulasi ulang dari database price

**Sesudah:**
- `productPrices[kode]` = **Price per unit** (harga satuan)
- `currentTotalPrice` = **Calculated** (price per unit × qty)
- Input harga menampilkan `currentTotalPrice`
- Saat user edit input → sistem hitung balik ke price per unit

### Implementasi

#### 1. Ubah Variabel Calculation

```typescript
// Sebelum:
const currentPrice = productPrices[product.kode] !== undefined 
  ? productPrices[product.kode] 
  : product.hargaJual || 0;

// Sesudah:
const currentPricePerUnit = productPrices[product.kode] !== undefined 
  ? productPrices[product.kode] 
  : product.hargaJual || 0;
const currentTotalPrice = currentPricePerUnit * currentQty;
```

#### 2. Hapus Auto-calculation saat Quantity Berubah

**Sebelum:**
```typescript
onClick={() => {
  const newQty = currentQty + 1;
  const pricePerUnit = product.hargaJual || 0; // Dari database
  setProductQuantities(prev => ({
    ...prev,
    [product.kode]: newQty
  }));
  setProductPrices(prev => ({
    ...prev,
    [product.kode]: pricePerUnit * newQty // ❌ Overwrite user input
  }));
}}
```

**Sesudah:**
```typescript
onClick={() => {
  const newQty = currentQty + 1;
  setProductQuantities(prev => ({
    ...prev,
    [product.kode]: newQty
  }));
  // ✅ Tidak mengubah price per unit
  // Total akan otomatis terupdate karena calculated
}}
```

#### 3. Input Harga Menampilkan Total, Simpan Per Unit

```typescript
<Input
  type="text"
  value={currentTotalPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
  className="w-28 h-7 pl-7 pr-2 text-right text-sm"
  placeholder="0"
  onChange={(e) => {
    // Remove non-numeric characters except digits
    const numericValue = e.target.value.replace(/\D/g, '');
    const totalPrice = parseInt(numericValue) || 0;
    
    // ✅ Calculate price per unit from total
    const pricePerUnit = currentQty > 0 ? Math.round(totalPrice / currentQty) : 0;
    
    setProductPrices(prev => ({
      ...prev,
      [product.kode]: pricePerUnit // Simpan per unit
    }));
  }}
/>
```

#### 4. Simpan Price Per Unit ke Cart

```typescript
setCart([...cart, {
  kode: product.kode,
  nama: product.nama,
  hargaJual: currentPricePerUnit, // ✅ Price per unit
  qty: currentQty,
  isPriceEditable: false
}]);
```

## Cara Kerja Setelah Fix

### Skenario 1: User Ubah Quantity

```
Initial:
- Qty: 2
- Price per unit: Rp 50.000
- Total (displayed): Rp 100.000

User klik [+] untuk qty:
- Qty: 3
- Price per unit: Rp 50.000 (tidak berubah)
- Total (displayed): Rp 150.000 (auto calculated)

✅ Harga per unit tetap konsisten
✅ Total otomatis terupdate
```

### Skenario 2: User Ubah Harga Total

```
Initial:
- Qty: 3
- Price per unit: Rp 50.000
- Total (displayed): Rp 150.000

User edit input harga menjadi: Rp 180.000
- Qty: 3 (tidak berubah)
- Price per unit: Rp 60.000 (calculated: 180.000 / 3)
- Total (displayed): Rp 180.000

✅ Sistem hitung balik ke price per unit
✅ Saat qty berubah, akan gunakan Rp 60.000 sebagai base
```

### Skenario 3: User Ubah Quantity Setelah Edit Harga

```
After editing price:
- Qty: 3
- Price per unit: Rp 60.000
- Total (displayed): Rp 180.000

User klik [+] untuk qty:
- Qty: 4
- Price per unit: Rp 60.000 (tetap dari user input)
- Total (displayed): Rp 240.000 (60.000 × 4)

✅ Harga yang diinput user tetap dipertahankan
✅ Total dikalkulasi dari harga user, bukan database
```

## Perhitungan Subtotal

### Formula

```typescript
const calculateSubtotal = () => {
  return cart.reduce((sum, item) => {
    // Use manual total if available, otherwise calculate from price * qty
    return sum + (item.manualTotal ?? (item.hargaJual * item.qty));
  }, 0);
};
```

### Breakdown

Untuk setiap item di cart:
1. **Cek manual total** (untuk produk tanpa harga tetap)
2. **Jika tidak ada**, kalkulasi: `hargaJual × qty`
3. **hargaJual** = price per unit yang disimpan
4. **qty** = quantity yang disimpan

### Contoh Perhitungan

```
Cart:
1. Mug Custom
   - hargaJual: 50.000 (per unit)
   - qty: 3
   - subtotal: 50.000 × 3 = 150.000

2. Spanduk 2x1
   - hargaJual: 60.000 (per unit, user edited)
   - qty: 4
   - subtotal: 60.000 × 4 = 240.000

3. Jasa Desain
   - manualTotal: 200.000 (custom input)
   - subtotal: 200.000

Total Subtotal: 150.000 + 240.000 + 200.000 = 590.000
```

## Keuntungan Fix Ini

### 1. **Konsistensi Harga**
- Harga yang diinput user tetap dipertahankan
- Tidak di-override saat quantity berubah

### 2. **Transparansi**
- Yang ditampilkan = yang dihitung
- Tidak ada "hidden calculation"

### 3. **Fleksibilitas**
- User bisa edit total price
- Sistem otomatis hitung price per unit
- Saat qty berubah, gunakan price per unit yang sudah diedit

### 4. **Akurasi Subtotal**
- Subtotal = sum of (price per unit × qty)
- Sesuai dengan yang ditampilkan di input

## Testing

### Test Case 1: Ubah Quantity

1. Pilih produk dengan harga Rp 50.000
2. Set quantity = 2
3. **Expected:** Input harga menampilkan Rp 100.000
4. Klik [+] untuk quantity
5. **Expected:** Input harga menampilkan Rp 150.000 (50.000 × 3)

### Test Case 2: Edit Harga Manual

1. Pilih produk dengan harga Rp 50.000
2. Set quantity = 3
3. Input harga menampilkan Rp 150.000
4. Edit input harga menjadi Rp 180.000
5. **Expected:** Price per unit = Rp 60.000 (180.000 / 3)
6. Klik [+] untuk quantity
7. **Expected:** Input harga menampilkan Rp 240.000 (60.000 × 4)

### Test Case 3: Subtotal Calculation

1. Tambahkan 3 produk ke cart:
   - Produk A: Rp 50.000 × 2 = Rp 100.000
   - Produk B: Rp 75.000 × 3 = Rp 225.000
   - Produk C: Rp 100.000 × 1 = Rp 100.000
2. **Expected:** Subtotal = Rp 425.000
3. Cek di UI: Subtotal harus sama dengan Rp 425.000

### Test Case 4: Edit Harga Lalu Tambah ke Cart

1. Pilih produk dengan harga Rp 50.000
2. Set quantity = 2
3. Edit input harga menjadi Rp 120.000
4. Tambahkan ke cart
5. **Expected:** 
   - Cart item: hargaJual = Rp 60.000, qty = 2
   - Subtotal contribution: Rp 120.000

## Edge Cases

### 1. Quantity = 0

```typescript
const pricePerUnit = currentQty > 0 ? Math.round(totalPrice / currentQty) : 0;
```

Jika qty = 0, price per unit = 0 (tidak divide by zero)

### 2. Harga Tidak Bulat

```typescript
Math.round(totalPrice / currentQty)
```

Pembulatan ke integer terdekat untuk menghindari desimal

### 3. Input Kosong

```typescript
const totalPrice = parseInt(numericValue) || 0;
```

Jika input kosong, default ke 0

## Changelog

**Date:** 2025-11-03

**Changes:**
- ✅ Fixed subtotal to display and calculate based on actual input values
- ✅ Separated price per unit from total price
- ✅ Removed auto-recalculation when quantity changes
- ✅ User-edited prices are now preserved
- ✅ Input displays total price, stores price per unit

**Impact:**
- Subtotal now accurately reflects what's displayed in price inputs
- User has full control over pricing
- No more unexpected price changes when adjusting quantity
- Better UX for manual price adjustments
