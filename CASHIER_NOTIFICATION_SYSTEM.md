# Sistem Notifikasi Kasir - Windows Flash Effect

## Overview

Mengganti semua popup `alert()` di halaman Kasir dengan sistem notifikasi visual yang menggunakan efek kedipan seperti Windows.

## Perubahan yang Dilakukan

### 1. State Management untuk Notifikasi

```typescript
// Error notification state
const [errorMessage, setErrorMessage] = useState<string>('');
const [showError, setShowError] = useState<boolean>(false);
const [isFlashing, setIsFlashing] = useState<boolean>(false);

// Success notification state
const [successMessage, setSuccessMessage] = useState<string>('');
const [showSuccess, setShowSuccess] = useState<boolean>(false);
```

### 2. Fungsi untuk Menampilkan Error dengan Flash Effect

```typescript
const showErrorNotification = (message: string) => {
  setErrorMessage(message);
  setShowError(true);
  setIsFlashing(true);
  
  // Flash effect (3 times) - seperti Windows error
  setTimeout(() => setIsFlashing(false), 100);
  setTimeout(() => setIsFlashing(true), 200);
  setTimeout(() => setIsFlashing(false), 300);
  setTimeout(() => setIsFlashing(true), 400);
  setTimeout(() => setIsFlashing(false), 500);
  setTimeout(() => setIsFlashing(true), 600);
  setTimeout(() => setIsFlashing(false), 700);
  
  // Auto hide after 4 seconds
  setTimeout(() => {
    setShowError(false);
    setErrorMessage('');
  }, 4000);
};
```

### 3. Fungsi untuk Menampilkan Success Notification

```typescript
const showSuccessNotification = (message: string) => {
  setSuccessMessage(message);
  setShowSuccess(true);
  
  // Auto hide after 3 seconds
  setTimeout(() => {
    setShowSuccess(false);
    setSuccessMessage('');
  }, 3000);
};
```

### 4. UI Notifikasi

#### Error Notification (Merah)
```tsx
{showError && (
  <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 animate-in slide-in-from-top duration-300">
    <Alert className="bg-red-50 border-red-500 border-2 shadow-lg max-w-md">
      <AlertCircle className="h-5 w-5 text-red-600" />
      <AlertDescription className="text-red-800 font-medium whitespace-pre-line">
        {errorMessage}
      </AlertDescription>
    </Alert>
  </div>
)}
```

#### Success Notification (Hijau)
```tsx
{showSuccess && (
  <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 animate-in slide-in-from-top duration-300">
    <Alert className="bg-green-50 border-green-500 border-2 shadow-lg max-w-md">
      <AlertCircle className="h-5 w-5 text-green-600" />
      <AlertDescription className="text-green-800 font-medium whitespace-pre-line">
        {successMessage}
      </AlertDescription>
    </Alert>
  </div>
)}
```

#### Flash Effect pada Background
```tsx
<div className={`h-screen bg-gray-50 p-6 flex flex-col overflow-hidden transition-all duration-100 ${
  isFlashing ? 'bg-red-100' : ''
}`}>
```

## Alert yang Diganti

### 1. Keranjang Kosong
**Sebelum:**
```typescript
alert('Keranjang belanja kosong!');
```

**Sesudah:**
```typescript
showErrorNotification('Keranjang belanja kosong!');
```

### 2. Metode Pembayaran Belum Dipilih
**Sebelum:**
```typescript
alert('Pilih metode pembayaran terlebih dahulu!');
```

**Sesudah:**
```typescript
showErrorNotification('Pilih metode pembayaran terlebih dahulu!');
```

### 3. Uang Tunai Belum Dimasukkan
**Sebelum:**
```typescript
alert('Masukkan jumlah uang tunai yang diterima.');
```

**Sesudah:**
```typescript
showErrorNotification('Masukkan jumlah uang tunai yang diterima.');
```

### 4. Uang Kurang
**Sebelum:**
```typescript
alert(`Uang diterima kurang: ${formatCurrency(shortage)}`);
```

**Sesudah:**
```typescript
showErrorNotification(`Uang diterima kurang: ${formatCurrency(shortage)}`);
```

### 5. Harga Tidak Valid
**Sebelum:**
```typescript
alert(`Harap masukkan harga atau total yang valid untuk: ${items}`);
```

**Sesudah:**
```typescript
showErrorNotification(`Harap masukkan harga atau total yang valid untuk: ${items}`);
```

### 6. Harga Kategori Tidak Valid
**Sebelum:**
```typescript
alert('Masukkan harga yang valid');
```

**Sesudah:**
```typescript
showErrorNotification('Masukkan harga yang valid');
```

### 7. Error Database
**Sebelum:**
```typescript
alert('Transaksi berhasil tetapi gagal menyimpan ke database. Silakan hubungi administrator.');
```

**Sesudah:**
```typescript
showErrorNotification('Transaksi berhasil tetapi gagal menyimpan ke database. Silakan hubungi administrator.');
```

### 8. Transaksi Berhasil (Success)
**Sebelum:**
```typescript
alert(summary); // Popup dengan detail transaksi
```

**Sesudah:**
```typescript
showSuccessNotification(summary); // Notifikasi hijau dengan detail transaksi
```

## Efek Visual

### Flash Effect (Kedipan)

Ketika error terjadi, layar akan berkedip merah **3 kali** dengan timing:
- 0ms: Flash ON (background merah)
- 100ms: Flash OFF
- 200ms: Flash ON
- 300ms: Flash OFF
- 400ms: Flash ON
- 500ms: Flash OFF
- 600ms: Flash ON
- 700ms: Flash OFF

