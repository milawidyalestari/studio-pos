# Migration Scripts

Scripts untuk membantu migrasi database ke Supabase.

## 📁 File Scripts

### 1. `consolidate-migrations.ps1` (PowerShell)
Menggabungkan semua file migration menjadi satu file SQL.

**Usage:**
```powershell
.\scripts\consolidate-migrations.ps1
```

**Output:** `database\supabase-complete-migration.sql`

---

### 2. `consolidate-migrations.sh` (Bash)
Versi Linux/Mac dari script konsolidasi.

**Usage:**
```bash
chmod +x scripts/consolidate-migrations.sh
./scripts/consolidate-migrations.sh
```

**Output:** `database/supabase-complete-migration.sql`

---

### 3. `consolidate-migrations.js` (Node.js)
Versi JavaScript yang bisa dijalankan di semua platform.

**Usage:**
```bash
node scripts/consolidate-migrations.js
```

**Output:** `database/supabase-complete-migration.sql`

---

### 4. `migrate-to-supabase.ps1` (PowerShell)
Script otomatis untuk migrasi menggunakan Supabase CLI.

**Usage:**
```powershell
# Dry run (test mode)
.\scripts\migrate-to-supabase.ps1 -DryRun

# Actual migration
.\scripts\migrate-to-supabase.ps1
```

**Requirements:**
- Supabase CLI installed: `npm install -g supabase`
- Logged in: `supabase login`
- Project linked: `supabase link --project-ref YOUR_REF`

---

## 🚀 Quick Start

### Cara Paling Mudah (3 Steps):

```powershell
# Step 1: Konsolidasi migrations
.\scripts\consolidate-migrations.ps1

# Step 2: Buka file output
# File: database\supabase-complete-migration.sql

# Step 3: Copy-paste ke Supabase Dashboard
# Dashboard > SQL Editor > Paste > Run
```

---

## 🔄 Workflow

```
┌─────────────────────────────────┐
│  supabase/migrations/*.sql      │
│  (48 migration files)           │
└────────────┬────────────────────┘
             │
             │ consolidate-migrations
             ▼
┌─────────────────────────────────┐
│  database/                      │
│  supabase-complete-migration.sql│
│  (1 consolidated file)          │
└────────────┬────────────────────┘
             │
             │ Copy-paste or CLI
             ▼
┌─────────────────────────────────┐
│  Supabase Database              │
│  (Production/Staging)           │
└─────────────────────────────────┘
```

---

## 📋 Apa yang Dimigrasikan?

✅ **Extensions**
- uuid-ossp
- pgcrypto

✅ **Tables** (30+ tables)
- Core: customers, products, orders, materials
- Accounting: chart_of_accounts, journal_entries, cash_accounts
- System: employees, roles, notifications, users

✅ **Functions**
- update_updated_at_column()
- Accounting functions
- Payment processing functions

✅ **Triggers**
- Auto timestamp updates
- Payment update triggers
- Accounting integration

✅ **Indexes**
- Performance indexes
- Foreign key indexes

✅ **Default Data**
- Order statuses
- Payment types
- Roles
- Chart of accounts
- Admin user

---

## 🛠️ Troubleshooting

### Script tidak jalan?

**PowerShell:**
```powershell
# Enable script execution
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Bash:**
```bash
# Make executable
chmod +x scripts/*.sh
```

**Node.js:**
```bash
# Install Node.js jika belum ada
# Download dari: https://nodejs.org
```

---

### Error saat migrasi?

**"relation already exists"**
- Database sudah ada isinya
- Solusi: Reset database atau skip error

**"permission denied"**
- Tidak punya akses
- Solusi: Gunakan owner account atau service_role key

**"function already exists"**
- Function sudah ada
- Solusi: Normal, bisa di-skip

---

## 📚 Dokumentasi Lengkap

Lihat file-file berikut untuk informasi lebih detail:

- `QUICK_MIGRATION_SUPABASE.md` - Quick start guide
- `SUPABASE_MIGRATION_GUIDE.md` - Panduan lengkap
- `database/postgresql-schema-only.sql` - Schema reference

---

## 💡 Tips

1. **Backup dulu** sebelum migrasi
2. **Test di development** sebelum production
3. **Gunakan version control** untuk track changes
4. **Monitor logs** di Supabase Dashboard
5. **Verifikasi** setelah migrasi selesai

---

## 🆘 Support

Jika ada masalah:
1. Check Supabase Dashboard > Logs
2. Baca error message dengan teliti
3. Cek dokumentasi Supabase
4. Search di GitHub issues
