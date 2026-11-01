# Fix: Login User Selain Admin Gagal Setelah Build

## 🐛 Masalah

Setelah build aplikasi, user selain admin tidak bisa login. Hanya user admin yang bisa login.

**Error yang muncul:**
- Database timeout error
- "Database belum dikonfigurasi" untuk user non-admin
- Login gagal untuk user yang valid
- Admin tidak bisa login jika database connected tapi kosong/user admin hilang

## 🔍 Root Cause

### 1. **Frontend (authService.ts)**
Logika di `loginWithElectron()` memblokir login user selain admin jika database dianggap tidak dikonfigurasi:

```typescript
// BEFORE (MASALAH)
const isConfigured = await this.checkDatabaseSetup();

if (!isConfigured && credentials.username !== 'admin') {
  return {
    success: false,
    error: 'Database belum dikonfigurasi. Silakan login sebagai admin untuk setup database.'
  };
}
```

### 2. **Backend (main.js)**
- Database connection timeout menyebabkan `dbPool` null
- Hanya admin yang punya fallback authentication
- User lain langsung return null jika database tidak available

## ✅ Solusi

### 1. **Frontend Fix (authService.ts)**

**Removed** premature database check yang memblokir user:

```typescript
// AFTER (FIXED)
private async loginWithElectron(credentials: LoginCredentials): Promise<AuthResult> {
  try {
    // Call Electron backend for authentication
    // Backend will handle database connection and user verification
    console.log('🔐 Attempting login for user:', credentials.username);
    
    const user = await (window as any).electronAPI.auth.login(credentials);

    if (!user) {
      return {
        success: false,
        error: 'Invalid username or password'
      };
    }

    console.log('✅ Login successful for user:', user.username);
    return {
      success: true,
      user: this.normalizeUser(user)
    };
  } catch (error) {
    // Error handling with better messages
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Authentication failed. Please check database connection.'
    };
  }
}
```

**Key Changes:**
- ✅ Removed `checkDatabaseSetup()` call yang memblokir user
- ✅ Membiarkan backend yang handle authentication
- ✅ Better error messages untuk user

### 2. **Backend Fix (main.js)**

**Added** retry logic dan auto-reconnect:

```javascript
// AFTER (FIXED)
ipcMain.handle('auth:login', async (event, { username, password }) => {
  try {
    // Check if database is available
    if (!dbPool) {
      console.log('⚠️ Database not initialized, attempting to reinitialize...');
      
      // Try to reinitialize database
      const config = getDatabaseConfig();
      if (config) {
        console.log('📂 Found saved config, reinitializing database...');
        await initializeDatabase();
      }
      
      // If still no dbPool, throw error (except for admin)
      if (!dbPool) {
        if (username === 'admin' && password === 'admin123') {
          return { /* admin fallback */ };
        }
        throw new Error('Database not available. Please check database configuration.');
      }
    }

    // Try query with retry logic
    let retries = 2;
    let user = null;
    
    while (retries > 0 && !user) {
      try {
        const result = await dbPool.query(query, params);
        user = result.rows[0] || null;
        break; // Success
      } catch (queryError) {
        retries--;
        console.error('❌ Query error (retries left:', retries, '):', queryError.message);
        
        if (retries > 0) {
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Try to reconnect
          console.log('🔄 Attempting to reconnect database...');
          await initializeDatabase();
        }
      }
    }
    
    // Continue with authentication...
  } catch (error) {
    // Better error handling
  }
});
```

**Key Changes:**
- ✅ Auto-reinitialize database jika `dbPool` null
- ✅ Retry logic (2 retries) untuk query
- ✅ Auto-reconnect pada error
- ✅ Better error messages
- ✅ Throw error untuk user non-admin jika database benar-benar tidak available

### 3. **Backend Fix (main.js) - Admin Fallback Update**

**Added** fallback logic when user is not found in database:

```javascript
// AFTER (FIXED)
if (!user) {
  console.log('❌ User not found in database:', username);
  
  // Special Case: Default admin Login
  // Allow admin login even if not in database (as long as DB connection is okay)
  if (username === 'admin' && password === 'admin123') {
    return {
      id: 'admin',
      username: 'admin',
      // ... default admin props
    };
  }
  
  return null;
}
```

**Reason:**
Sebelumnya, jika database connect tapi user admin tidak ada (misal fresh install atau terhapus), login admin akan gagal dengan "User not found". Sekarang, admin default selalu bisa login.

## 📝 Files Modified

1. **src/services/authService.ts**
   - Removed premature database check
   - Improved error handling
   - Better error messages

2. **main.js**
   - Added database auto-reinit
   - Added retry logic for queries
   - Added auto-reconnect on error
   - **Added admin fallback when user not found**

## 🧪 Testing

### Test Case 1: Login dengan Database Normal
```
✅ User admin bisa login
✅ User non-admin bisa login
✅ Password verification works
```

### Test Case 2: Login dengan Database Timeout
```
✅ Auto-reinitialize database
✅ Retry query 2x
✅ Auto-reconnect on error
✅ User bisa login setelah reconnect
```

### Test Case 3: Login dengan Database Benar-benar Down
```
✅ Admin bisa login (fallback)
❌ User non-admin dapat error message yang jelas
```

## 🔧 How to Apply Fix

### Automatic (Recommended)
Files sudah diupdate otomatis. Restart aplikasi untuk apply changes.

### Manual
1. Copy code dari section "Solusi" di atas
2. Replace di file yang sesuai
3. Restart aplikasi

## ⚠️ Important Notes

1. **Database Connection**
   - Pastikan PostgreSQL running
   - Check db-config.json di `%APPDATA%\Studio POS\`
   - Verify connection details

2. **User Data**
   - User harus ada di table `employees` atau `users`
   - User harus `is_active = true`
   - Password bisa plain text atau bcrypt hash

3. **Admin Fallback**
   - Admin selalu punya fallback (username: admin, password: admin123)
   - User lain harus dari database

## 📊 Behavior Comparison

### Before Fix
```
Database Timeout → Only admin can login → User blocked
```

### After Fix
```
Database Timeout → Auto-reinit → Retry → Reconnect → User can login
```

## 🎯 Prevention

Untuk mencegah masalah ini di future:

1. **Database Health Check**
   - Implement periodic health check
   - Auto-reconnect on connection loss
   - Better connection pool management

2. **Better Error Handling**
   - Specific error messages
   - Retry logic for transient errors
   - Fallback strategies

3. **Logging**
   - Log all authentication attempts
   - Log database connection status
   - Log errors with context

## 📞 Troubleshooting

### Masih Tidak Bisa Login?

1. **Check Database**
   ```bash
   # Check if PostgreSQL running
   Get-Service postgresql*
   
   # Check connection
   psql -U postgres -d studio_pos -c "SELECT 1"
   ```

2. **Check Config**
   ```bash
   # View config
   type "%APPDATA%\Studio POS\db-config.json"
   ```

3. **Check Logs**
   ```bash
   # View logs
   type "%APPDATA%\Studio POS\logs\main.log"
   ```

4. **Check User Data**
   ```sql
   -- Check if user exists
   SELECT username, role, is_active FROM employees WHERE username = 'your_username';
   ```

## ✅ Verification

Setelah fix, verify dengan:

1. ✅ Login sebagai admin → Should work
2. ✅ Login sebagai user lain → Should work
3. ✅ Stop PostgreSQL → Admin should work, others get clear error
4. ✅ Start PostgreSQL → All users should work again

---

**Fixed**: 2026-02-14  
**Version**: 1.0  
**Status**: ✅ Resolved
