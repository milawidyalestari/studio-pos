# Perbaikan Template Struk - Line Break Support

## Tanggal: 2025-12-01

## Masalah yang Diperbaiki

Sebelumnya, sistem template struk pada halaman Settings ➝ Struk memiliki masalah:

1. **Footer Text**: Teks footer di UI preview tidak mengikuti line break (`\n`) atau baris baru yang diinput user
2. **Business Info Address**: Alamat bisnis yang multiline tidak ditampilkan dengan benar
3. **HTML Print Output**: Footer yang dicetak di HTML struk tidak memunculkan baris baru sesuai input
4. **Inkonsistensi**: UI preview dan HTML hasil cetak tidak identik dalam hal line break dan spacing

## Solusi yang Diterapkan

### 1. UI Preview Components

**File yang diubah:**
- `src/components/settings/StrukSettings.tsx`
- `src/components/print/PrintPreviews.tsx`

**Perubahan:**
- Menambahkan `style={{ whiteSpace: 'pre-wrap' }}` pada elemen yang menampilkan:
  - Footer text (`settings.struk.footerText`)
  - Business info address (`settings.struk.businessInfo.address`)

**Contoh perubahan:**
```tsx
// Sebelum
<div className="text-center text-xs text-gray-600 mt-2">
  {settings.struk.footerText}
</div>

// Sesudah
<div className="text-center text-xs text-gray-600 mt-2" style={{ whiteSpace: 'pre-wrap' }}>
  {settings.struk.footerText}
</div>
```

### 2. HTML Print Output

**File yang diubah:**
- `src/components/PrintOverlay.tsx`

**Perubahan:**
- Mengganti metode rendering footer dari split `\n` dan map ke `<p>` tags menjadi menggunakan `white-space: pre-wrap` CSS property
- Diterapkan pada:
  - Nota print HTML
  - Cashier nota print HTML
  - PrintOverlay preview

**Contoh perubahan:**
```tsx
// Sebelum
<div class="footer-text" style="text-align: center; margin-top: 10px; font-size: 14px; color: #666;">
  ${strukSettings.struk.footerText.split('\\n').map(line => `<p>${line}</p>`).join('')}
</div>

// Sesudah
<div class="footer-text" style="text-align: center; margin-top: 10px; font-size: 14px; color: #666; white-space: pre-wrap;">
  ${strukSettings.struk.footerText}
</div>
```

## Komponen yang Diperbaiki

### 1. StrukSettings.tsx
- ✅ Footer text preview (line 214)
- ✅ Business info address preview (line 119)

### 2. PrintPreviews.tsx
- ✅ NotaPreview - Business info address (line 309)
- ✅ NotaPreview - Footer text (line 469)
- ✅ CashierNotaPreview - Business info address (line 537)
- ✅ CashierNotaPreview - Footer text (line 664)

### 3. PrintOverlay.tsx
- ✅ Nota HTML print - Footer text (line 927)
- ✅ Cashier nota HTML print - Footer text (line 1161)
- ✅ PrintOverlay preview - Footer text (line 1987)

## Cara Menggunakan

### Input Multiline di Settings

User sekarang dapat memasukkan teks multiline di field footer dengan cara:
1. Buka Settings ➝ Struk
2. Aktifkan "Tampilkan Footer"
3. Di textarea footer, ketik teks dengan baris baru (tekan Enter untuk baris baru)
4. Contoh:
   ```
   Terima kasih atas kepercayaan Anda
   Barang yang sudah dibeli tidak dapat dikembalikan
   Hubungi kami: 0812-3456-7890
   ```
5. Klik "Simpan"

### Hasil

- **UI Preview**: Akan menampilkan footer dengan line break yang sesuai
- **HTML Print**: Struk yang dicetak akan memiliki line break yang sama persis dengan yang diinput
- **Konsistensi**: UI preview dan hasil cetak akan identik

## Mekanisme Teknis

### CSS Property: white-space: pre-wrap

Property `white-space: pre-wrap` digunakan karena:

1. **Mempertahankan line break**: Baris baru (`\n`) dari input user tetap dipertahankan
2. **Word wrapping**: Teks yang panjang akan otomatis wrap ke baris berikutnya
3. **Mempertahankan spasi**: Multiple spaces juga dipertahankan jika diinput user
4. **Kompatibilitas**: Didukung oleh semua browser modern dan printer HTML

### Alternatif yang Tidak Digunakan

1. **`<pre>` tag**: Tidak digunakan karena tidak mendukung word wrapping dan styling terbatas
2. **`<br>` tag conversion**: Tidak digunakan karena lebih kompleks dan rentan error
3. **Split dan map ke `<p>`**: Tidak digunakan karena menambahkan margin/padding yang tidak diinginkan

## Testing

Untuk memverifikasi perbaikan:

1. Buka Settings ➝ Struk
2. Input footer multiline:
   ```
   Terima kasih
   Barang yang sudah dibeli tidak dapat dikembalikan
   ```
3. Simpan dan lihat preview - harus menampilkan 2 baris
4. Cetak struk dari Request Order atau Cashier
5. Verifikasi bahwa hasil cetak memiliki line break yang sama

## Catatan Penting

- Perubahan ini **backward compatible** - footer yang sudah ada tanpa line break akan tetap ditampilkan dengan benar
- Input field menggunakan `<Textarea>` yang sudah mendukung multiline input
- Line break disimpan sebagai `\n` di localStorage
- CSS `white-space: pre-wrap` memastikan `\n` dirender sebagai line break visual

## File yang Diubah

1. `src/components/settings/StrukSettings.tsx` - 2 perubahan
2. `src/components/print/PrintPreviews.tsx` - 4 perubahan
3. `src/components/PrintOverlay.tsx` - 3 perubahan

Total: **9 perubahan** di **3 file**
