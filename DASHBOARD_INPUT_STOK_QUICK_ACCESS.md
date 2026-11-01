# Dashboard Quick Access - Input Stok

## Ringkasan Implementasi

Telah ditambahkan fitur quick access untuk input stok pada halaman Dashboard. Pengguna sekarang dapat dengan cepat menginput stok masuk/keluar langsung dari Dashboard tanpa harus navigasi ke halaman Inventory.

## Perubahan yang Dilakukan

### 1. **Komponen Baru: InputStokModal** (`src/components/InputStokModal.tsx`)
   - Modal reusable untuk input stok masuk dan penggunaan stok
   - Fitur:
     - Pilih bahan/material dari dropdown
     - Mode input: Stok Masuk atau Penggunaan Stok
     - Input jumlah stok
     - Stok opname (opsional)
     - Validasi form
     - Integrasi dengan database untuk update stok
     - Pencatatan mutasi stok ke tabel `inventory_movements`
     - Toast notification untuk feedback

### 2. **Update QuickAccessSection** (`src/components/dashboard/QuickAccessSection.tsx`)
   - Menambahkan icon `Box` dari lucide-react
   - Menambahkan prop `onInputStokClick` ke interface
   - Menambahkan action baru "Input Stok" ke dalam `quickActions`:
     ```typescript
     {
       title: 'Input Stok',
       description: 'Input stok masuk/keluar',
       icon: Box,
       href: '/inventory',
       color: 'bg-green-500 hover:bg-green-600',
       access: 'Inventory'
     }
     ```
   - Update handler `handleQuickAction` untuk menangani klik Input Stok

### 3. **Update Dashboard** (`src/pages/Dashboard.tsx`)
   - Import `InputStokModal` component
   - Menambahkan state `showInputStokModal` untuk mengontrol visibility modal
   - Menambahkan handler:
     - `handleInputStokClick()` - membuka modal input stok
     - `handleInputStokModalClose()` - menutup modal input stok
   - Menambahkan `onInputStokClick` prop ke `QuickAccessSection`
   - Merender `InputStokModal` component

## Cara Penggunaan

1. **Dari Dashboard:**
   - Klik tombol "Input Stok" di bagian Quick Access (panel kanan)
   - Modal input stok akan terbuka

2. **Di Modal Input Stok:**
   - Pilih bahan/material dari dropdown
   - Pilih mode: "Stok Masuk" atau "Penggunaan Stok"
   - Masukkan jumlah stok
   - (Opsional) Masukkan stok opname jika ingin set basis perhitungan
   - Klik "Simpan"

3. **Hasil:**
   - Stok akan terupdate di database
   - Mutasi stok tercatat di tabel `inventory_movements`
   - Notifikasi sukses akan muncul
   - Data inventory akan auto-refresh

## Fitur Teknis

### Perhitungan Stok
- **Stok Masuk:** `stok_akhir = stok_opname + jumlah` (jika ada opname) atau `stok_akhir += jumlah`
- **Penggunaan Stok:** `stok_akhir = stok_opname - jumlah` (jika ada opname) atau `stok_akhir -= jumlah`

### Pencatatan Mutasi
Setiap input stok akan dicatat ke tabel `inventory_movements` dengan:
- `material_id`: ID bahan yang diupdate
- `tanggal`: Timestamp saat ini
- `tipe_mutasi`: 'stok_masuk' atau 'stok_keluar'
- `jumlah`: Jumlah stok yang diinput
- `keterangan`: Deskripsi mutasi
- `user_id`: null (bisa diupdate untuk tracking user)

### Role Access
Quick access "Input Stok" akan muncul jika user memiliki akses ke modul 'Inventory'.

## Dependencies
- `@/hooks/useMaterials` - untuk fetch data materials
- `@/services/databaseService` - untuk CRUD operations
- `@/hooks/use-toast` - untuk notifikasi
- `dayjs` - untuk timestamp
- Komponen UI dari shadcn/ui: Dialog, Button, Input, Select, RadioGroup, Label

## Testing
Pastikan untuk test:
1. ✅ Modal terbuka dari Dashboard Quick Access
2. ✅ Dropdown materials terisi dengan benar
3. ✅ Mode input/usage berfungsi
4. ✅ Validasi form (material wajib dipilih)
5. ✅ Update stok ke database
6. ✅ Pencatatan mutasi stok
7. ✅ Toast notification muncul
8. ✅ Modal tertutup setelah submit
9. ✅ Data refresh setelah input
10. ✅ Role access bekerja dengan benar

## Notes
- Lint errors di `accountingService.ts` adalah pre-existing dan tidak terkait dengan perubahan ini
- Modal menggunakan komponen yang sama dengan yang ada di halaman Inventory untuk konsistensi
- Auto-refresh inventory data menggunakan React Query's refetch
