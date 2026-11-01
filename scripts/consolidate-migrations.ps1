# Script untuk menggabungkan semua file migration menjadi satu file
# PowerShell Script

$projectRoot = "c:\Main Folder\Downloads\studio-post\studio-pos"
$migrationsDir = Join-Path $projectRoot "supabase\migrations"
$outputFile = Join-Path $projectRoot "database\supabase-complete-migration.sql"

Write-Host "=== Consolidating Supabase Migrations ===" -ForegroundColor Green
Write-Host "Source: $migrationsDir"
Write-Host "Output: $outputFile"
Write-Host ""

# Header
$content = @"
-- ============================================
-- SUPABASE COMPLETE MIGRATION
-- Generated: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
-- ============================================
-- This file consolidates all migration files
-- Execute this in Supabase SQL Editor
-- ============================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Start transaction
BEGIN;

"@

# Get all SQL files sorted by name (timestamp)
$sqlFiles = Get-ChildItem -Path $migrationsDir -Filter "*.sql" | Sort-Object Name

Write-Host "Found $($sqlFiles.Count) migration files:" -ForegroundColor Cyan
foreach ($file in $sqlFiles) {
    Write-Host "  - $($file.Name)"
}
Write-Host ""

# Process each file
foreach ($file in $sqlFiles) {
    Write-Host "Processing: $($file.Name)" -ForegroundColor Yellow
    
    $content += @"

-- ============================================
-- Migration: $($file.Name)
-- ============================================

"@
    
    $fileContent = Get-Content -Path $file.FullName -Raw -Encoding UTF8
    $content += $fileContent
    $content += "`n`n"
}

# Footer
$content += @"

-- Commit transaction
COMMIT;

-- ============================================
-- Migration Complete
-- ============================================
"@

# Write to output file
$content | Out-File -FilePath $outputFile -Encoding UTF8

Write-Host ""
Write-Host "=== Consolidation Complete ===" -ForegroundColor Green
Write-Host "Output file: $outputFile"
Write-Host "File size: $((Get-Item $outputFile).Length / 1KB) KB"
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Open Supabase Dashboard > SQL Editor"
Write-Host "2. Copy-paste the content of: $outputFile"
Write-Host "3. Click 'Run' to execute"
Write-Host ""
