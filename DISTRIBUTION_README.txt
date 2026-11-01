================================================================================
                           STUDIO POS v1.0.0
                    Point of Sale System for Digital Printing
================================================================================

SELAMAT DATANG!

Terima kasih telah menggunakan Studio POS. Aplikasi ini dirancang khusus 
untuk membantu bisnis digital printing dalam mengelola penjualan, inventory, 
dan keuangan dengan mudah dan efisien.

================================================================================
                            CARA INSTALASI
================================================================================

1. INSTALASI OTOMATIS (Recommended)
   ---------------------------------
   a. Double-click file "Studio POS-1.0.0-x64.exe"
   b. Ikuti wizard instalasi
   c. Klik "Install" dan tunggu proses selesai
   d. Aplikasi akan ter-install di:
      C:\Users\[NamaAnda]\AppData\Local\Programs\studio-pos\
   e. Shortcut otomatis dibuat di Desktop dan Start Menu

2. PORTABLE VERSION
   ----------------
   a. Copy file "Studio POS-1.0.0-x64.exe" ke folder yang diinginkan
   b. Double-click untuk menjalankan
   c. Tidak perlu instalasi
   d. Data akan disimpan di folder yang sama

================================================================================
                         SETUP AWAL (FIRST RUN)
================================================================================

LANGKAH 1: PILIH DATABASE
-------------------------
Saat pertama kali dibuka, Anda akan melihat wizard setup database.

Pilihan A: PostgreSQL (Recommended untuk Production)
   - Host: localhost
   - Port: 5432
   - Database: studio_pos
   - Username: postgres
   - Password: [password PostgreSQL Anda]
   
   CATATAN: Pastikan PostgreSQL sudah ter-install di komputer Anda.
   Download: https://www.postgresql.org/download/

Pilihan B: SQLite (Recommended untuk Testing)
   - File: studio_pos.db
   - Lokasi: Otomatis di folder aplikasi
   - Tidak perlu setup tambahan
   - Cocok untuk single user

LANGKAH 2: LOGIN
----------------
Setelah database setup selesai, gunakan kredensial default:

   Username: admin
   Password: admin123

⚠️ PENTING: Segera ganti password default setelah login pertama!

================================================================================
                            FITUR UTAMA
================================================================================

1. KASIR (CASHIER)
   ---------------
   - Transaksi penjualan cepat
   - Support multiple payment methods
   - Otomatis kurangi stok inventory
   - Print nota otomatis
   - Riwayat transaksi hari ini

2. ORDERAN (ORDERS)
   ----------------
   - Manajemen order pelanggan
   - Tracking status order
   - Otomatis kurangi stok saat produksi
   - Print nota dan invoice
   - Estimasi waktu selesai

3. INVENTORY
   ---------
   - Manajemen stok bahan
   - Otomatis pencatatan stok masuk/keluar
   - Warning stok minimum
   - History pergerakan stok
   - Support multiple materials per product

4. MASTER DATA
   -----------
   - Data Produk
   - Data Bahan (Materials)
   - Data Pelanggan (Customers)
   - Data Supplier
   - Data Kategori

5. ACCOUNTING
   ----------
   - Chart of Accounts
   - Journal Entries
   - Transaction Master
   - Financial Reports

6. FINANCE
   -------
   - Laporan Keuangan
   - Analisis Penjualan
   - Profit & Loss
   - Cash Flow

7. DASHBOARD
   ---------
   - Overview bisnis
   - Quick access ke fitur utama
   - Statistik penjualan
   - Notifikasi penting

================================================================================
                         SISTEM INVENTORY OTOMATIS
================================================================================

STOK KELUAR (Otomatis):
-----------------------
✓ Saat transaksi di Kasir
✓ Saat order status = "Proses Cetak" / "Processing" / "Done"
✓ Otomatis kurangi stok bahan berdasarkan produk yang terjual

STOK MASUK (Otomatis):
----------------------
✓ Saat order status berubah dari Production ke Non-Production
✓ Saat order dihapus (jika statusnya Production)
✓ Otomatis kembalikan stok bahan

MAPPING BAHAN:
--------------
Sistem support 2 metode:
1. product_materials (many-to-many) - 1 produk bisa pakai banyak bahan
2. bahan_id (direct) - 1 produk = 1 bahan

================================================================================
                            ROLE & PERMISSIONS
================================================================================

ADMIN:
------
✓ Full access ke semua fitur
✓ Manajemen user
✓ Setup database
✓ Konfigurasi sistem

KASIR:
------
✓ Akses Kasir (Cashier)
✓ Lihat produk
✓ Transaksi penjualan
✓ Print nota

DESAINER:
---------
✓ Akses Order
✓ Update status order
✓ Lihat detail order

