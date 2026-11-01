# 🔄 Diagram Alur Migrasi Database ke Supabase

## 📊 Overview Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    MIGRASI DATABASE                          │
│                    Studio POS → Supabase                     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  Pilih Metode   │
                    └─────────────────┘
                              │
                ┌─────────────┼─────────────┐
                │             │             │
                ▼             ▼             ▼
        ┌───────────┐  ┌───────────┐  ┌───────────┐
        │ CLI Auto  │  │  Manual   │  │  Script   │
        │ (Method 1)│  │(Method 2) │  │(Method 3) │
        └───────────┘  └───────────┘  └───────────┘
                │             │             │
                └─────────────┼─────────────┘
                              ▼
                    ┌─────────────────┐
                    │   Verifikasi    │
                    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │  Setup Aplikasi │
                    └─────────────────┘
                              │
                              ▼
                    ┌─────────────────┐
                    │      DONE ✅     │
                    └─────────────────┘
```

---

## 🎯 Method 1: CLI Auto (Recommended)

```
START
  │
  ├─► Install Supabase CLI
  │   └─► npm install -g supabase
  │
  ├─► Login ke Supabase
  │   └─► supabase login
  │
  ├─► Link Project
  │   └─► supabase link --project-ref YOUR_REF
  │
  ├─► Push Migrations
  │   └─► supabase db push
  │       │
  │       ├─► Read: supabase/migrations/*.sql (48 files)
  │       ├─► Sort: By timestamp
  │       ├─► Execute: Sequential
  │       └─► Track: Migration status
  │
  ├─► Verify
  │   └─► supabase migration list
  │
  └─► DONE ✅
```

### Timeline
```
[0 min] ──► [10 min] ──► [12 min] ──► [17 min] ──► [20 min]
Install     Login       Link        Push        Verify
```

---

## 📝 Method 2: Manual Dashboard

```
START
  │
  ├─► Konsolidasi Migrations
  │   │
  │   ├─► Option A: npm run migrate:consolidate
  │   ├─► Option B: node scripts/consolidate-migrations.js
  │   ├─► Option C: .\scripts\consolidate-migrations.ps1
  │   └─► Option D: scripts\consolidate-migrations.bat
  │       │
  │       └─► Output: database/supabase-complete-migration.sql
  │
  ├─► Buka Supabase Dashboard
  │   └─► https://app.supabase.com
  │       └─► Project > SQL Editor
  │
  ├─► Copy-Paste SQL
  │   └─► Paste content dari supabase-complete-migration.sql
  │
  ├─► Execute
  │   └─► Click "Run"
  │       │
  │       ├─► Create Extensions
  │       ├─► Create Tables (30+)
  │       ├─► Create Functions (10+)
  │       ├─► Create Triggers (15+)
  │       ├─► Create Indexes (40+)
  │       └─► Insert Default Data
  │
  ├─► Verify
  │   └─► Check Tables, Functions, Triggers
  │
  └─► DONE ✅
```

### Timeline
```
[0 min] ──► [2 min] ──► [5 min] ──► [10 min] ──► [15 min]
Consolidate  Open       Paste      Execute     Verify
            Dashboard
```

---

## 🔧 Method 3: PowerShell Script

```
START
  │
  ├─► Run Script
  │   └─► .\scripts\migrate-to-supabase.ps1
  │       │
  │       ├─► Check: Supabase CLI installed?
  │       │   │
  │       │   ├─► YES ──► Use CLI method
  │       │   │           └─► supabase db push
  │       │   │
  │       │   └─► NO ──► Show manual instructions
  │       │               └─► Use consolidate script
  │       │
  │       └─► Display: Migration status
  │
  ├─► Verify
  │   └─► Check output messages
  │
  └─► DONE ✅
```

---

## 📦 Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    LOCAL DATABASE                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   SQLite     │  │ PostgreSQL   │  │  Migration   │      │
│  │   (Dev)      │  │   (Local)    │  │    Files     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Migration
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    CONSOLIDATION                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  supabase/migrations/*.sql (48 files)                │   │
│  │  ├─ 20250101000000_create_role_permissions_table.sql│   │
│  │  ├─ 20250115000000_add_payment_update_field.sql     │   │
│  │  ├─ 20250116000000_create_notifications_table.sql   │   │
│  │  └─ ... (45 more files)                             │   │
│  └──────────────────────────────────────────────────────┘   │
│                              │                               │
│                              │ Consolidate                   │
│                              ▼                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  database/supabase-complete-migration.sql            │   │
│  │  (Single consolidated file)                          │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              │ Execute
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    SUPABASE DATABASE                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Tables     │  │  Functions   │  │   Triggers   │      │
│  │   (30+)      │  │   (10+)      │  │   (15+)      │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Indexes    │  │ Extensions   │  │ Default Data │      │
│  │   (40+)      │  │    (2)       │  │     (✓)      │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔍 Execution Flow Detail

```
BEGIN TRANSACTION
  │
  ├─► STEP 1: Extensions
  │   ├─ CREATE EXTENSION uuid-ossp
  │   └─ CREATE EXTENSION pgcrypto
  │
  ├─► STEP 2: Tables (Ordered by dependency)
  │   ├─ groups
  │   ├─ categories
  │   ├─ units
  │   ├─ customers
  │   ├─ suppliers
  │   ├─ materials
  │   ├─ products
  │   ├─ order_statuses
  │   ├─ orders
  │   ├─ order_items
  │   ├─ payment_types
  │   ├─ transactions
  │   ├─ inventory_movements
  │   ├─ notifications
  │   ├─ employees
  │   ├─ users
  │   ├─ roles
  │   ├─ role_permissions
  │   ├─ transaction_master
  │   ├─ chart_of_accounts
  │   ├─ cash_accounts
  │   ├─ journal_entries
  │   ├─ journal_entry_lines
  │   └─ pos_accounting
  │
  ├─► STEP 3: Indexes
  │   ├─ idx_customers_kode
  │   ├─ idx_products_kode
  │   ├─ idx_orders_order_number
  │   └─ ... (40+ indexes)
  │
  ├─► STEP 4: Functions
  │   ├─ update_updated_at_column()
  │   ├─ accounting functions
  │   └─ payment functions
  │
  ├─► STEP 5: Triggers
  │   ├─ update_groups_updated_at
  │   ├─ update_customers_updated_at
  │   ├─ payment_update_trigger
  │   └─ ... (15+ triggers)
  │
  ├─► STEP 6: Default Data
  │   ├─ INSERT order_statuses
  │   ├─ INSERT payment_types
  │   ├─ INSERT groups
  │   ├─ INSERT categories
  │   ├─ INSERT units
  │   ├─ INSERT chart_of_accounts
  │   ├─ INSERT cash_accounts
  │   └─ INSERT default admin
  │
  └─► COMMIT
```

---

## ⚠️ Error Handling Flow

```
Execute Migration
  │
  ├─► Success? ──YES──► Continue
  │                     └─► Next migration
  │
  └─► Error? ──YES──► Check Error Type
                      │
                      ├─► "relation already exists"
                      │   └─► Skip or DROP CASCADE
                      │
                      ├─► "permission denied"
                      │   └─► Check user role
                      │
                      ├─► "function already exists"
                      │   └─► Use CREATE OR REPLACE
                      │
                      └─► Other errors
                          └─► ROLLBACK
                              └─► Fix issue
                                  └─► Retry
```

---

## 🔄 Rollback Flow

```
Error Detected
  │
  ├─► ROLLBACK Transaction
  │   └─► Undo all changes
  │
  ├─► Identify Issue
  │   ├─► Check error message
  │   ├─► Check logs
  │   └─► Review SQL
  │
  ├─► Fix Issue
  │   ├─► Edit migration file
  │   ├─► Fix dependencies
  │   └─► Update schema
  │
  └─► Retry Migration
      ├─► Option 1: supabase db reset
      ├─► Option 2: Manual fix
      └─► Option 3: Restore backup
```

---

## ✅ Verification Flow

```
Migration Complete
  │
  ├─► Check Tables
  │   └─► SELECT COUNT(*) FROM information_schema.tables
  │       └─► Expected: 30+
  │
  ├─► Check Functions
  │   └─► SELECT COUNT(*) FROM information_schema.routines
  │       └─► Expected: 10+
  │
  ├─► Check Triggers
  │   └─► SELECT COUNT(*) FROM information_schema.triggers
  │       └─► Expected: 15+
  │
  ├─► Check Default Data
  │   ├─► SELECT * FROM order_statuses
  │   ├─► SELECT * FROM payment_types
  │   └─► SELECT * FROM users WHERE role = 'Administrator'
  │
  ├─► Test Connection
  │   └─► Run sample queries
  │
  └─► All OK? ──YES──► DONE ✅
                │
                NO
                │
                └─► Review & Fix
```

---

## 🎯 Decision Tree

```
                    Mulai Migrasi
                          │
                          ▼
              Punya Supabase CLI?
                    ╱     ╲
                  YES      NO
                  ╱          ╲
                 ▼            ▼
         Method 1: CLI    Method 2: Manual
         (Recommended)    (Dashboard)
                 │            │
                 └────┬───────┘
                      ▼
              Konsolidasi perlu?
                    ╱     ╲
                  YES      NO
                  ╱          ╲
                 ▼            ▼
         Run consolidate   Direct push
         script first      migrations
                 │            │
                 └────┬───────┘
                      ▼
              Execute Migration
                      │
                      ▼
                  Success?
                    ╱     ╲
                  YES      NO
                  ╱          ╲
                 ▼            ▼
              Verify      Troubleshoot
                 │            │
                 ▼            ▼
              DONE ✅      Fix & Retry
```

---

## 📊 Component Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    STUDIO POS SYSTEM                         │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐         ┌──────────────┐                 │
│  │  Frontend    │────────►│   Backend    │                 │
│  │  (React)     │         │  (Electron)  │                 │
│  └──────────────┘         └──────┬───────┘                 │
│                                   │                          │
│                                   │ Database Connection      │
│                                   ▼                          │
│                          ┌────────────────┐                 │
│                          │  Database      │                 │
│                          │  Abstraction   │                 │
│                          │  Layer         │                 │
│                          └────────┬───────┘                 │
│                                   │                          │
│                    ┌──────────────┼──────────────┐          │
│                    │              │              │          │
│                    ▼              ▼              ▼          │
│            ┌──────────┐   ┌──────────┐   ┌──────────┐     │
│            │ SQLite   │   │PostgreSQL│   │ Supabase │     │
│            │  (Dev)   │   │ (Local)  │   │  (Prod)  │     │
│            └──────────┘   └──────────┘   └──────────┘     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Deployment Flow

```
Development          Staging            Production
    │                   │                   │
    ▼                   ▼                   ▼
┌─────────┐       ┌─────────┐        ┌─────────┐
│ SQLite  │       │Supabase │        │Supabase │
│ Local   │       │ Staging │        │  Prod   │
└────┬────┘       └────┬────┘        └────┬────┘
     │                 │                   │
     │ Test            │ Test              │ Deploy
     ▼                 ▼                   ▼
┌─────────┐       ┌─────────┐        ┌─────────┐
│ Migrate │──────►│ Migrate │───────►│ Migrate │
│ & Test  │       │ & Test  │        │ & Monitor│
└─────────┘       └─────────┘        └─────────┘
```

---

## 📝 Summary

Pilih flow yang sesuai:
- **Cepat & Mudah**: Method 1 (CLI Auto)
- **Manual Control**: Method 2 (Dashboard)
- **Automated**: Method 3 (Scripts)

Semua metode menghasilkan hasil yang sama! ✅
