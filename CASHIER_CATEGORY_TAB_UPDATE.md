# Update: Tab Kategori di Halaman Kasir - Logika Sama dengan Tab Produk

## Masalah

Di halaman Kasir, tab Kategori memiliki UI dan logika yang berbeda dengan tab Produk:
- **Tab Produk**: Ada kontrol quantity (tombol +/-), input harga total, dan perhitungan otomatis
- **Tab Kategori**: Hanya ada input harga sederhana tanpa kontrol quantity

User ingin tab Kategori memiliki logika yang **sama persis** dengan tab Produk untuk konsistensi UX.

## Solusi yang Diimplementasikan

### 1. Menambahkan State untuk Quantity Kategori

**File**: `src/pages/Cashier.tsx`

```typescript
// SEBELUM
const [selectedCategories, setSelectedCategories] = useState<Record<string, boolean>>({});
const [categoryPrices, setCategoryPrices] = useState<Record<string, string>>({});

// SESUDAH
const [selectedCategories, setSelectedCategories] = useState<Record<string, boolean>>({});
const [categoryPrices, setCategoryPrices] = useState<Record<string, string>>({});
const [categoryQuantities, setCategoryQuantities] = useState<Record<string, number>>({});
```

### 2. Update UI Tab Kategori

Menambahkan komponen yang sama dengan tab Produk:

#### a. **Quantity Controls** (Tombol +/- dan Input)
```typescript
<div className="flex items-center gap-1">
  <Button onClick={() => /* decrease qty */}>
    <Minus className="w-3 h-3" />
  </Button>
  
  <Input 
    type="text"
    value={currentQty.toString()}
    onChange={/* handle qty change */}
  />
  
  <Button onClick={() => /* increase qty */}>
    <Plus className="w-3 h-3" />
  </Button>
</div>
```

#### b. **Price Input (Total Price)**
```typescript
<div className="relative">
  <span className="absolute left-2 top-1/2 -translate-y-1/2">Rp</span>
  <Input
    type="text"
    value={currentTotalPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
    onChange={(e) => {
      const totalPrice = parseInt(e.target.value.replace(/\D/g, '')) || 0;
      const pricePerUnit = currentQty > 0 ? Math.round(totalPrice / currentQty) : 0;
      setCategoryPrices(prev => ({
        ...prev,
        [category.id]: formatCurrencyInput(pricePerUnit)
      }));
    }}
  />
</div>
```

#### c. **Tombol Tambah ke Keranjang**
```typescript
<Button
  onClick={() => {
    const price = parseCurrencyInput(categoryPrices[category.id] || '0');
    
    if (price <= 0) {
      showErrorNotification('Masukkan harga yang valid');
      return;
    }
    
    const existingItem = cart.find(item => item.kode === category.code);
    
    if (existingItem) {
      setCart(cart.map(item =>
        item.kode === category.code
          ? { ...item, qty: item.qty + currentQty, hargaJual: price }
          : item
      ));
    } else {
      setCart([...cart, {
        kode: category.code,
        nama: category.category_name,
        hargaJual: price,
        qty: currentQty,
        isPriceEditable: false
      }]);
    }
    
    // Reset state
    setSelectedCategories(prev => ({ ...prev, [category.id]: false }));
    setCategoryPrices(prev => ({ ...prev, [category.id]: '' }));
    setCategoryQuantities(prev => ({ ...prev, [category.id]: 1 }));
  }}
  disabled={currentTotalPrice <= 0}
>
  <ArrowRight className="w-4 h-4" />
</Button>
```

### 3. Menghapus Fungsi Lama

Fungsi `handleAddCategoryToCart` yang lama sudah tidak digunakan dan telah dihapus karena logikanya sudah dipindahkan ke inline onClick button.

## Fitur yang Ditambahkan

### 1. **Kontrol Quantity**
- ➖ **Tombol Minus**: Mengurangi quantity (minimum 1)
- **Input Quantity**: User bisa ketik langsung jumlah yang diinginkan
- ➕ **Tombol Plus**: Menambah quantity

### 2. **Input Harga Total**
- User memasukkan **harga total** (bukan harga per unit)
- Sistem otomatis menghitung harga per unit: `pricePerUnit = totalPrice / quantity`
- Format otomatis dengan separator titik (1.000, 10.000, dst)
- Prefix "Rp" di depan input

### 3. **Perhitungan Otomatis**
```
currentTotalPrice = currentPricePerUnit × currentQty
```

Ketika user mengubah:
- **Quantity**: Total price otomatis terupdate
- **Total Price**: Price per unit otomatis terhitung ulang

### 4. **Validasi**
- Tombol "Tambah" disabled jika total price ≤ 0
- Error notification jika user coba tambah tanpa harga valid
- Quantity minimum 1 (tidak bisa 0 atau negatif)

## Cara Kerja

### Skenario 1: User Centang Kategori dan Atur Quantity

