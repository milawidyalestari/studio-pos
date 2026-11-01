# Update Program Settings - Tab Program

## Perubahan
Halaman Settings tab "Program" telah diperbarui dengan pengaturan baru yang lebih terstruktur.

## Fitur Baru

### 4 Card Pengaturan Terpisah

#### 1. **Nama Program & Logo**
- **Icon:** Building2
- **Fungsi:** Mengatur nama aplikasi dan logo yang ditampilkan di seluruh sistem
- **Field:** 
  - **Logo Aplikasi:** Upload gambar logo (PNG, JPG, SVG - Max 2MB)
    - Preview logo 128x128px dengan border dashed
    - Tombol remove logo (X) di pojok kanan atas
    - Tombol "Pilih Gambar" untuk upload
  - **Nama Aplikasi:** Input text (default: "Azuro")
  - **Preview:** Menampilkan kombinasi logo + nama aplikasi
- **Storage:** 
  - localStorage key `programName` - Nama aplikasi
  - localStorage key `programLogo` - Base64 encoded image
- **Validasi:**
  - File harus berupa gambar (image/*)
  - Ukuran maksimal 2MB
- **Keterangan:** Logo dan nama akan muncul di header, struk, dan nota

#### 2. **Mata Uang**
- **Icon:** DollarSign
- **Fungsi:** Pilih mata uang default untuk transaksi
- **Field:**
  - Mata Uang Default (dropdown)
- **Pilihan:**
  - IDR - Rupiah Indonesia
  - USD - US Dollar
  - EUR - Euro
  - SGD - Singapore Dollar
  - MYR - Malaysian Ringgit
- **Storage:** localStorage key `currency`
- **Keterangan:** Format tampilan akan disesuaikan dengan mata uang yang dipilih

#### 3. **Printer Struk**
- **Icon:** Printer
- **Fungsi:** Konfigurasi printer untuk mencetak struk transaksi
- **Field:**
  - **Ukuran Kertas:** Dropdown (58mm, 80mm, A4)
  - **Jenis Printer:** Dropdown (Direct, Custom)
  - **Jenis Port:** Dropdown (USB, LPT, COM, Network)
  - **Port:** Input text (contoh: USB001, LPT1, COM1)
- **Fitur:**
  - Tombol "Test Print" untuk test cetak
  - Grid layout 2 kolom untuk form
- **Storage:** 
  - localStorage key `printerPaperSize`
  - localStorage key `printerType`
  - localStorage key `printerPortType`
  - localStorage key `printerPort`
- **Keterangan:** Konfigurasi lengkap untuk printer thermal atau regular

#### 4. **Cash Drawer**
- **Icon:** CreditCard
- **Fungsi:** Konfigurasi cash drawer untuk membuka laci kasir otomatis
- **Field:**
  - **Port:** Input text (contoh: COM1, USB001)
  - **Code (Hex):** Input text dengan font mono (default: 1B7000C8)
- **Fitur:**
  - Tombol "Test Open" untuk test buka cash drawer
  - Info box dengan penjelasan default code ESC/POS
  - Grid layout 2 kolom untuk form
- **Storage:** 
  - localStorage key `cashDrawerPort`
  - localStorage key `cashDrawerCode`
- **Default Code:** 1B7000C8 (ESC p 0 200) - Standard ESC/POS command
- **Keterangan:** Code dalam format hexadecimal untuk perintah ESC/POS

## Implementasi Teknis

### File yang Diubah
- `src/components/settings/ProgramSettings.tsx`

### Dependencies
```typescript
import { Building2, DollarSign, Printer, CreditCard, Upload, X } from 'lucide-react';
```

### New Features
- **Logo Upload:** FileReader API untuk convert image ke base64
- **Image Preview:** Real-time preview logo yang diupload
- **Remove Logo:** Tombol X untuk hapus logo
- **Validation:** File type dan size validation

### State Management
Menggunakan:
- `useState` untuk state lokal
- `useEffect` untuk load settings dari localStorage
- `localStorage` untuk persistence

### Electron Integration
- Deteksi printer menggunakan `window.electron.getPrinters()`
- Fallback ke default printer list untuk web version

### Data Persistence
Semua pengaturan disimpan di localStorage:
```typescript
localStorage.setItem('programName', value);
localStorage.setItem('currency', value);
localStorage.setItem('printerStruk', value);
localStorage.setItem('cashRegister', value);
```

## UI/UX

### Layout
- 4 Card terpisah dengan spacing vertikal
- Setiap card memiliki:
  - Header dengan icon dan title
  - Description
  - Form field
  - Tombol test (untuk Printer & Cash Drawer)
- **Satu tombol "Simpan Semua Pengaturan"** di bagian paling bawah (kanan)

### Save Behavior
- Semua pengaturan disimpan sekaligus dengan satu tombol
- Tombol "Simpan Semua Pengaturan" berukuran large (size="lg")
- Padding horizontal 8 (px-8) untuk emphasis

### Toast Notification
Save action menampilkan toast notification:
```typescript
toast({
  title: "Berhasil",
  description: "Semua pengaturan program berhasil disimpan.",
});
```

## Penggunaan

### Load Settings
Settings akan otomatis di-load dari localStorage saat komponen mount.

### Save Settings
Klik tombol **"Simpan Semua Pengaturan"** di bagian paling bawah untuk menyimpan semua konfigurasi sekaligus.

### Test Functions
- **Test Print:** Klik untuk test cetak printer
- **Test Open:** Klik untuk test buka cash drawer

## Catatan
- Card sebelumnya (TransactionsTab) telah dihapus
- Pengaturan sekarang lebih modular dan mudah dikelola
- Setiap pengaturan memiliki card sendiri untuk clarity
- Support untuk Electron dan web version
