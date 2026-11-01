# Konfigurasi Nama Program

## Overview
Sistem memungkinkan Anda untuk mengubah nama program sesuai dengan kebutuhan bisnis Anda. Nama program dapat dikonfigurasi melalui halaman Settings dan akan ditampilkan di berbagai tempat dalam aplikasi.

## Cara Mengubah Nama Program

### 1. Melalui Halaman Settings
1. Buka aplikasi dan navigasi ke **Settings** (⚙️)
2. Pilih tab **Program Settings**
3. Ubah field **Program Name** sesuai keinginan (default: "Azuro")
4. Klik tombol **Simpan Semua** untuk menyimpan perubahan

### 2. Nama Program Tersimpan
Nama program disimpan di `localStorage` dengan key: `programName`

## Menggunakan Nama Program di Komponen

### Menggunakan Hook `useProgramSettings`

```typescript
import { useProgramSettings } from '@/hooks/use-program-settings';

export function MyComponent() {
  const { programName, programLogo, currency } = useProgramSettings();

  return (
    <div>
      <h1>{programName}</h1>
      {programLogo && <img src={programLogo} alt={programName} />}
      <p>Mata Uang: {currency}</p>
    </div>
  );
}
```

### Mengakses Langsung dari localStorage

```typescript
const programName = localStorage.getItem('programName') || 'Azuro';
```

## Lokasi Penggunaan Nama Program

### 1. **Halaman Kasir (Cashier Page)**
Nama program ditampilkan di header halaman kasir untuk identifikasi sistem.

### 2. **Print Output**
Nama program dapat ditampilkan di:
- Header struk/nota
- Receipt print
- SPK (Surat Pesan Kerja)

### 3. **Dashboard**
Nama program ditampilkan di title halaman dan header aplikasi.

### 4. **Browser Tab Title**
Nama program dapat digunakan di title browser untuk identifikasi tab.

## Contoh Implementasi di Halaman Kasir

```typescript
import { useProgramSettings } from '@/hooks/use-program-settings';

export function CashierPage() {
  const { programName, programLogo } = useProgramSettings();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header dengan Nama Program */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center gap-3">
            {programLogo && (
              <img 
                src={programLogo} 
                alt={programName}
                className="h-10 w-10"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {programName}
              </h1>
              <p className="text-sm text-gray-600">Sistem Kasir</p>
            </div>
          </div>
        </div>
      </div>

      {/* Konten Kasir */}
      <div className="max-w-7xl mx-auto p-6">
        {/* ... konten kasir ... */}
      </div>
    </div>
  );
}
```

## Contoh Implementasi di Print

```typescript
import { useProgramSettings } from '@/hooks/use-program-settings';

export function PrintReceipt() {
  const { programName } = useProgramSettings();

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${programName} - Receipt</title>
    </head>
    <body>
      <div style="text-align: center; font-weight: bold; font-size: 16px;">
        ${programName}
      </div>
      <!-- ... konten receipt ... -->
    </body>
    </html>
  `;

  return htmlContent;
}
```

## Konfigurasi Tambahan

### Program Logo
- Upload logo program di Settings > Program Settings
- Format: PNG, JPG, atau SVG
- Ukuran maksimal: 2MB
- Logo disimpan sebagai base64 di localStorage

### Currency
- Pilih mata uang di Settings > Program Settings
- Default: IDR (Indonesian Rupiah)
- Digunakan untuk format currency di seluruh aplikasi

## Storage Information

### localStorage Keys
- `programName` - Nama program (string)
- `programLogo` - Logo program (base64 string)
- `currency` - Mata uang (string)

### Contoh Data
```javascript
localStorage.getItem('programName')  // "Studio POS"
localStorage.getItem('programLogo')  // "data:image/png;base64,iVBORw0KGgo..."
localStorage.getItem('currency')     // "IDR"
```

## Best Practices

1. **Gunakan Hook** - Selalu gunakan `useProgramSettings` hook untuk mengakses pengaturan program
2. **Fallback Value** - Selalu sediakan fallback value jika pengaturan tidak ditemukan
3. **Real-time Update** - Perubahan di Settings akan langsung tercermin di aplikasi
4. **Responsive Design** - Pastikan nama program responsif di berbagai ukuran layar

## Troubleshooting

### Nama Program Tidak Berubah
1. Pastikan Anda sudah klik tombol "Simpan Semua" di Settings
2. Refresh halaman browser (Ctrl+R atau Cmd+R)
3. Clear browser cache jika masih tidak berubah

### Logo Tidak Muncul
1. Pastikan file adalah gambar valid (PNG, JPG, SVG)
2. Ukuran file tidak melebihi 2MB
3. Refresh halaman setelah upload

### Pengaturan Hilang Setelah Restart
- Pengaturan disimpan di localStorage browser
- Jika localStorage dihapus, pengaturan akan kembali ke default
- Untuk penyimpanan permanen, pertimbangkan untuk menyimpan ke database

## Integrasi dengan Database (Opsional)

Untuk penyimpanan permanen, Anda dapat mengintegrasikan dengan database:

```typescript
// Simpan ke database
const saveProgramSettings = async (settings: ProgramSettings) => {
  const { data, error } = await supabase
    .from('program_settings')
    .upsert([settings])
    .select();
  
  if (!error) {
    // Simpan juga ke localStorage untuk akses cepat
    localStorage.setItem('programName', settings.program_name);
  }
};

// Load dari database
const loadProgramSettings = async () => {
  const { data, error } = await supabase
    .from('program_settings')
    .select('*')
    .single();
  
  if (data) {
    localStorage.setItem('programName', data.program_name);
  }
};
```

## Files Reference

- **Hook**: `src/hooks/use-program-settings.ts`
- **Settings Component**: `src/components/settings/ProgramSettings.tsx`
- **Settings Page**: `src/pages/Settings.tsx`
- **Documentation**: `PROGRAM_NAME_CONFIG.md`
