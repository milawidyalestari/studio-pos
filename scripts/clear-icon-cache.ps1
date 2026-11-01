# Clear Windows Icon Cache
# Run this script as Administrator to clear Windows icon cache
# This helps fix taskbar icon issues

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Clear Windows Icon Cache" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "⚠️  This script requires Administrator privileges" -ForegroundColor Yellow
    Write-Host "   Please run PowerShell as Administrator and try again" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit
}

Write-Host "✓ Running with Administrator privileges" -ForegroundColor Green
Write-Host ""

# Stop Explorer
Write-Host "1. Stopping Windows Explorer..." -ForegroundColor Yellow
Stop-Process -Name explorer -Force
Start-Sleep -Seconds 2
Write-Host "   ✓ Explorer stopped" -ForegroundColor Green
Write-Host ""

# Clear icon cache
Write-Host "2. Clearing icon cache..." -ForegroundColor Yellow

$iconCachePath = "$env:LOCALAPPDATA\IconCache.db"
$iconCacheFolder = "$env:LOCALAPPDATA\Microsoft\Windows\Explorer"

# Remove IconCache.db
if (Test-Path $iconCachePath) {
    Remove-Item $iconCachePath -Force -ErrorAction SilentlyContinue
    Write-Host "   ✓ Removed IconCache.db" -ForegroundColor Green
} else {
    Write-Host "   - IconCache.db not found" -ForegroundColor Gray
}

# Remove icon cache files
if (Test-Path $iconCacheFolder) {
    Get-ChildItem -Path $iconCacheFolder -Filter "iconcache_*.db" | ForEach-Object {
        Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
        Write-Host "   ✓ Removed $($_.Name)" -ForegroundColor Green
    }
    
    Get-ChildItem -Path $iconCacheFolder -Filter "thumbcache_*.db" | ForEach-Object {
        Remove-Item $_.FullName -Force -ErrorAction SilentlyContinue
        Write-Host "   ✓ Removed $($_.Name)" -ForegroundColor Green
    }
} else {
    Write-Host "   - Icon cache folder not found" -ForegroundColor Gray
}

Write-Host ""

# Clear IE icon cache
Write-Host "3. Clearing IE icon cache..." -ForegroundColor Yellow
Start-Process "ie4uinit.exe" -ArgumentList "-show" -Wait -NoNewWindow -ErrorAction SilentlyContinue
Start-Process "ie4uinit.exe" -ArgumentList "-ClearIconCache" -Wait -NoNewWindow -ErrorAction SilentlyContinue
Write-Host "   ✓ IE icon cache cleared" -ForegroundColor Green
Write-Host ""

# Restart Explorer
Write-Host "4. Restarting Windows Explorer..." -ForegroundColor Yellow
Start-Process explorer.exe
Start-Sleep -Seconds 2
Write-Host "   ✓ Explorer restarted" -ForegroundColor Green
Write-Host ""

Write-Host "========================================" -ForegroundColor Green
Write-Host "  ✓ Icon cache cleared successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Uninstall Studio POS (if installed)" -ForegroundColor White
Write-Host "2. Remove pinned taskbar icon" -ForegroundColor White
Write-Host "3. Rebuild application: npm run electron:dist" -ForegroundColor White
Write-Host "4. Install new build" -ForegroundColor White
Write-Host "5. Pin to taskbar and test" -ForegroundColor White
Write-Host ""
Read-Host "Press Enter to exit"
