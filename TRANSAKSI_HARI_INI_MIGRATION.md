# Migrasi Fitur "Transaksi Hari Ini" dari Kasir ke Finance

## Ringkasan Perubahan

Fitur "Transaksi Hari Ini" telah dipindahkan dari halaman **Kasir** ke halaman **Keuangan** (Finance) dalam tab **Dashboard**.

## Perubahan yang Dilakukan

### 1. Halaman Finance (`src/pages/Finance.tsx`)

**Penambahan:**
- Import icon `History` dari lucide-react
- Hook `recentCashierTransactions` untuk mengambil transaksi kasir hari ini
- Komponen card "Transaksi Kasir Hari Ini" di dalam `DashboardTab`

**Fitur yang Ditampilkan:**
- Daftar transaksi kasir hari ini (maksimal 10 transaksi terbaru)
- Detail setiap transaksi:
  - Kode transaksi
  - Waktu transaksi
  - Deskripsi
  - Total pembayaran
  - Metode pembayaran
  - Subtotal, diskon, PPN, kembalian (jika ada)
  - Daftar item yang dibeli

### 2. Halaman Kasir (`src/pages/Cashier.tsx`)

**Penghapusan:**
- State `showRecentTransactions`
- Hook `recentCashierTransactions`
- Tombol "Transaksi Hari Ini" di header
- Modal popup untuk menampilkan transaksi hari ini
- Import icon `History` dan `X` yang tidak lagi digunakan

## Lokasi Fitur Baru

Untuk melihat transaksi kasir hari ini:
1. Buka menu **Keuangan** dari sidebar
2. Pastikan tab **Dashboard** aktif (tab default)
3. Scroll ke bawah untuk melihat card "Transaksi Kasir Hari Ini"

## Keuntungan Migrasi

1. **Konsolidasi Data Keuangan**: Semua informasi keuangan dan transaksi sekarang terpusat di satu halaman
2. **UI Kasir Lebih Bersih**: Halaman kasir lebih fokus pada proses penjualan
3. **Analisis Lebih Baik**: Data transaksi kasir dapat dilihat bersama dengan data keuangan lainnya di dashboard
4. **Konsistensi**: Mengikuti prinsip pemisahan concern - kasir untuk transaksi, finance untuk pelaporan

## Filter Data

Komponen menampilkan:
- Hanya transaksi dengan `transaction_type = 'income'`
- Hanya transaksi dengan deskripsi dimulai dengan "Penjualan Kasir:"
- Hanya transaksi hari ini (`transaction_date = today`)
- Diurutkan berdasarkan waktu terbaru (descending)
- Maksimal 10 transaksi terbaru

## Catatan Teknis

- Komponen menggunakan `useMemo` untuk optimasi performa
- Data diambil dari hook `useTransactionMaster` yang sudah ada
- Format tampilan konsisten dengan komponen transaksi di halaman kasir sebelumnya