1. User centang checkbox kategori "Spanduk"
2. Kontrol quantity dan price muncul
3. User klik tombol **+** untuk set quantity = 5
4. User input harga total: Rp 500.000
5. Sistem hitung: `pricePerUnit = 500.000 / 5 = 100.000`
6. User klik tombol ➡️ (tambah ke keranjang)
7. Item masuk keranjang:
   - Nama: "Spanduk"
   - Quantity: 5
   - Harga per unit: Rp 100.000
   - Total: Rp 500.000

### Skenario 2: User Ubah Quantity Setelah Input Harga

1. User centang kategori "Banner"
2. User input harga total: Rp 300.000 (qty default = 1)
3. Sistem: `pricePerUnit = 300.000 / 1 = 300.000`
4. User ubah quantity jadi 3
5. Display berubah: Total = Rp 900.000 (300.000 × 3)
6. User klik tambah ke keranjang
7. Item masuk dengan qty 3 @ Rp 300.000 = Rp 900.000

### Skenario 3: User Input Quantity Manual

1. User centang kategori "Stiker"
2. User klik input quantity dan ketik "10"
3. User input harga total: Rp 200.000
4. Sistem: `pricePerUnit = 200.000 / 10 = 20.000`
5. Item masuk keranjang: 10 × Rp 20.000 = Rp 200.000

## Perbandingan Sebelum vs Sesudah

| Fitur | Sebelum | Sesudah |
|-------|---------|---------|
| **Quantity Control** | ❌ Tidak ada | ✅ Ada (tombol +/- dan input) |
| **Default Quantity** | ❌ Selalu 1 | ✅ Default 1, bisa diubah |
| **Input Harga** | Simple input | ✅ Input total dengan format Rp |
| **Perhitungan** | Manual | ✅ Otomatis (total = qty × price) |
| **Validasi** | Basic | ✅ Lengkap dengan error notification |
| **UX Consistency** | ❌ Berbeda dengan tab Produk | ✅ Sama dengan tab Produk |

## File yang Dimodifikasi

### `src/pages/Cashier.tsx`

**Perubahan**:
1. **Baris 50**: Menambahkan state `categoryQuantities`
2. **Baris 888-1078**: Update UI tab Kategori dengan kontrol quantity dan price
3. **Baris 261-283**: Menghapus fungsi `handleAddCategoryToCart` yang lama

## Benefits

1. ✅ **Konsistensi UX**: Tab Produk dan Kategori sekarang punya UI/UX yang sama
2. ✅ **Lebih Fleksibel**: User bisa set quantity sebelum tambah ke keranjang
3. ✅ **Perhitungan Otomatis**: Tidak perlu hitung manual harga per unit
4. ✅ **Error Handling**: Validasi dan notifikasi error yang jelas
5. ✅ **User Friendly**: Tombol +/- memudahkan adjust quantity

## Testing

### Test Case 1: Tambah Kategori dengan Quantity Default
1. Centang kategori
2. Input harga total: Rp 100.000
3. Klik tambah (qty = 1 default)
4. **Expected**: Item masuk keranjang dengan 1 × Rp 100.000

### Test Case 2: Tambah Kategori dengan Quantity Custom
1. Centang kategori
2. Klik + sampai qty = 5
3. Input harga total: Rp 500.000
4. Klik tambah
5. **Expected**: Item masuk keranjang dengan 5 × Rp 100.000 = Rp 500.000

### Test Case 3: Ubah Quantity Setelah Input Harga
1. Centang kategori
2. Input harga total: Rp 200.000 (qty = 1)
3. Ubah qty jadi 2
4. **Expected**: Display berubah jadi Rp 400.000 (200.000 × 2)

### Test Case 4: Input Quantity Manual
1. Centang kategori
2. Klik input quantity, ketik "15"
3. Input harga total: Rp 300.000
4. **Expected**: Price per unit = Rp 20.000 (300.000 / 15)

### Test Case 5: Validasi Harga Kosong
1. Centang kategori
2. Jangan isi harga (biarkan kosong)
3. Klik tambah
4. **Expected**: Tombol disabled, tidak bisa diklik

### Test Case 6: Item Sudah Ada di Keranjang
1. Tambah kategori "Banner" qty 2
2. Centang lagi kategori "Banner"
3. Set qty 3, input harga
4. Klik tambah
5. **Expected**: Quantity di keranjang bertambah jadi 5 (2 + 3)

## Catatan Penting

1. **Harga yang Disimpan**: Sistem menyimpan **harga per unit**, bukan harga total
2. **Reset State**: Setelah tambah ke keranjang, checkbox, quantity, dan price di-reset
3. **Format Harga**: Otomatis format dengan separator titik untuk ribuan
4. **Minimum Quantity**: Tidak bisa kurang dari 1
5. **Perhitungan**: Pembulatan menggunakan `Math.round()` untuk harga per unit

## Kesimpulan

Update ini membuat tab Kategori memiliki fitur dan UX yang **sama persis** dengan tab Produk, meningkatkan konsistensi dan kemudahan penggunaan aplikasi kasir. User sekarang bisa dengan mudah mengatur quantity dan harga untuk item kategori sebelum menambahkannya ke keranjang.