FINANCE:
--------
✓ Akses Finance
✓ Akses Accounting
✓ Lihat laporan keuangan
✓ Manajemen transaksi

================================================================================
                         TROUBLESHOOTING
================================================================================

MASALAH: Aplikasi tidak bisa dibuka
SOLUSI:
- Pastikan Windows 10/11 64-bit
- Restart komputer
- Disable antivirus sementara
- Run as Administrator

MASALAH: Database connection error
SOLUSI:
- Cek PostgreSQL service running
- Cek username/password benar
- Cek port 5432 tidak dipakai aplikasi lain
- Atau gunakan SQLite sebagai alternatif

MASALAH: Stok tidak berkurang
SOLUSI:
- Pastikan produk sudah di-link ke material
- Cek tabel product_materials atau bahan_id
- Cek material stok_aktif = true
- Lihat console log (F12) untuk error

MASALAH: Print tidak berfungsi
SOLUSI:
- Pastikan printer ter-install
- Set default printer di Windows
- Cek printer driver up-to-date

MASALAH: Lupa password
SOLUSI:
- Hubungi administrator
- Atau reset database dan setup ulang

================================================================================
                         SYSTEM REQUIREMENTS
================================================================================

MINIMUM:
--------
- OS: Windows 10 64-bit
- RAM: 4 GB
- Storage: 500 MB free space
- Processor: Intel Core i3 atau setara
- Screen: 1366x768

RECOMMENDED:
------------
- OS: Windows 11 64-bit
- RAM: 8 GB atau lebih
- Storage: 1 GB free space
- Processor: Intel Core i5 atau lebih
- Screen: 1920x1080 atau lebih
- PostgreSQL 12 atau lebih baru

================================================================================
                            BACKUP & RESTORE
================================================================================

BACKUP DATABASE (PostgreSQL):
-----------------------------
1. Buka pgAdmin atau command line
2. Run: pg_dump -U postgres studio_pos > backup.sql
3. Simpan file backup.sql di tempat aman

RESTORE DATABASE (PostgreSQL):
------------------------------
1. Buka pgAdmin atau command line
2. Run: psql -U postgres studio_pos < backup.sql

BACKUP DATABASE (SQLite):
-------------------------
1. Copy file studio_pos.db
2. Simpan di tempat aman
3. Untuk restore, copy kembali file tersebut

⚠️ PENTING: Lakukan backup secara berkala!

================================================================================
                            TIPS & TRICKS
================================================================================

1. KEYBOARD SHORTCUTS
   ------------------
   - F12: Buka Developer Console (untuk debugging)
   - Ctrl+R: Refresh aplikasi
   - Alt+F4: Tutup aplikasi

2. PERFORMANCE
   -----------
   - Tutup aplikasi lain yang tidak perlu
   - Bersihkan data transaksi lama secara berkala
   - Gunakan PostgreSQL untuk performa lebih baik

3. SECURITY
   --------
   - Ganti password default segera
   - Gunakan password yang kuat
   - Jangan share kredensial admin
   - Backup database secara berkala

4. INVENTORY
   ---------
   - Set stok minimum untuk setiap material
   - Cek warning stok minimum secara berkala
   - Update stok masuk saat beli bahan baru

================================================================================
                            SUPPORT & CONTACT
================================================================================

Untuk bantuan lebih lanjut:

Email: support@studiopos.com
Website: https://studiopos.com
Dokumentasi: https://docs.studiopos.com

Jam Operasional Support:
Senin - Jumat: 09:00 - 17:00 WIB
Sabtu: 09:00 - 13:00 WIB
Minggu & Libur: Tutup

================================================================================
                            LICENSE & COPYRIGHT
================================================================================

Studio POS v1.0.0
Copyright © 2025 Studio POS Team
All Rights Reserved.

Aplikasi ini dilindungi oleh hak cipta. Dilarang mendistribusikan,
memodifikasi, atau menggunakan untuk tujuan komersial tanpa izin tertulis
dari pemilik hak cipta.

================================================================================
                            CHANGELOG
================================================================================

Version 1.0.0 (2025-11-03)
--------------------------
✓ Initial release
✓ Cashier module dengan inventory integration
✓ Order management dengan status tracking
✓ Inventory otomatis (stok masuk/keluar)
✓ Master data management
✓ Accounting & Finance modules
✓ Dashboard & Reports
✓ Role-based access control
✓ Print nota functionality
✓ PostgreSQL & SQLite support
✓ Database setup wizard
✓ Modern UI dengan dark/light theme

================================================================================

Terima kasih telah menggunakan Studio POS!
Semoga aplikasi ini membantu bisnis Anda berkembang.

================================================================================
