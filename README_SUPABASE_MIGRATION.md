# 🚀 Migrasi Database ke Supabase - Complete Guide

> **Panduan lengkap untuk migrasi database Studio POS ke Supabase secara sekaligus, termasuk schema, functions, triggers, enum types, dan default data.**

---

## 📋 Daftar Isi

1. [Quick Start (3 Langkah)](#-quick-start-3-langkah)
2. [File Dokumentasi](#-file-dokumentasi)
3. [Scripts yang Tersedia](#-scripts-yang-tersedia)
4. [Metode Migrasi](#-metode-migrasi)
5. [Apa yang Dimigrasikan](#-apa-yang-dimigrasikan)
6. [Verifikasi](#-verifikasi)
7. [Troubleshooting](#-troubleshooting)
8. [FAQ](#-faq)

---

## ⚡ Quick Start (3 Langkah)

### Cara Tercepat dengan Supabase CLI:

```bash
# 1. Install & Login
npm install -g supabase
supabase login

# 2. Link Project
supabase link --project-ref YOUR_PROJECT_REF

# 3. Push Migrations
npm run migrate:supabase
```

**✅ Done!** Database sudah siap di Supabase.

### Cara Manual (Tanpa CLI):

```bash
# 1. Konsolidasi migrations
npm run migrate:consolidate

# 2. Buka Supabase Dashboard > SQL Editor

# 3. Copy-paste dari: database/supabase-complete-migration.sql
```

---

## 📚 File Dokumentasi

| File | Deskripsi | Untuk Siapa |
|------|-----------|-------------|
| **[MIGRATION_INDEX.md](./MIGRATION_INDEX.md)** | Index navigasi semua dokumentasi | Semua |
| **[QUICK_MIGRATION_SUPABASE.md](./QUICK_MIGRATION_SUPABASE.md)** | Quick start 3 langkah | Pemula |
| **[SUPABASE_MIGRATION_GUIDE.md](./SUPABASE_MIGRATION_GUIDE.md)** | Panduan lengkap detail | Developer |
| **[MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md)** | Ringkasan & checklist | PM/DevOps |
| **[MIGRATION_FLOW_DIAGRAM.md](./MIGRATION_FLOW_DIAGRAM.md)** | Visual flow diagram | Visual learner |
| **[scripts/README_MIGRATION.md](./scripts/README_MIGRATION.md)** | Dokumentasi scripts | Developer |

**💡 Tip:** Mulai dari **MIGRATION_INDEX.md** untuk navigasi lengkap!

---

## 🔧 Scripts yang Tersedia

### NPM Commands (Recommended)

```bash
# Konsolidasi semua migrations menjadi 1 file
npm run migrate:consolidate

# Push migrations ke Supabase (butuh CLI)
npm run migrate:supabase

# Reset database Supabase
npm run migrate:supabase:reset
```

### PowerShell

```powershell
# Konsolidasi migrations
.\scripts\consolidate-migrations.ps1

# Auto migration dengan CLI
.\scripts\migrate-to-supabase.ps1

# Dry run (test mode)
.\scripts\migrate-to-supabase.ps1 -DryRun
```

### Bash (Linux/Mac)

```bash
# Make executable
chmod +x scripts/*.sh

# Konsolidasi migrations
./scripts/consolidate-migrations.sh
```

### Windows Batch

```batch
REM Auto-detect Node.js atau PowerShell
scripts\consolidate-migrations.bat
```

### Node.js (Cross-platform)

```bash
node scripts/consolidate-migrations.js
```

---

## 🎯 Metode Migrasi

### Method 1: Supabase CLI (⭐ Recommended)

**Kelebihan:**
- ✅ Otomatis & cepat
- ✅ Tracking migration status
- ✅ Rollback support
- ✅ Best practice

**Langkah:**
```bash
supabase login
supabase link --project-ref YOUR_REF
supabase db push
```

**Dokumentasi:** [SUPABASE_MIGRATION_GUIDE.md](./SUPABASE_MIGRATION_GUIDE.md) - Metode 1

---

### Method 2: Manual Dashboard

**Kelebihan:**
- ✅ Tidak perlu install CLI
- ✅ Visual feedback
- ✅ Kontrol penuh

**Langkah:**
1. Run: `npm run migrate:consolidate`
2. Buka Supabase Dashboard > SQL Editor
3. Copy-paste dari: `database/supabase-complete-migration.sql`
4. Click "Run"

**Dokumentasi:** [QUICK_MIGRATION_SUPABASE.md](./QUICK_MIGRATION_SUPABASE.md) - Opsi 2

---

### Method 3: PowerShell Script

**Kelebihan:**
- ✅ Automated
- ✅ Windows-friendly
- ✅ Fallback ke manual

**Langkah:**
```powershell
.\scripts\migrate-to-supabase.ps1
```

**Dokumentasi:** [scripts/README_MIGRATION.md](./scripts/README_MIGRATION.md)

---

## 📦 Apa yang Dimigrasikan?

### Database Objects

| Kategori | Jumlah | Contoh |
|----------|--------|--------|
| **Tables** | 30+ | customers, orders, products, materials |
| **Functions** | 10+ | update_updated_at_column(), accounting functions |
| **Triggers** | 15+ | Auto timestamp, payment updates |
| **Indexes** | 40+ | Performance indexes |
| **Extensions** | 2 | uuid-ossp, pgcrypto |
| **Enum Types** | - | Status enums, payment types |
| **Default Data** | ✓ | Admin user, order statuses, payment types |

### Struktur Lengkap

```
Extensions
├── uuid-ossp
└── pgcrypto

Tables (30+)
├── Core Business
│   ├── customers
│   ├── products
│   ├── orders
│   ├── order_items
│   ├── materials
│   └── suppliers
│
├── Accounting
│   ├── chart_of_accounts
│   ├── journal_entries
│   ├── journal_entry_lines
│   ├── cash_accounts
│   └── pos_accounting
│
├── System
│   ├── employees
│   ├── users
│   ├── roles
│   ├── role_permissions
│   └── notifications
│
└── Master Data
    ├── groups
    ├── categories
    ├── units
    ├── order_statuses
    └── payment_types

Functions (10+)
├── update_updated_at_column()
├── accounting functions
└── payment processing functions

Triggers (15+)
├── Auto timestamp updates
├── Payment update triggers
└── Accounting integration triggers

Indexes (40+)
└── Performance & foreign key indexes

Default Data
├── Order statuses (4 rows)
├── Payment types (4+ rows)
├── Groups (3 rows)
├── Categories (6 rows)
├── Units (5 rows)
├── Chart of accounts (15 rows)
├── Cash accounts (3 rows)
└── Admin user (1 row)
```

**Detail lengkap:** [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md)

---

## ✅ Verifikasi

### Quick Check

```sql
-- Check tables
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'public';
-- Expected: 30+

-- Check functions
SELECT COUNT(*) FROM information_schema.routines 
WHERE routine_schema = 'public';
-- Expected: 10+

-- Check default data
SELECT * FROM order_statuses;
-- Expected: 4 rows
```

### Detailed Verification

Lihat bagian "Verifikasi" di:
- [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md#-verifikasi-setelah-migrasi)
- [SUPABASE_MIGRATION_GUIDE.md](./SUPABASE_MIGRATION_GUIDE.md#verifikasi-setelah-migrasi)

---

## 🛠️ Troubleshooting

### Error: "relation already exists"
**Solusi:** Database sudah ada isinya
```bash
supabase db reset
```

### Error: "permission denied"
**Solusi:** Gunakan owner account atau service_role key

### Error: "function already exists"
**Solusi:** Normal, bisa di-skip atau gunakan `CREATE OR REPLACE`

### Script tidak jalan?
**PowerShell:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Bash:**
```bash
chmod +x scripts/*.sh
```

**Detail lengkap:** [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md#-troubleshooting)

---

## ❓ FAQ

### Q: Berapa lama proses migrasi?
**A:** ~5-10 menit untuk push migrations, ~30 menit total termasuk setup.

### Q: Apakah data akan hilang?
**A:** Tidak, ini hanya migrasi schema. Data existing tidak terpengaruh.

### Q: Bisa rollback jika ada error?
**A:** Ya, gunakan `supabase db reset` atau restore dari backup.

### Q: Harus pakai CLI atau bisa manual?
**A:** Bisa keduanya. CLI lebih mudah, manual lebih flexible.

### Q: Apakah enum types ikut dimigrasikan?
**A:** Ya, semua enum types dan custom types ikut dimigrasikan.

### Q: Bagaimana dengan functions dan triggers?
**A:** Semua functions dan triggers otomatis dimigrasikan.

### Q: Perlu setup RLS (Row Level Security)?
**A:** Optional, tergantung kebutuhan security aplikasi Anda.

### Q: Bisa migrasi ke multiple environments?
**A:** Ya, link ke project berbeda untuk dev/staging/production.

---

## 📊 Comparison Table

| Fitur | Method 1 (CLI) | Method 2 (Manual) | Method 3 (Script) |
|-------|----------------|-------------------|-------------------|
| **Kemudahan** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Kecepatan** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Kontrol** | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Tracking** | ⭐⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐ |
| **Rollback** | ⭐⭐⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ |
| **Setup** | Perlu CLI | Tidak perlu | Perlu CLI (optional) |
| **Best For** | Production | One-time | Automation |

---

## 🎓 Learning Path

### Beginner (30 menit)
1. ✅ Baca [QUICK_MIGRATION_SUPABASE.md](./QUICK_MIGRATION_SUPABASE.md)
2. ✅ Install Supabase CLI
3. ✅ Jalankan `supabase db push`
4. ✅ Verifikasi di Dashboard

### Intermediate (1 jam)
1. ✅ Baca [SUPABASE_MIGRATION_GUIDE.md](./SUPABASE_MIGRATION_GUIDE.md)
2. ✅ Pahami struktur migrations
3. ✅ Coba konsolidasi manual
4. ✅ Setup environment variables

### Advanced (2+ jam)
1. ✅ Baca semua dokumentasi
2. ✅ Customize migration scripts
3. ✅ Setup CI/CD pipeline
4. ✅ Implement RLS & monitoring

---

## 📁 Struktur Project

```
studio-pos/
├── 📄 README_SUPABASE_MIGRATION.md    # File ini (Start here!)
├── 📄 MIGRATION_INDEX.md              # Index navigasi
├── 📄 QUICK_MIGRATION_SUPABASE.md     # Quick start
├── 📄 SUPABASE_MIGRATION_GUIDE.md     # Panduan lengkap
├── 📄 MIGRATION_SUMMARY.md            # Ringkasan
├── 📄 MIGRATION_FLOW_DIAGRAM.md       # Visual diagram
│
├── 📁 scripts/
│   ├── 📄 README_MIGRATION.md         # Docs scripts
│   ├── 🔧 consolidate-migrations.ps1  # PowerShell
│   ├── 🔧 consolidate-migrations.sh   # Bash
│   ├── 🔧 consolidate-migrations.js   # Node.js
│   ├── 🔧 consolidate-migrations.bat  # Batch
│   └── 🔧 migrate-to-supabase.ps1     # Auto migrate
│
├── 📁 database/
│   ├── 📄 postgresql-schema-only.sql  # Schema reference
│   └── 📄 supabase-complete-migration.sql  # Output (generated)
│
└── 📁 supabase/
    └── 📁 migrations/
        └── *.sql                       # 48 migration files
```

---

## 🚀 Next Steps Setelah Migrasi

### 1. Update Environment Variables
```env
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

// Test
const { data, error } = await supabase.from('customers').select('*').limit(1)
```

### 3. Setup RLS (Optional)
```sql
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "policy_name" ON customers FOR SELECT USING (true);
```

### 4. Monitor & Optimize
- Check logs di Dashboard
- Monitor query performance
- Setup alerts

---

## 💡 Tips & Best Practices

1. ✅ **Selalu backup** sebelum migrasi
2. ✅ **Test di development** dulu
3. ✅ **Gunakan transaction** untuk atomic operations
4. ✅ **Monitor logs** secara berkala
5. ✅ **Dokumentasikan** setiap perubahan
6. ✅ **Version control** untuk migration files
7. ✅ **Setup CI/CD** untuk auto deployment
8. ✅ **Regular backup** production database

---

## 📞 Support & Resources

### Dokumentasi
- 📖 [Supabase Docs](https://supabase.com/docs)
- 📖 [Supabase CLI](https://supabase.com/docs/guides/cli)
- 📖 [PostgreSQL Docs](https://www.postgresql.org/docs/)

### Community
- 💬 [Supabase Discord](https://discord.supabase.com)
- 💬 [GitHub Discussions](https://github.com/supabase/supabase/discussions)
- 💬 [Stack Overflow](https://stackoverflow.com/questions/tagged/supabase)

### File Lokal
- 📄 [MIGRATION_INDEX.md](./MIGRATION_INDEX.md) - Navigasi lengkap
- 📄 [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md) - Troubleshooting
- 📄 [scripts/README_MIGRATION.md](./scripts/README_MIGRATION.md) - Script help

---

## ✅ Checklist

Sebelum mulai:
- [ ] Backup database lokal
- [ ] Baca minimal 1 file panduan
- [ ] Pilih metode migrasi
- [ ] Siapkan Supabase account
- [ ] Siapkan project Supabase

Setelah migrasi:
- [ ] Verifikasi tables (30+)
- [ ] Verifikasi functions (10+)
- [ ] Verifikasi triggers (15+)
- [ ] Test default data
- [ ] Update environment variables
- [ ] Test aplikasi
- [ ] Setup monitoring

---

## 🎉 Selamat!

Anda sekarang memiliki **panduan lengkap** untuk migrasi database ke Supabase!

**Mulai dari mana?**
👉 Buka [MIGRATION_INDEX.md](./MIGRATION_INDEX.md) untuk navigasi lengkap
👉 Atau langsung ke [QUICK_MIGRATION_SUPABASE.md](./QUICK_MIGRATION_SUPABASE.md) untuk quick start

**Happy migrating!** 🚀

---

*Last updated: 2025-01-11*
*Version: 1.0.0*
