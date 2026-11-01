# 📦 Ringkasan Lengkap Migrasi Database ke Supabase

## 🎯 Tujuan
Memigrasikan seluruh database schema, functions, triggers, dan data default dari lokal (SQLite/PostgreSQL) ke Supabase secara sekaligus.

---

## 📁 File yang Telah Dibuat

### 1. Dokumentasi
- ✅ `QUICK_MIGRATION_SUPABASE.md` - Quick start guide (3 langkah)
- ✅ `SUPABASE_MIGRATION_GUIDE.md` - Panduan lengkap detail
- ✅ `MIGRATION_SUMMARY.md` - File ini (ringkasan)
- ✅ `scripts/README_MIGRATION.md` - Dokumentasi scripts

### 2. Scripts Migrasi
- ✅ `scripts/consolidate-migrations.ps1` - PowerShell script
- ✅ `scripts/consolidate-migrations.sh` - Bash script (Linux/Mac)
- ✅ `scripts/consolidate-migrations.js` - Node.js script (cross-platform)
- ✅ `scripts/migrate-to-supabase.ps1` - Auto migration dengan CLI

### 3. NPM Scripts (package.json)
```json
"migrate:consolidate": "node scripts/consolidate-migrations.js",
"migrate:supabase": "supabase db push",
"migrate:supabase:reset": "supabase db reset"
```

---

## 🚀 Cara Migrasi (Pilih Salah Satu)

### Metode 1: Supabase CLI (Paling Mudah) ⭐

```bash
# Install CLI
npm install -g supabase

# Login
supabase login

# Link project
supabase link --project-ref YOUR_PROJECT_REF

# Push migrations
npm run migrate:supabase
# atau: supabase db push
```

**Kelebihan:**
- ✅ Otomatis
- ✅ Tracking migration status
- ✅ Rollback support
- ✅ Best practice

---

### Metode 2: Manual via Dashboard

```bash
# 1. Konsolidasi migrations
npm run migrate:consolidate
# atau: node scripts/consolidate-migrations.js

# 2. Buka file output
# File: database/supabase-complete-migration.sql

# 3. Copy-paste ke Supabase Dashboard
# Dashboard > SQL Editor > Paste > Run
```

**Kelebihan:**
- ✅ Tidak perlu install CLI
- ✅ Visual feedback
- ✅ Bisa edit sebelum run

---

### Metode 3: PowerShell Script

```powershell
# Konsolidasi
.\scripts\consolidate-migrations.ps1

# Auto migrate (jika CLI installed)
.\scripts\migrate-to-supabase.ps1

# Dry run (test mode)
.\scripts\migrate-to-supabase.ps1 -DryRun
```

---

## 📊 Apa yang Dimigrasikan?

### Database Objects

| Kategori | Jumlah | Deskripsi |
|----------|--------|-----------|
| **Tables** | 30+ | Semua tabel aplikasi |
| **Functions** | 10+ | Business logic functions |
| **Triggers** | 15+ | Auto-update triggers |
| **Indexes** | 40+ | Performance indexes |
| **Extensions** | 2 | uuid-ossp, pgcrypto |
| **Default Data** | ✓ | Order statuses, roles, dll |

### Detail Tables

#### Core Tables
- `customers` - Data pelanggan
- `products` - Data produk
- `orders` - Data pesanan
- `order_items` - Detail item pesanan
- `materials` - Data bahan baku
- `suppliers` - Data supplier

#### Accounting Tables
- `chart_of_accounts` - Bagan akun
- `journal_entries` - Jurnal umum
- `journal_entry_lines` - Detail jurnal
- `cash_accounts` - Akun kas
- `pos_accounting` - Integrasi POS-Accounting

#### System Tables
- `employees` - Data karyawan
- `users` - User authentication
- `roles` - Role management
- `role_permissions` - Permission mapping
- `notifications` - Sistem notifikasi
- `order_statuses` - Status pesanan
- `payment_types` - Metode pembayaran

#### Inventory Tables
- `inventory_movements` - Mutasi inventory
- `product_materials` - Relasi produk-bahan

#### Master Data
- `groups` - Grup produk
- `categories` - Kategori produk
- `units` - Satuan ukuran

---

## 🔍 Verifikasi Setelah Migrasi

### 1. Check Tables
```sql
SELECT COUNT(*) as total_tables 
FROM information_schema.tables 
WHERE table_schema = 'public';
-- Expected: 30+
```

### 2. Check Functions
```sql
SELECT COUNT(*) as total_functions 
FROM information_schema.routines 
WHERE routine_schema = 'public';
-- Expected: 10+
```

