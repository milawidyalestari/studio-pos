# Fitur Realtime Auto-Refresh Halaman Orderan

## Status: ✅ AKTIF

Halaman Orderan sekarang sudah memiliki fitur **auto-refresh realtime** tanpa perlu refresh manual.

## Mekanisme Refresh

Sistem menggunakan **2 mekanisme** untuk memastikan data selalu update:

### 1. 🔴 Realtime WebSocket (Primary)
- **Teknologi**: Supabase Realtime WebSocket
- **Lokasi**: `src/pages/Orderan.tsx` baris 112-154
- **Cara Kerja**: Subscribe ke perubahan tabel `orders` di database
- **Event yang dimonitor**: INSERT, UPDATE, DELETE
- **Kecepatan**: Instant (< 1 detik)
- **Keuntungan**: Update langsung saat ada perubahan dari user lain

```typescript
React.useEffect(() => {
  const supabase = getSupabaseClient();
  channel = supabase
    .channel('orders-changes')
    .on('postgres_changes', 
      { event: '*', schema: 'public', table: 'orders' },
      (payload) => {
        refetch(); // Auto refresh saat ada perubahan
      }
    )
    .subscribe();
}, [refetch]);
```

### 2. 🔵 Polling Interval (Backup)
- **Teknologi**: React Query polling
- **Lokasi**: `src/hooks/useOrders.ts` baris 115-117
- **Interval**: Setiap 3 detik
- **Cara Kerja**: Fetch data dari database secara berkala
- **Keuntungan**: Backup jika WebSocket gagal/tidak tersedia

```typescript
refetchInterval: enableAutoRefresh ? 3000 : false,
refetchOnWindowFocus: enableAutoRefresh,
```

## Fitur Tambahan

### 3. 🔄 Manual Refresh Button
- **Lokasi**: Tombol refresh di header halaman
- **Icon**: RefreshCw dengan animasi spin
- **Fungsi**: Refresh manual jika diperlukan
- **Visual Feedback**: Fade animation saat refresh

### 4. 🔍 Auto-Refresh on Window Focus
- Data otomatis di-refresh saat user kembali ke tab/window aplikasi
- Memastikan data selalu fresh setelah user beralih aplikasi

## Cara Menggunakan

### Untuk User:
1. **Tidak perlu melakukan apa-apa** - halaman akan otomatis update
2. Jika ingin refresh manual, klik tombol refresh (icon ↻) di header
3. Perubahan dari user lain akan langsung terlihat

### Untuk Developer:
```typescript
// Di Orderan.tsx
const { orders, refetch } = useOrders({ 
  enableAutoRefresh: true // Aktifkan auto-refresh
});
```

## Performa

- **Network Usage**: Minimal (hanya kirim perubahan, bukan seluruh data)
- **CPU Usage**: Ringan (React Query caching)
- **Battery Impact**: Minimal (WebSocket lebih efisien dari polling)

## Troubleshooting

### Jika realtime tidak bekerja:
1. **Cek koneksi database**: Pastikan Supabase/PostgreSQL terhubung
2. **Cek WebSocket**: Lihat console browser untuk error WebSocket
3. **Fallback otomatis**: Sistem akan gunakan polling 3 detik sebagai backup

### Jika terlalu sering refresh:
- Polling interval bisa diubah di `useOrders.ts` baris 115
- Default: 3000ms (3 detik)
- Rekomendasi: 3000-10000ms

## Update History

- **2025-01-04**: Mengaktifkan auto-refresh yang sebelumnya di-disable
- **Existing**: Realtime WebSocket sudah ada sejak awal
- **Existing**: Polling mechanism sudah tersedia di hook

## Catatan Penting

⚠️ **Jangan disable auto-refresh** kecuali ada alasan khusus:
```typescript
// ❌ JANGAN seperti ini (kecuali ada alasan)
enableAutoRefresh: false

// ✅ GUNAKAN ini untuk realtime
enableAutoRefresh: true
```

## Fitur Terkait

- **Fade Animation**: Visual feedback saat data di-refresh
- **Loading State**: Indicator saat fetching data
- **Search Filter**: Tetap berfungsi dengan realtime data
- **Kanban & Table View**: Keduanya mendukung realtime update
