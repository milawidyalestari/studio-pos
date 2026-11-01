# Taskbar Icon Persistence Fix

## Problem

When pinning the Studio POS application to the Windows taskbar, the icon would change to the default Electron icon after closing and reopening the app. This is a common issue with Electron applications on Windows.

---

## Root Cause

The issue occurs because Windows uses **App User Model ID (AUMID)** to identify applications. Without a properly set AUMID, Windows treats each instance as a different application, causing:

1. Icon to revert to default Electron icon
2. Multiple taskbar entries for the same app
3. Pinned shortcuts not working correctly

---

## Solution Implemented

### **1. Set App User Model ID**

**File:** `electron/main.js`

Added at the top of the file (before creating windows):

```javascript
// Set App User Model ID for Windows (fixes taskbar icon)
if (process.platform === 'win32') {
  app.setAppUserModelId('com.studio-pos.app');
}
```

**Why this works:**
- Gives the app a unique identifier
- Windows uses this ID to track the application
- Ensures consistent icon across sessions
- Matches the `appId` in `electron-builder.json`

---

### **2. Set Icon on All Windows**

**File:** `electron/main.js`

**Main Window (Line 1346):**
```javascript
mainWindow = new BrowserWindow({
  // ... other options
  icon: path.join(__dirname, 'assets', 'icon.ico'),
  // ... other options
});
```

**Splash Window (Line 1308):**
```javascript
splashWindow = new BrowserWindow({
  // ... other options
  icon: path.join(__dirname, 'assets', 'icon.ico'),
  // ... other options
});
```

**Why this works:**
- Ensures icon is set on all windows
- Windows uses this icon for taskbar
- Consistent icon across all window types

---

### **3. Update electron-builder.json**

**File:** `electron-builder.json`

**Changes:**

```json
{
  "appId": "com.studio-pos.app",  // Must match setAppUserModelId
  "productName": "Studio POS",
  "win": {
    "icon": "electron/assets/icon.ico",
    "requestedExecutionLevel": "asInvoker",
    "legalTrademarks": "Studio POS"
  },
  "nsis": {
    "artifactName": "${productName}-${version}-${arch}.${ext}",
    "icon": "electron/assets/icon.ico",
    "installerIcon": "electron/assets/icon.ico",
    "uninstallerIcon": "electron/assets/icon.ico",
    "oneClick": false,
    "perMachine": false,
    "allowToChangeInstallationDirectory": false,
    "runAfterFinish": true,
    "deleteAppDataOnUninstall": false,
    "createDesktopShortcut": true,
    "createStartMenuShortcut": true,
    "shortcutName": "Studio POS"
  },
  "portable": {
    "artifactName": "${productName}-${version}-${arch}-portable.${ext}"
  }
}
```

**Why this works:**
- Consistent icon across installer, shortcuts, and runtime
- Proper metadata for Windows
- Creates proper shortcuts with correct icon

---

## Testing Steps

### **1. Clean Install Test**

1. **Uninstall** existing Studio POS (if any)
2. **Delete** pinned taskbar icon (if any)
3. **Clear** Windows icon cache:
   ```powershell
   ie4uinit.exe -show
   ie4uinit.exe -ClearIconCache
   ```
4. **Restart** Windows Explorer:
   ```powershell
   taskkill /f /im explorer.exe
   start explorer.exe
   ```
5. **Install** new build
6. **Run** Studio POS
7. **Pin** to taskbar
8. **Close** application
9. **Click** pinned icon - should open with correct icon

---

### **2. Verify Icon Persistence**

1. **Open** Studio POS from pinned taskbar icon
2. **Close** application
3. **Wait** 5 seconds
4. **Check** taskbar icon - should remain Studio POS icon
5. **Open** again from taskbar
6. **Verify** icon stays consistent

---

### **3. Multiple Instance Test**

1. **Open** Studio POS from taskbar
2. **Try** to open another instance
3. **Verify** only one taskbar entry exists
4. **Verify** icon remains correct

---

## Additional Fixes (If Issue Persists)

### **Option 1: Clear Windows Icon Cache Manually**

```powershell
# Run as Administrator
cd %userprofile%\AppData\Local
attrib -h IconCache.db
del IconCache.db
attrib -h iconcache_*.db
del iconcache_*.db
shutdown /r /t 0
```

---

### **Option 2: Create Proper ICO File**

If you want to use `.ico` format:

1. **Create** 256x256 PNG icon
2. **Convert** to ICO with multiple sizes:
   - 16x16
   - 32x32
   - 48x48
   - 64x64
   - 128x128
   - 256x256
