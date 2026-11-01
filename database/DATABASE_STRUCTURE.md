# Database Structure - Studio POS

## 📊 Database: studio_pos (PostgreSQL)

### Tabel-Tabel Utama (25 Tabel)

#### 1. **cashier_transaction** ⭐ (Transaksi Kasir)
```sql
- id (UUID) - Primary Key
- transaction_code (VARCHAR) - Kode transaksi unik
- products (JSONB) - Array produk yang dibeli
- sub_total (BIGINT) - Total penjualan
- uang_diterima (BIGINT) - Uang yang diterima
- uang_kembalian (BIGINT) - Uang kembalian
- ppn (BIGINT) - Pajak
- discount (BIGINT) - Diskon
- payment_method (VARCHAR) - Metode pembayaran
- receipt_printed (BOOLEAN) - Status struk tercetak
- created_at (TIMESTAMP) - Waktu pembuatan
- updated_at (TIMESTAMP) - Waktu update
- created_by (UUID) - User yang membuat (nullable)
- account_id (UUID) - Referensi akun (nullable)
```

#### 2. **orders** (Pesanan)
```sql
- id (UUID) - Primary Key
- order_number (VARCHAR) - Nomor pesanan
- customer_id (UUID) - FK ke customers
- status (VARCHAR) - Status pesanan
- total_amount (DECIMAL) - Total amount
- payment_status (VARCHAR) - Status pembayaran
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 3. **order_items** (Item Pesanan)
```sql
- id (UUID) - Primary Key
- order_id (UUID) - FK ke orders
- product_id (UUID) - FK ke products
- quantity (INTEGER) - Jumlah
- price (DECIMAL) - Harga satuan
- total (DECIMAL) - Total harga
- created_at (TIMESTAMP)
```

#### 4. **products** (Produk)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama produk
- sku (VARCHAR) - SKU unik
- description (TEXT) - Deskripsi
- price (DECIMAL) - Harga jual
- cost (DECIMAL) - Harga pokok
- stock (INTEGER) - Stok
- min_stock (INTEGER) - Stok minimum
- category_id (UUID) - FK ke categories
- is_active (BOOLEAN) - Status aktif
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 5. **categories** (Kategori)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama kategori
- type (VARCHAR) - Tipe kategori
- color (VARCHAR) - Warna
- icon (VARCHAR) - Icon
- description (TEXT) - Deskripsi
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 6. **customers** (Pelanggan)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama pelanggan
- email (VARCHAR) - Email
- phone (VARCHAR) - Nomor telepon
- address (TEXT) - Alamat
- level (ENUM) - Level pelanggan (Regular, Premium, VIP, dll)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 7. **employees** (Karyawan)
```sql
- id (UUID) - Primary Key
- username (VARCHAR) - Username unik
- password (VARCHAR) - Password terenkripsi
- email (VARCHAR) - Email
- nama (VARCHAR) - Nama lengkap
- role (VARCHAR) - Role/Jabatan
- status (ENUM) - Status (Active, Inactive, Cuti)
- is_active (BOOLEAN) - Status aktif
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 8. **payment_types** (Tipe Pembayaran)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama tipe pembayaran
- category (ENUM) - Kategori (Digital, Card, Tunai, Transfer Bank)
- is_active (BOOLEAN) - Status aktif
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 9. **transaction_master** (Master Transaksi)
```sql
- id (UUID) - Primary Key
- transaction_code (VARCHAR) - Kode transaksi
- transaction_type (VARCHAR) - Tipe transaksi (income, expense)
- description (TEXT) - Deskripsi
- amount (DECIMAL) - Jumlah
- currency (VARCHAR) - Mata uang
- payment_method (VARCHAR) - Metode pembayaran
- category_id (UUID) - FK ke categories
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 10. **materials** (Bahan Baku)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama bahan
- unit_id (UUID) - FK ke units
- stock (DECIMAL) - Stok
- min_stock (DECIMAL) - Stok minimum
- cost (DECIMAL) - Harga pokok
- supplier_id (UUID) - FK ke suppliers
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 11. **product_materials** (Relasi Produk-Bahan)
```sql
- id (UUID) - Primary Key
- product_id (UUID) - FK ke products
- material_id (UUID) - FK ke materials
- quantity_needed (DECIMAL) - Jumlah yang dibutuhkan
- created_at (TIMESTAMP)
```

#### 12. **inventory_movements** (Pergerakan Inventori)
```sql
- id (UUID) - Primary Key
- product_id (UUID) - FK ke products
- movement_type (VARCHAR) - Tipe pergerakan (in/out)
- quantity (INTEGER) - Jumlah
- reference_id (UUID) - Referensi (order_id, dll)
- notes (TEXT) - Catatan
- created_at (TIMESTAMP)
```

#### 13. **suppliers** (Supplier)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama supplier
- email (VARCHAR) - Email
- phone (VARCHAR) - Nomor telepon
- address (TEXT) - Alamat
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 14. **units** (Satuan)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama satuan (pcs, kg, liter, dll)
- abbreviation (VARCHAR) - Singkatan
- created_at (TIMESTAMP)
```

