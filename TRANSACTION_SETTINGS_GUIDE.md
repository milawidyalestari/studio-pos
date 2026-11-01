# Panduan Pengaturan Transaksi

## Deskripsi
Tab **Transaksi** di halaman Settings menyediakan berbagai pengaturan untuk mengontrol perilaku sistem dalam proses transaksi dan pembelian.

## Lokasi
**Settings → Transaksi**

## Fitur-Fitur Pengaturan

### 1. Pengaturan User dan Akses
- **Aktifkan User Login**: Mengharuskan user untuk login sebelum menggunakan sistem
- **Aktifkan Otentikasi Admin untuk Edit/Hapus Transaksi**: Memerlukan autentikasi admin untuk mengubah atau menghapus transaksi

### 2. Pengaturan Harga dan Diskon
- **Update Harga Master saat Transaksi Pembelian**: Otomatis memperbarui harga master ketika ada transaksi pembelian baru
- **Izinkan user bisa edit harga jual**: Memberikan izin kepada user untuk mengubah harga jual
- **Izinkan user bisa edit diskon penjualan**: Memberikan izin kepada user untuk mengubah diskon penjualan

### 3. Pengaturan Stok dan Inventory
- **Izinkan stok minus saat penjualan**: Memungkinkan transaksi penjualan meskipun stok habis (minus)

### 4. Pengaturan Akuntansi
- **Hubungkan Semua Transaksi dengan Transaksi Kas**: Mengintegrasikan semua transaksi dengan sistem kas

### 5. Pengaturan Tampilan
- **Tampilkan Semua Data ketika membuka Master Data**: Menampilkan semua data secara default saat membuka master data
- **Aktifkan Foto/Gambar Barang**: Mengaktifkan fitur upload dan tampilan foto untuk produk

### 6. Pengaturan File Upload
- **Lokasi Upload Files**: Menentukan direktori penyimpanan untuk file upload (foto produk, dokumen, dll)
- Tombol browse untuk memilih folder dengan mudah

### 7. Pengaturan Pembulatan
- **Pembulatan Nominal**: Mengatur pembulatan untuk nilai nominal transaksi (contoh: 0, 100, 1000)
- **Pembulatan Dimensi Minimal**: Mengatur pembulatan untuk dimensi minimal produk

### 8. Pengaturan Monitor Order
- **Urutan Status Monitor**: Menentukan urutan tampilan order di monitor
  - No Order terlamai
  - No Order terbaru
  - Deadline terdekat

### 9. Pengaturan Member
- **Cek Masa Aktif Member**: Mengaktifkan pengecekan masa aktif membership customer

## Cara Menggunakan

### Mengaktifkan/Menonaktifkan Fitur
1. Buka **Settings → Transaksi**
2. Centang atau hilangkan centang pada fitur yang diinginkan
3. Klik tombol **Simpan Pengaturan Transaksi**

### Mengatur Lokasi Upload
1. Klik tombol **...** di sebelah field "Lokasi Upload Files"
2. Pilih folder yang diinginkan
3. Klik **Simpan Pengaturan Transaksi**

### Mengatur Pembulatan
1. Masukkan nilai pembulatan yang diinginkan (contoh: 100 untuk pembulatan ke ratusan)
2. Klik **Simpan Pengaturan Transaksi**

## Penyimpanan Data
Semua pengaturan disimpan di **localStorage** browser dengan prefix `transaction_`:
- `transaction_enableUserLogin`
- `transaction_updateMasterPrice`
- `transaction_allowEditPrice`
- `transaction_allowEditDiscount`
- `transaction_linkAllTransactionsWithCash`
- `transaction_allowMinusStock`
- `transaction_showAllDataOnMasterDataChange`
- `transaction_enableAdminAuth`
- `transaction_enablePhotoImage`
- `transaction_uploadPath`
- `transaction_nominalRounding`
- `transaction_minimalDimensionRounding`
- `transaction_monitorStatusOrder`
- `transaction_checkMemberExpiry`

## Permission Required
Untuk mengakses tab Transaksi, user harus memiliki permission:
- **Menu**: Settings
- **Action**: transaction_settings

## Setup Permission

### Untuk PostgreSQL/Supabase
Jalankan migration file:
```bash
supabase db execute --file supabase/migrations/20250102000001_add_transaction_settings_permission.sql
```

Atau gunakan script batch:
```bash
scripts\add-transaction-settings-permission.bat
```

### Untuk SQLite
Jalankan SQL berikut:
```sql
INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Settings', 'transaction_settings', 1, datetime('now')),
  ('Manager', 'Settings', 'transaction_settings', 1, datetime('now'));
```

## Default Values
- **Aktifkan User Login**: ✓ Aktif
- **Update Harga Master saat Transaksi Pembelian**: ✓ Aktif
- **Izinkan user bisa edit harga jual**: ✓ Aktif
- **Izinkan user bisa edit diskon penjualan**: ✗ Tidak Aktif
- **Hubungkan Semua Transaksi dengan Transaksi Kas**: ✓ Aktif
- **Izinkan stok minus saat penjualan**: ✗ Tidak Aktif
- **Tampilkan Semua Data ketika membuka Master Data**: ✓ Aktif
- **Aktifkan Otentikasi Admin untuk Edit/Hapus Transaksi**: ✓ Aktif
- **Aktifkan Foto/Gambar Barang**: ✗ Tidak Aktif
- **Pembulatan Nominal**: 0
- **Pembulatan Dimensi Minimal**: 0
- **Urutan Status Monitor**: No Order terlamai
- **Cek Masa Aktif Member**: ✗ Tidak Aktif

## Catatan
- Pengaturan ini bersifat global dan akan mempengaruhi semua user yang menggunakan aplikasi
- Perubahan pengaturan akan langsung berlaku setelah disimpan
- Beberapa pengaturan mungkin memerlukan refresh halaman untuk berlaku sepenuhnya
- Fitur pemilihan folder hanya tersedia di aplikasi Electron (desktop), tidak tersedia di versi web

## Troubleshooting

### Tab Transaksi tidak muncul
- Pastikan user memiliki permission `transaction_settings`
- Jalankan script permission yang disediakan
- Logout dan login kembali

### Pengaturan tidak tersimpan
- Periksa console browser untuk error
- Pastikan localStorage tidak penuh atau diblokir
- Clear cache browser dan coba lagi

### Folder browser tidak berfungsi
- Fitur ini hanya tersedia di aplikasi desktop (Electron)
- Pastikan Electron API sudah diimplementasi dengan benar
- Untuk versi web, masukkan path secara manual
