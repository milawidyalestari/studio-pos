# Perbaikan Format Mata Uang Rupiah

## Masalah
Aplikasi menampilkan format harga yang tidak konsisten:
- Format lama: `Rp17.000,00` atau `Rp17000,00` (tanpa spasi, dengan desimal)
- Format yang diinginkan: `Rp 17.000` (dengan spasi setelah Rp, pemisah ribuan titik, tanpa desimal)

## Solusi yang Diterapkan

### 1. Fungsi Utility Diperbaiki
File yang diupdate:
- `src/utils/formatters.ts` - `formatCurrency()` dan `formatCurrencyDisplay()`
- `src/services/masterData.ts` - `formatCurrency()`
- `src/lib/utils.ts` - `formatCurrency()`

Format baru menggunakan:
```typescript
`Rp ${amount.toLocaleString('id-ID')}`
```

### 2. Komponen yang Diperbaiki
File-file berikut telah diupdate untuk menggunakan format yang benar:

#### Pages
- `src/pages/Cashier.tsx` - Format currency lokal
- `src/pages/Transaction.tsx` - Format currency lokal
- `src/pages/Finance.tsx` - Sudah benar (hanya formatNumber untuk angka)

#### Components
- `src/components/TransactionSummary.tsx` - Format currency lokal
- `src/components/order/ServiceCostSection.tsx` - Menggunakan formatCurrency dari masterData
- `src/components/order/PriceSummarySection.tsx` - Format input Uang Muka dan Pelunasan
- `src/components/settings/StrukSettings.tsx` - Format preview struk
- `src/components/PrintOverlay.tsx` - Format untuk print nota dan struk

#### Services
- `src/services/exportService.ts` - Format untuk export data
- `src/services/printService.ts` - Format untuk print job

## Format yang Digunakan

### Untuk Display (Read-only)
```typescript
const formatCurrency = (amount: number) => {
  return `Rp ${amount.toLocaleString('id-ID')}`;
};
```

Contoh output: `Rp 17.000`, `Rp 1.250.000`

### Untuk Input (Editable)
Menggunakan fungsi dari `utils/formatters.ts`:
```typescript
import { formatCurrencyInput, parseCurrencyInput } from '@/utils/formatters';

// Display
value={formatCurrencyInput(formData.field)}

// Parse saat onChange
onChange={(e) => {
  const rawValue = e.target.value.replace(/[^\d]/g, '');
  onFormDataChange('field', rawValue);
}}
```

## Hasil
Semua harga di aplikasi sekarang menampilkan format yang konsisten:
- **Harga Jual**: Rp 17.000
- **Harga Beli**: Rp 15.000
- **Total**: Rp 1.250.000
- **Uang Muka**: Rp 500.000
- **Sisa**: Rp 750.000

Format ini berlaku di:
- ✅ Halaman Kasir
- ✅ Halaman Transaksi
- ✅ Halaman Finance
- ✅ Form Order (ServiceCostSection, PriceSummarySection)
- ✅ Print Struk/Nota
- ✅ Export Data (Excel, PDF, CSV)
- ✅ Preview Settings

## Catatan Teknis
- Menggunakan `toLocaleString('id-ID')` untuk format Indonesia
- Pemisah ribuan: titik (.)
- Tidak ada desimal untuk Rupiah
- Spasi setelah "Rp" untuk keterbacaan
