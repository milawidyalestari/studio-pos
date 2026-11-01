# Root Home Flow - Electron Application

## Overview
Setelah login berhasil, aplikasi Electron akan menampilkan **Home page** sebagai halaman utama.

## Flow Diagram

```
Electron Start
    ↓
App.tsx (HashRouter)
    ↓
Route "/" (Root)
    ↓
RequireAuth Check
    ├─ Jika tidak login → Redirect ke /login
    └─ Jika login → Tampilkan Home
    ↓
Home.tsx (Welcome Page)
    ├─ Greeting dengan nama user
    ├─ Role badge
    └─ Quick Actions Grid (Dashboard, Kasir, Inventory, Master Data)
```

## Implementation Details

### 1. **Login Page** (`src/pages/Login.tsx`)
- User login dengan username & password
- Setelah berhasil:
  - Save user ke localStorage (`azuro_user`)
  - Refresh role permissions
  - Redirect ke root: `window.location.hash = '/'`
  - Reload page: `window.location.reload()`

### 2. **App Routes** (`src/App.tsx`)
```typescript
// Root route - menampilkan Home
<Route
  path="/"
  element={
    <RequireAuth>
      <Layout>
        <Home />
      </Layout>
    </RequireAuth>
  }
/>

// Alternative home route
<Route
  path="/home"
  element={
    <RequireAuth>
      <Layout>
        <Home />
      </Layout>
    </RequireAuth>
  }
/>
```

### 3. **RequireAuth Component** (`src/App.tsx`)
```typescript
function RequireAuth({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const isLoggedIn = Boolean(localStorage.getItem('azuro_user'));

  React.useEffect(() => {
    if (!isLoggedIn) {
      navigate('/login', { replace: true });
    }
  }, [isLoggedIn, navigate]);

  if (!isLoggedIn) {
    return null;
  }

  return <>{children}</>;
}
```

### 4. **Home Page** (`src/pages/Home.tsx`)
Menampilkan:
- Welcome greeting dengan nama user
- Role badge
- Quick Actions Grid:
  - Dashboard
  - Kasir
  - Inventory
  - Master Data

## User Data Storage

User data disimpan di localStorage dengan key `azuro_user`:
```json
{
  "username": "admin",
  "role": "Administrator",
  "full_name": "Admin User",
  "id": "uuid"
}
```

## Electron Startup Flow

1. **Electron Main Process** (`electron/main.js`)
   - Inisialisasi database
   - Load React app dari dev server atau built files

2. **React App Start**
   - HashRouter check current route
   - Jika tidak ada user di localStorage → show Login
   - Jika ada user → show Home

3. **First Time Users**
   - Akan diarahkan ke Login page
   - Setelah login → redirect ke Home

## Testing

### Test Login Flow
1. Buka aplikasi
2. Login dengan credentials:
   - Username: `admin` / Password: `admin123`
   - Username: `manager` / Password: `manager123`
   - Username: `cashier` / Password: `cashier123`
3. Setelah login → Home page harus muncul

### Test Persistence
1. Login dan masuk ke Home
2. Refresh page (F5)
3. Home page harus tetap ditampilkan (karena user masih di localStorage)

### Test Logout
1. Logout dari aplikasi
2. localStorage `azuro_user` dihapus
3. Redirect ke Login page

## Notes

- ✅ Root home sudah dikonfigurasi dengan benar
- ✅ Login redirect ke home sudah bekerja
- ✅ RequireAuth protection sudah aktif
- ✅ User persistence menggunakan localStorage
- ✅ Layout dengan navigation sudah included

## Customization

Jika ingin mengubah halaman default setelah login:
1. Ubah redirect di `Login.tsx` line 57: `window.location.hash = '/dashboard'`
2. Atau ubah root route di `App.tsx` line 137-146