### 3. Check Triggers
```sql
SELECT COUNT(*) as total_triggers 
FROM information_schema.triggers 
WHERE trigger_schema = 'public';
-- Expected: 15+
```

### 4. Check Default Data
```sql
-- Order statuses
SELECT * FROM order_statuses;
-- Expected: 4 rows (Pending, Processing, Completed, Cancelled)

-- Payment types
SELECT * FROM payment_types;
-- Expected: 4+ rows (Cash, Card, Transfer, QRIS)

-- Default admin
SELECT * FROM users WHERE role = 'Administrator';
-- Expected: 1 row
```

---

## 🛠️ Troubleshooting

### Error: "relation already exists"
**Penyebab:** Database sudah ada isinya

**Solusi:**
```bash
# Reset database
supabase db reset

# Atau drop manual di SQL Editor
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
```

---

### Error: "permission denied"
**Penyebab:** Tidak punya akses owner

**Solusi:**
- Gunakan owner account
- Atau gunakan service_role key
- Check RLS policies

---

### Error: "function already exists"
**Penyebab:** Function sudah ada sebelumnya

**Solusi:**
- Normal, bisa di-skip
- Atau gunakan `CREATE OR REPLACE FUNCTION`

---

### Migration tidak jalan semua
**Penyebab:** Error di tengah jalan

**Solusi:**
```bash
# Check migration status
supabase migration list

# Repair migration
supabase migration repair

# Re-run
supabase db push
```

---

## 📈 Monitoring

### Check Migration Status
```bash
# List migrations
supabase migration list

# Check database status
supabase db status

# View logs
supabase logs
```

### Di Supabase Dashboard
1. **Database** > **Tables** - Lihat semua tabel
2. **Database** > **Functions** - Lihat functions
3. **Database** > **Triggers** - Lihat triggers
4. **Logs** - Monitor errors
5. **Database** > **Roles** - Check permissions

---

## 🔄 Rollback

### Jika Ada Masalah

```bash
# Rollback 1 migration
supabase migration down

# Reset semua
supabase db reset

# Restore dari backup
supabase db restore backup.sql
```

---

## 📝 Checklist Migrasi

- [ ] Backup database lokal
- [ ] Install Supabase CLI (optional)
- [ ] Login ke Supabase
- [ ] Link project
- [ ] Run migration
- [ ] Verifikasi tables
- [ ] Verifikasi functions
- [ ] Verifikasi triggers
- [ ] Test default data
- [ ] Update environment variables
- [ ] Test aplikasi
- [ ] Setup RLS (optional)
- [ ] Monitor logs

---

## 🎯 Next Steps Setelah Migrasi

### 1. Update Environment Variables
```env
# .env atau .env.production
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 2. Test Connection
```typescript
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
)

// Test query
const { data, error } = await supabase
  .from('customers')
  .select('*')
  .limit(1)

console.log('Connection test:', { data, error })
```

### 3. Setup Row Level Security (RLS)
```sql
-- Enable RLS
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

-- Create policy
CREATE POLICY "Users can view their own data"
ON customers FOR SELECT
USING (auth.uid() = user_id);
```

### 4. Setup Realtime (Optional)
```sql
-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
```

---

## 💡 Tips & Best Practices

1. **Selalu backup** sebelum migrasi
2. **Test di development** dulu
3. **Gunakan transaction** untuk atomic operations
4. **Monitor logs** secara berkala
5. **Dokumentasikan** setiap perubahan
6. **Version control** untuk migration files
7. **Setup CI/CD** untuk auto migration
8. **Regular backup** production database

---

## 📚 Referensi

### Dokumentasi
- [Supabase Docs](https://supabase.com/docs)
- [Supabase CLI](https://supabase.com/docs/guides/cli)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)

### File Lokal
- `QUICK_MIGRATION_SUPABASE.md` - Quick start
- `SUPABASE_MIGRATION_GUIDE.md` - Panduan lengkap
- `scripts/README_MIGRATION.md` - Script docs
- `database/postgresql-schema-only.sql` - Schema reference

---

## 🆘 Support

Jika mengalami masalah:

1. **Check Logs**
   - Supabase Dashboard > Logs
   - Browser console
   - Terminal output

2. **Dokumentasi**
   - Baca error message
   - Search di docs
   - Check GitHub issues

3. **Community**
   - Supabase Discord
   - Stack Overflow
   - GitHub Discussions

---

## ✅ Kesimpulan

Anda sekarang memiliki:
- ✅ Panduan lengkap migrasi
- ✅ Scripts otomatis (PowerShell, Bash, Node.js)
- ✅ NPM commands siap pakai
- ✅ Dokumentasi troubleshooting
- ✅ Checklist verifikasi

**Pilih metode yang paling sesuai dan mulai migrasi!** 🚀
