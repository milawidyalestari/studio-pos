# Script untuk migrasi otomatis ke Supabase
# PowerShell Script

param(
    [string]$ProjectRef = "",
    [string]$ServiceRoleKey = "",
    [switch]$DryRun = $false
)

$projectRoot = "c:\Main Folder\Downloads\studio-post\studio-pos"
$migrationsDir = Join-Path $projectRoot "supabase\migrations"

Write-Host "=== Supabase Migration Tool ===" -ForegroundColor Green
Write-Host ""

# Check if Supabase CLI is installed
$supabaseCli = Get-Command supabase -ErrorAction SilentlyContinue

if ($supabaseCli) {
    Write-Host "✓ Supabase CLI detected" -ForegroundColor Green
    Write-Host ""
    
    # Method 1: Using Supabase CLI (Recommended)
    Write-Host "=== Method 1: Using Supabase CLI ===" -ForegroundColor Cyan
    Write-Host ""
    
    if ($DryRun) {
        Write-Host "DRY RUN MODE - Commands that would be executed:" -ForegroundColor Yellow
        Write-Host "  supabase db push"
        Write-Host ""
    } else {
        Write-Host "Pushing migrations to Supabase..." -ForegroundColor Yellow
        
        # Change to project directory
        Set-Location $projectRoot
        
        # Push migrations
        $result = supabase db push 2>&1
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✓ Migrations pushed successfully!" -ForegroundColor Green
            Write-Host $result
        } else {
            Write-Host "✗ Error pushing migrations:" -ForegroundColor Red
            Write-Host $result
            Write-Host ""
            Write-Host "Troubleshooting:" -ForegroundColor Yellow
            Write-Host "1. Make sure you're logged in: supabase login"
            Write-Host "2. Link your project: supabase link --project-ref YOUR_PROJECT_REF"
            Write-Host "3. Check your internet connection"
            exit 1
        }
    }
} else {
    Write-Host "✗ Supabase CLI not found" -ForegroundColor Red
    Write-Host ""
    Write-Host "=== Method 2: Manual Migration ===" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Install Supabase CLI first:" -ForegroundColor Yellow
    Write-Host "  npm install -g supabase"
    Write-Host ""
    Write-Host "Or use manual method:" -ForegroundColor Yellow
    Write-Host "1. Run: .\scripts\consolidate-migrations.ps1"
    Write-Host "2. Open Supabase Dashboard > SQL Editor"
    Write-Host "3. Copy-paste content from: database\supabase-complete-migration.sql"
    Write-Host "4. Click 'Run'"
    Write-Host ""
}

Write-Host ""
Write-Host "=== Migration Files ===" -ForegroundColor Cyan
$sqlFiles = Get-ChildItem -Path $migrationsDir -Filter "*.sql" | Sort-Object Name
Write-Host "Total files: $($sqlFiles.Count)"
Write-Host ""

foreach ($file in $sqlFiles) {
    Write-Host "  ✓ $($file.Name)" -ForegroundColor Gray
}

Write-Host ""
Write-Host "=== Verification Steps ===" -ForegroundColor Cyan
Write-Host "After migration, verify in Supabase Dashboard:"
Write-Host "1. Table Editor - Check all tables are created"
Write-Host "2. Database > Functions - Check functions"
Write-Host "3. Database > Triggers - Check triggers"
Write-Host "4. SQL Editor - Run verification queries"
Write-Host ""

Write-Host "=== Verification Queries ===" -ForegroundColor Cyan
Write-Host @"
-- Check tables
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' ORDER BY table_name;

-- Check functions
SELECT routine_name FROM information_schema.routines 
WHERE routine_schema = 'public' ORDER BY routine_name;

-- Check triggers
SELECT trigger_name, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public';
"@
Write-Host ""