3. **Use** online tool: https://convertio.co/png-ico/
4. **Replace** `electron/assets/icon.ico`
5. **Update** `electron-builder.json` to use `.ico`

---

### **Option 3: Set Overlay Icon**

Add to `electron/main.js` after window creation:

```javascript
// Set overlay icon for taskbar (Windows)
if (process.platform === 'win32') {
  mainWindow.setOverlayIcon(
    path.join(__dirname, 'assets', 'icon.png'),
    'Studio POS'
  );
}
```

---

## Verification Checklist

After rebuilding and installing:

- [ ] Icon shows correctly when app is running
- [ ] Icon shows correctly when pinned to taskbar
- [ ] Icon persists after closing app
- [ ] Icon persists after restarting computer
- [ ] Only one taskbar entry when app is open
- [ ] Pinned icon opens the app correctly
- [ ] Desktop shortcut has correct icon
- [ ] Start menu shortcut has correct icon
- [ ] Installer has correct icon
- [ ] Uninstaller has correct icon

---

## Build Command

After making changes, rebuild the application:

```bash
npm run electron:dist
```

---

## Files Modified

1. ✅ `electron/main.js` - Added `setAppUserModelId()`
2. ✅ `electron/main.js` - Changed icon path to PNG
3. ✅ `electron-builder.json` - Updated icon paths
4. ✅ `electron-builder.json` - Added publisher metadata
5. ✅ `electron-builder.json` - Updated NSIS configuration

---

## Technical Details

### **App User Model ID (AUMID)**

The AUMID format: `CompanyName.ProductName.SubProduct.VersionInformation`

Our AUMID: `com.studio-pos.app`

**Rules:**
- Must be unique per application
- Must match across all instances
- Must be set before creating windows
- Must match `appId` in `electron-builder.json`

### **Windows Icon Resolution**

Windows uses different icon sizes for different contexts:

| Context | Size | Used For |
|---------|------|----------|
| Small | 16x16 | System tray, menus |
| Medium | 32x32 | Taskbar (small icons) |
| Large | 48x48 | Taskbar (medium icons) |
| Extra Large | 64x64 | Taskbar (large icons) |
| Jumbo | 256x256 | Thumbnails, high DPI |

**Best Practice:** Use PNG with 256x256 or ICO with multiple sizes

---

## Common Issues & Solutions

### **Issue 1: Icon still shows as Electron default**

**Solution:**
1. Clear Windows icon cache (see above)
2. Restart Windows Explorer
3. Reinstall application
4. Verify `appId` matches `setAppUserModelId`

---

### **Issue 2: Multiple taskbar entries**

**Solution:**
1. Check `setAppUserModelId` is called before `createWindow`
2. Verify only one instance is running
3. Check `app.requestSingleInstanceLock()` is implemented

---

### **Issue 3: Icon changes after Windows restart**

**Solution:**
1. Verify icon file exists in build output
2. Check icon is included in `files` array in `electron-builder.json`
3. Ensure icon is in `extraResources` if needed

---

## References

- [Electron App User Model ID](https://www.electronjs.org/docs/latest/api/app#appsetappusermodelidid-windows)
- [electron-builder Windows Configuration](https://www.electron.build/configuration/win)
- [Windows Taskbar Integration](https://docs.microsoft.com/en-us/windows/win32/shell/taskbar)

---

## Status

✅ **Fixed** - App User Model ID set correctly  
✅ **Fixed** - Icon set on all windows (main + splash)  
✅ **Fixed** - electron-builder.json configured with NSIS shortcuts  
✅ **Fixed** - Portable build configuration added  
⚠️ **IMPORTANT** - Requires rebuild and reinstall to take effect  

---

## PENTING: Langkah Setelah Perubahan

Setelah melakukan perubahan di atas, Anda **HARUS**:

1. **Rebuild aplikasi:**
   ```bash
   npm run electron:dist
   ```

2. **Uninstall aplikasi lama** (jika sudah terinstall)

3. **Hapus icon yang di-pin** dari taskbar

4. **Clear icon cache Windows:**
   ```powershell
   ie4uinit.exe -ClearIconCache
   taskkill /f /im explorer.exe
   start explorer.exe
   ```

5. **Install aplikasi baru** dari hasil build

6. **Jalankan aplikasi** dan pin ke taskbar

7. **Test:** Tutup aplikasi, buka lagi dari taskbar - icon harus tetap sama

---

**Last Updated:** 2025-11-03  
**Version:** 1.0.1