#### 15. **roles** (Role/Jabatan)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama role
- description (TEXT) - Deskripsi
- created_at (TIMESTAMP)
```

#### 16. **role_permissions** (Izin Role)
```sql
- id (UUID) - Primary Key
- role_id (UUID) - FK ke roles
- permission (VARCHAR) - Nama izin
- created_at (TIMESTAMP)
```

#### 17. **groups** (Grup)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama grup
- description (TEXT) - Deskripsi
- created_at (TIMESTAMP)
```

#### 18. **positions** (Posisi)
```sql
- id (UUID) - Primary Key
- name (VARCHAR) - Nama posisi
- description (TEXT) - Deskripsi
- created_at (TIMESTAMP)
```

#### 19. **chart_of_accounts** (Bagan Akun)
```sql
- id (UUID) - Primary Key
- account_code (VARCHAR) - Kode akun
- account_name (VARCHAR) - Nama akun
- account_type (VARCHAR) - Tipe akun
- created_at (TIMESTAMP)
```

#### 20. **cash_accounts** (Akun Kas)
```sql
- id (UUID) - Primary Key
- account_name (VARCHAR) - Nama akun
- balance (DECIMAL) - Saldo
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

#### 21. **journal_entries** (Entri Jurnal)
```sql
- id (UUID) - Primary Key
- entry_date (DATE) - Tanggal entri
- description (TEXT) - Deskripsi
- created_at (TIMESTAMP)
```

#### 22. **journal_entry_lines** (Baris Entri Jurnal)
```sql
- id (UUID) - Primary Key
- journal_entry_id (UUID) - FK ke journal_entries
- account_id (UUID) - FK ke chart_of_accounts
- debit (DECIMAL) - Debit
- credit (DECIMAL) - Kredit
- created_at (TIMESTAMP)
```

#### 23. **transactions** (Transaksi)
```sql
- id (UUID) - Primary Key
- transaction_code (VARCHAR) - Kode transaksi
- amount (DECIMAL) - Jumlah
- transaction_type (VARCHAR) - Tipe transaksi
- created_at (TIMESTAMP)
```

#### 24. **order_statuses** (Status Pesanan)
```sql
- id (UUID) - Primary Key
- status_name (VARCHAR) - Nama status
- description (TEXT) - Deskripsi
- created_at (TIMESTAMP)
```

#### 25. **notifications** (Notifikasi)
```sql
- id (UUID) - Primary Key
- user_id (UUID) - FK ke employees
- message (TEXT) - Pesan
- is_read (BOOLEAN) - Status dibaca
- created_at (TIMESTAMP)
```

---

## 🔑 Enum Types

### customer_level
- Regular
- Premium
- VIP
- Reguler
- Vendor
- Organisasi

### employee_status
- Active
- Inactive
- Aktif
- Tidak Aktif
- Cuti

### payment_type
- cash
- transfer
- credit

### payment_type_category
- Digital
- Card
- Tunai
- Transfer Bank

---

## 📁 File Backup

- **schema_backup.sql** - Struktur database saja (DDL)
- **full_backup.sql** - Struktur + Data lengkap
- **tables_list.txt** - Daftar tabel

---

## 🔗 Relasi Utama

```
customers ← orders → order_items → products ← categories
                                  ↓
                            product_materials → materials → suppliers
                                  ↓
                            inventory_movements

employees ← role_permissions → roles
         ↓
    notifications

cashier_transaction (JSONB products)

transaction_master ← categories

chart_of_accounts ← journal_entry_lines → journal_entries
         ↓
    cash_accounts
```

---

## 📊 Data Statistics

Total Tabel: **25**
Total Enum Types: **4**
Extensions: **uuid-ossp** (untuk generate UUID)

---

Generated: 2025-11-08
Database Version: PostgreSQL 18.0
