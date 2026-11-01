# Quick Fix: UUID "null" Error

## ❌ Error
```
Error invoking remote method 'database:create': 
error: invalid input syntax for type uuid: "null"
```

## ✅ Solusi Cepat

### Cara 1: Import Ulang dengan Script Baru (Recommended)

```batch
# 1. Export dari Supabase
scripts\export-from-supabase.bat

# 2. Import ke PostgreSQL
scripts\import-from-supabase.bat
```

Script sudah otomatis membersihkan nilai UUID null!

### Cara 2: Manual Fix di Aplikasi

Restart aplikasi. IPC handler sudah diperbaiki untuk filter UUID null otomatis.

## 📋 Yang Sudah Diperbaiki

✅ `scripts/import-to-local.js` - Auto clean string "null"  
✅ `electron/main.js` - Filter UUID null saat create  
✅ `main.js` - Filter UUID null saat create  
✅ `installer-package/electron/main.js` - Filter UUID null saat create

## 🔍 Penjelasan Singkat

**Masalah:** Data dari Supabase ada yang UUID-nya string `"null"` bukan `null`  
**Solusi:** Script otomatis convert `"null"` → `null` dan skip kolom UUID yang null

## 📚 Dokumentasi Lengkap

- `PANDUAN_IMPORT_SUPABASE_KE_POSTGRESQL.md` - Panduan lengkap
- `FIX_UUID_NULL_ERROR.md` - Technical details

## 🎯 Test

```batch
# Test import
node scripts/import-to-local.js postgresql scripts/studio_pos_export_latest.json

# Cek hasil
psql -U postgres -d studio_pos -c "SELECT COUNT(*) FROM customers;"
```

---

**Status:** ✅ Fixed  
**Date:** 2025-01-15
