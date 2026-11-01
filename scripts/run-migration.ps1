# PowerShell script to run database migration
# Usage: .\scripts\run-migration.ps1 add_account_id_to_payment_types.sql

param(
    [Parameter(Mandatory=$true)]
    [string]$MigrationFile,
    
    [string]$Host = "localhost",
    [int]$Port = 5432,
    [string]$Database = "studio_pos",
    [string]$User = "postgres",
    [string]$Password = "postgres"
)

$migrationPath = Join-Path $PSScriptRoot "..\database\migrations\$MigrationFile"

Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Database Migration Runner" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Migration File: $MigrationFile" -ForegroundColor Yellow
Write-Host "Database: $Database" -ForegroundColor Yellow
Write-Host "Host: $Host" -ForegroundColor Yellow
Write-Host ""

# Check if migration file exists
if (-not (Test-Path $migrationPath)) {
    Write-Host "ERROR: Migration file not found at: $migrationPath" -ForegroundColor Red
    exit 1
}

# Set PGPASSWORD environment variable
$env:PGPASSWORD = $Password

try {
    Write-Host "Executing migration..." -ForegroundColor Green
    
    # Run psql command
    $result = & psql -h $Host -p $Port -U $User -d $Database -f $migrationPath 2>&1
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "✓ Migration executed successfully!" -ForegroundColor Green
        Write-Host ""
        Write-Host "Output:" -ForegroundColor Cyan
        Write-Host $result
    } else {
        Write-Host ""
        Write-Host "✗ Migration failed!" -ForegroundColor Red
        Write-Host ""
        Write-Host "Error:" -ForegroundColor Red
        Write-Host $result
        exit 1
    }
} catch {
    Write-Host ""
    Write-Host "✗ Error running migration: $_" -ForegroundColor Red
    exit 1
} finally {
    # Clear password from environment
    Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Migration Complete" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