Efek ini mirip dengan Windows error flash yang memberikan feedback visual tanpa mengganggu workflow.

### Slide-in Animation

Notifikasi muncul dari atas dengan animasi slide-in yang smooth:
```css
animate-in slide-in-from-top duration-300
```

### Auto-hide

- **Error:** Hilang otomatis setelah 4 detik
- **Success:** Hilang otomatis setelah 3 detik

## Keuntungan

### ✅ User Experience
- **Non-blocking** - User tetap bisa melihat halaman
- **Visual feedback** - Flash effect memberikan perhatian tanpa mengganggu
- **Auto-dismiss** - Tidak perlu klik OK
- **Multi-line support** - Bisa menampilkan pesan panjang dengan `whitespace-pre-line`

### ✅ Developer Experience
- **Consistent API** - Semua error menggunakan fungsi yang sama
- **Easy to use** - Cukup panggil `showErrorNotification(message)`
- **Maintainable** - Satu tempat untuk styling notifikasi

### ✅ Design
- **Modern** - Menggunakan Tailwind CSS
- **Accessible** - Menggunakan shadcn/ui Alert component
- **Responsive** - Posisi center dan max-width
- **Color-coded** - Merah untuk error, hijau untuk success

## Contoh Penggunaan

### Error Notification
```typescript
// Validasi sederhana
if (!paymentMethod) {
  showErrorNotification('Pilih metode pembayaran terlebih dahulu!');
  return;
}

// Error dengan format currency
if (received < total) {
  const shortage = total - received;
  showErrorNotification(`Uang diterima kurang: ${formatCurrency(shortage)}`);
  return;
}
```

### Success Notification
```typescript
// Transaksi berhasil dengan detail
let summary = `Transaksi Berhasil!\n\n`;
summary += `Total: ${formatCurrency(total)}\n`;
summary += `Metode Pembayaran: ${paymentMethodName}\n`;
summary += `\nTerima kasih!`;

showSuccessNotification(summary);
```

## Testing

### Test Case 1: Error Flash Effect
1. Buka halaman Kasir
2. Klik tombol "Bayar" tanpa isi cart
3. **Expected:** 
   - Layar berkedip merah 3x
   - Notifikasi merah muncul: "Keranjang belanja kosong!"
   - Notifikasi hilang setelah 4 detik

### Test Case 2: Success Notification
1. Tambahkan produk ke cart
2. Pilih metode pembayaran
3. Klik "Bayar"
4. **Expected:**
   - Notifikasi hijau muncul dengan detail transaksi
   - Notifikasi hilang setelah 3 detik
   - Cart ter-reset

### Test Case 3: Multiple Errors
1. Klik "Bayar" tanpa cart → Error 1
2. Tunggu 1 detik
3. Klik "Bayar" lagi → Error 2
4. **Expected:**
   - Error 1 diganti dengan Error 2
   - Flash effect tetap berjalan

### Test Case 4: Long Message
1. Tambahkan produk tanpa harga
2. Klik "Bayar"
3. **Expected:**
   - Notifikasi menampilkan pesan panjang dengan line break
   - Text tetap terbaca dengan baik

## Customization

### Mengubah Durasi Flash
```typescript
// Ubah timing di showErrorNotification
setTimeout(() => setIsFlashing(false), 100); // Lebih cepat
setTimeout(() => setIsFlashing(true), 200);
// dst...
```

### Mengubah Warna Flash
```tsx
// Di className div utama
className={`... ${isFlashing ? 'bg-yellow-100' : ''}`}
```

### Mengubah Auto-hide Duration
```typescript
// Error - 4 detik (default)
setTimeout(() => {
  setShowError(false);
  setErrorMessage('');
}, 4000);

// Success - 3 detik (default)
setTimeout(() => {
  setShowSuccess(false);
  setSuccessMessage('');
}, 3000);
```

### Menambahkan Sound Effect (Optional)
```typescript
const showErrorNotification = (message: string) => {
  // Play error sound
  const audio = new Audio('/sounds/error.mp3');
  audio.play();
  
  setErrorMessage(message);
  setShowError(true);
  // ... rest of code
};
```

## Browser Compatibility

✅ Chrome/Edge - Full support
✅ Firefox - Full support
✅ Safari - Full support
✅ Opera - Full support

Menggunakan standard CSS transitions dan setTimeout yang didukung semua browser modern.

## Performance

- **Lightweight** - Hanya menggunakan state dan setTimeout
- **No external libraries** - Pure React hooks
- **Optimized** - Menggunakan CSS transitions untuk smooth animation
- **Memory efficient** - Auto cleanup dengan setTimeout

## Future Enhancements

1. **Queue System** - Menampilkan multiple notifications secara berurutan
2. **Custom Icons** - Icon berbeda untuk warning, info, success, error
3. **Sound Effects** - Audio feedback untuk error dan success
4. **Persistent Notifications** - Option untuk notifikasi yang tidak auto-hide
5. **Action Buttons** - Tombol "Retry" atau "Undo" di notifikasi
6. **Position Options** - Top, bottom, left, right positioning
7. **Toast Stack** - Multiple toasts yang stack di corner

## Changelog

### Version 1.0.0 (2025-01-03)
- ✅ Mengganti semua `alert()` dengan sistem notifikasi
- ✅ Implementasi Windows-style flash effect
- ✅ Error notification (merah) dengan auto-hide 4s
- ✅ Success notification (hijau) dengan auto-hide 3s
- ✅ Slide-in animation dari atas
- ✅ Support multi-line messages
- ✅ Non-blocking UI

---

**Kesimpulan:** Sistem notifikasi baru memberikan UX yang lebih baik dengan visual feedback yang jelas tanpa mengganggu workflow kasir.
