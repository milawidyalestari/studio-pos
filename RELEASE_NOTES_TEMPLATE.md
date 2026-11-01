# Studio POS - Release Notes Template

## Version [VERSION_NUMBER] - [DATE]

### 🎉 Fitur Baru
- [ ] Fitur 1: Deskripsi fitur baru
- [ ] Fitur 2: Deskripsi fitur baru
- [ ] Fitur 3: Deskripsi fitur baru

### 🐛 Bug Fixes
- [ ] Fix: Deskripsi bug yang diperbaiki
- [ ] Fix: Deskripsi bug yang diperbaiki
- [ ] Fix: Deskripsi bug yang diperbaiki

### ⚡ Improvements
- [ ] Improvement: Peningkatan performa
- [ ] Improvement: Peningkatan UI/UX
- [ ] Improvement: Peningkatan keamanan

### 🔧 Technical Changes
- [ ] Update dependencies
- [ ] Code refactoring
- [ ] Database schema changes

### ⚠️ Breaking Changes
- [ ] Breaking change 1 (jika ada)
- [ ] Breaking change 2 (jika ada)

### 📝 Notes
- Catatan penting untuk user
- Instruksi khusus jika diperlukan

---

## Contoh Release Notes

### Version 1.0.1 - 14 Februari 2026

### 🎉 Fitur Baru
- ✅ Auto-update system: Aplikasi sekarang bisa update otomatis
- ✅ Print preview: Preview sebelum print untuk nota kasir
- ✅ Expense tracking: Tracking pengeluaran terintegrasi dengan dashboard

### 🐛 Bug Fixes
- ✅ Fix: Nota kasir tidak menampilkan payment method yang benar
- ✅ Fix: Decimal quantity di dashboard menampilkan nilai yang salah
- ✅ Fix: Logo tidak muncul di print overlay

### ⚡ Improvements
- ✅ Peningkatan performa dashboard loading
- ✅ UI/UX lebih responsif dan smooth
- ✅ Database query optimization

### 🔧 Technical Changes
- ✅ Update electron-updater ke versi terbaru
- ✅ Refactor print overlay component
- ✅ Optimize database connection pooling

### 📝 Notes
- Update ini memerlukan restart aplikasi
- Data Anda akan tetap aman selama proses update
- Jika ada masalah, silakan hubungi support

---

## Template untuk update-info.json

```json
{
  "version": "1.0.1",
  "releaseDate": "2026-02-14T12:00:00Z",
  "releaseNotes": "
    <h2>Studio POS v1.0.1</h2>
    <h3>🎉 Fitur Baru:</h3>
    <ul>
      <li>Auto-update system</li>
      <li>Print preview untuk nota kasir</li>
      <li>Expense tracking terintegrasi</li>
    </ul>
    <h3>🐛 Bug Fixes:</h3>
    <ul>
      <li>Fix nota kasir payment method</li>
      <li>Fix decimal quantity di dashboard</li>
      <li>Fix logo print overlay</li>
    </ul>
    <h3>⚡ Improvements:</h3>
    <ul>
      <li>Peningkatan performa dashboard</li>
      <li>UI/UX lebih responsif</li>
      <li>Database optimization</li>
    </ul>
    <p><strong>Catatan:</strong> Data Anda akan tetap aman selama proses update.</p>
  "
}
```

---

## Cara Menggunakan Template

### 1. Copy template di atas
### 2. Isi detail untuk versi baru
### 3. Update file `scripts/create-update-info.js`

Edit bagian `releaseNotes`:
```javascript
releaseNotes: `
  <h2>Studio POS v${version}</h2>
  <h3>🎉 Fitur Baru:</h3>
  <ul>
    <li>Fitur baru 1</li>
    <li>Fitur baru 2</li>
  </ul>
  // ... dst
`
```

### 4. Build update installer
```bash
npm run build:update
```

---

## Best Practices

### Version Numbering
- **Patch** (1.0.0 → 1.0.1): Bug fixes, minor improvements
- **Minor** (1.0.0 → 1.1.0): New features, backward compatible
- **Major** (1.0.0 → 2.0.0): Breaking changes, major overhaul

### Release Notes Writing
1. **Be Clear**: Jelaskan perubahan dengan bahasa yang mudah dipahami
2. **Be Specific**: Sebutkan fitur/bug yang spesifik
3. **Be Helpful**: Berikan instruksi jika diperlukan
4. **Be Honest**: Sebutkan breaking changes dengan jelas

### Communication
1. Inform users sebelum release
2. Provide detailed release notes
3. Offer support channel
4. Collect feedback

---

**Template Version**: 1.0  
**Last Updated**: 2026-02-14
