# Print Nota Separation - Implementation Summary

## Overview
Berhasil memisahkan halaman print nota untuk kasir dan orderan menjadi dua komponen yang independen.

## Changes Made

### 1. New Component: CashierNotaPreview
**File:** `src/components/print/PrintPreviews.tsx`

- **Dibuat komponen baru** `CashierNotaPreview` yang khusus untuk transaksi kasir
- **Fitur:**
  - Menampilkan Transaction ID (bukan Order Number)
  - Menampilkan tanggal dan waktu transaksi
  - Tidak menampilkan ukuran produk (karena kasir tidak ada ukuran)
  - Menampilkan subtotal, diskon, PPN, total, bayar, dan kembalian
  - Menampilkan metode pembayaran dan nama kasir
  - Status selalu "LUNAS" (karena kasir langsung bayar penuh)
  - Menggunakan logo dan footer dari struk settings

### 2. Updated: NotaPreview (untuk Order)
**File:** `src/components/print/PrintPreviews.tsx`

- **Tetap digunakan** untuk print nota dari halaman Order/Orderan
- **Fitur:**
  - Menampilkan Order Number dan Customer Name
  - Menampilkan ukuran produk (panjang x lebar)
  - Menampilkan deadline estimasi
  - Support partial payment (DP, pelunasan, sisa)
  - Status "LUNAS" atau sisa pembayaran
  - Support item selection (bisa pilih item mana yang di-print)

### 3. Updated: PrintOverlay Component
**File:** `src/components/PrintOverlay.tsx`

**Changes:**
- Import `CashierNotaPreview` component
- Update `printType` prop type: tambah `'cashier-nota'`
- Update `getPreviewContent()`: tambah case untuk `'cashier-nota'`
- Update conditional rendering: tambah `printType === 'cashier-nota'`
- Update title display: 
  - `'nota'` → "Print Nota (Order)"
  - `'cashier-nota'` → "Print Nota (Kasir)"
- Update `generatePrintContent()`: tambah HTML generation untuk `'cashier-nota'`

### 4. Updated: Print Service
**File:** `src/services/printService.ts`

**Changes:**
- Update `PrintJob` interface type: `'spk' | 'receipt' | 'nota' | 'cashier-nota' | 'pelunasan'`

### 5. Updated: Cashier Page
**File:** `src/pages/Cashier.tsx`

**Changes:**
- Update `printType` dari `"nota"` menjadi `"cashier-nota"`
- Update title dari `"Print Nota"` menjadi `"Print Nota (Kasir)"`

## Key Differences

### Cashier Nota vs Order Nota

| Feature | Cashier Nota | Order Nota |
|---------|-------------|------------|
| ID Display | Transaction ID | Order Number |
| Customer Info | - | ✓ Customer Name |
| Product Size | ✗ | ✓ (panjang x lebar) |
| Deadline | ✗ | ✓ Estimasi |
| Payment | Full (Lunas) | Partial (DP, Pelunasan, Sisa) |
| Item Selection | All items | Selectable items |
| Time Display | ✓ Date & Time | ✓ Date only |
| Change Amount | ✓ | ✗ |

## Files Modified

1. `src/components/print/PrintPreviews.tsx` - Added CashierNotaPreview
2. `src/components/PrintOverlay.tsx` - Added cashier-nota support
3. `src/services/printService.ts` - Updated PrintJob type
4. `src/pages/Cashier.tsx` - Changed to use cashier-nota

## Testing Checklist

- [ ] Print nota dari halaman Kasir menampilkan format kasir
- [ ] Print nota dari halaman Order menampilkan format order
- [ ] Print nota dari halaman Orderan menampilkan format order
- [ ] Print nota dari halaman Transaction menampilkan format order
- [ ] Cashier nota menampilkan Transaction ID
- [ ] Order nota menampilkan Order Number
- [ ] Cashier nota tidak menampilkan ukuran produk
- [ ] Order nota menampilkan ukuran produk
- [ ] Cashier nota menampilkan kembalian
- [ ] Order nota menampilkan sisa pembayaran
- [ ] Logo dan footer muncul di kedua jenis nota

## Benefits

1. **Separation of Concerns**: Kasir dan Order punya format nota yang berbeda sesuai kebutuhan
2. **Independent**: Perubahan di satu nota tidak mempengaruhi yang lain
3. **Maintainable**: Lebih mudah maintain karena terpisah
4. **Clear**: Lebih jelas perbedaan antara nota kasir dan nota order
5. **Flexible**: Bisa customize masing-masing sesuai kebutuhan

## Struk Settings Integration

Print Nota Kasir sekarang **fully integrated** dengan Struk Settings:

### Settings yang Diterapkan:

1. **Logo** (`strukSettings.struk.logo.url`)
   - Ditampilkan di bagian atas nota jika ada
   - Conditional rendering: hanya tampil jika URL tidak kosong

2. **Header** (`strukSettings.struk.showHeader` & `strukSettings.struk.headerText`)
   - Toggle on/off via `showHeader`
   - Custom text via `headerText`
   - Contoh: "Studio POS", "TOKO SAYA", dll

3. **Business Info** (`strukSettings.struk.showBusinessInfo` & `strukSettings.struk.businessInfo`)
   - **NEW**: Toggle on/off via `showBusinessInfo`
   - Menampilkan: name, address, phone, website
   - Data diambil dari `strukSettings.struk.businessInfo`

4. **Footer** (`strukSettings.struk.showFooter` & `strukSettings.struk.footerText`)
   - Toggle on/off via `showFooter`
   - Custom text via `footerText`
   - Support multi-line text

5. **Lunas Logo** (`strukSettings.struk.showLunasLogo` & `strukSettings.struk.lunasLogo.url`)
   - Toggle on/off via `showLunasLogo`
   - Ditampilkan di bagian bawah nota
   - Untuk kasir selalu tampil karena selalu lunas

### Cara Mengatur:

1. Buka **Settings** → **Struk Settings**
2. Atur semua konfigurasi sesuai kebutuhan:
   - Upload logo (opsional)
   - Set header text
   - Toggle show/hide business info
   - Atur business info (nama, alamat, telp, website)
   - Set footer text
   - Upload lunas logo (opsional)
3. Simpan settings
4. Print nota kasir akan otomatis menggunakan settings tersebut

## Notes

- Nota kasir selalu menampilkan status "LUNAS" karena transaksi kasir langsung bayar penuh
- Nota order bisa menampilkan status "LUNAS" atau sisa pembayaran tergantung pembayaran
- **Nota kasir menggunakan Struk Settings** untuk semua konfigurasi tampilan
- Nota order menggunakan kombinasi Struk Settings dan Nota Settings
- Template literal syntax sudah diperbaiki untuk menghindari error
- Business info bisa di-toggle on/off sesuai kebutuhan
