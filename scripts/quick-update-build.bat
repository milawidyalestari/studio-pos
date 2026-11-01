@echo off
echo ========================================
echo Studio POS - Quick Update Build
echo ========================================
echo.

REM Increment patch version
echo Incrementing version...
node -e "const fs=require('fs');const p=require('./package.json');const v=p.version.split('.');v[2]=parseInt(v[2])+1;p.version=v.join('.');fs.writeFileSync('package.json',JSON.stringify(p,null,2));"

echo New version:
node -p "require('./package.json').version"
echo.

REM Build update installer
echo Building update installer...
call scripts\build-update-installer.bat

echo.
echo ========================================
echo Quick Update Build Complete!
echo ========================================
pause
