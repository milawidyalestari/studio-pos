
import { Product } from '@/hooks/useProducts';

export interface MaterialForPricing {
  lebar_maksimum: number; // dalam cm
}

export type RoundingMode = 'nearest' | 'up' | 'down';

// Pengaturan pembulatan harga untuk produk yang harganya TIDAK dikunci.
// Disimpan di server (tabel app_settings) dan diatur di Pengaturan > Transaksi.
export interface PricingRoundingSettings {
  enabled: boolean;
  multiple: number;     // kelipatan pembulatan, mis. 1000
  mode: RoundingMode;   // terdekat / selalu ke atas / selalu ke bawah
  minUnitPrice: number; // harga minimum per unit, 0 = tanpa minimum
}

// Default = perilaku lama: bulatkan ke ribuan terdekat, minimum 10.000 per unit
export const DEFAULT_PRICING_ROUNDING: PricingRoundingSettings = {
  enabled: true,
  multiple: 1000,
  mode: 'nearest',
  minUnitPrice: 10000,
};

export function roundPrice(value: number, settings: PricingRoundingSettings): number {
  const multiple = Number(settings.multiple) || 0;
  if (!settings.enabled || multiple <= 0) return Math.round(value);

  // Toleransi kecil agar galat floating point (mis. 10000.0000001) tidak ikut dibulatkan ke atas
  const steps = value / multiple;
  const epsilon = 1e-9;
  let rounded: number;
  if (settings.mode === 'up') rounded = Math.ceil(steps - epsilon);
  else if (settings.mode === 'down') rounded = Math.floor(steps + epsilon);
  else rounded = Math.round(steps); // sisa < setengah kelipatan ke bawah, >= setengah ke atas

  return Math.round(rounded * multiple);
}

export const calculateProductPrice = (
  product: Product,
  quantity: number,
  panjang?: number,
  lebar?: number,
  material?: MaterialForPricing,
  rounding: PricingRoundingSettings = DEFAULT_PRICING_ROUNDING
): number => {
  if (!product || quantity <= 0) return 0;

  // Jika harga dikunci (absolut)
  if (product.kunci_harga) {
    // Harga dikunci = qty × harga jual apa adanya:
    // TIDAK pakai pembulatan dan TIDAK pakai harga minimum per unit
    // Contoh: 200 × 11 = 2.200 (bukan 2.000, dan bukan 10.000 × 11)
    return Math.round((product.harga_jual || 0) * quantity);
  }

  // Harga relatif (butuh material dan dimensi)
  if (material && panjang && lebar) {
    const lebarBahan = material.lebar_maksimum;
    let effectivePanjang = panjang;
    let effectiveLebar = lebar;

    if (panjang <= lebarBahan && lebar <= lebarBahan) {
      // Jika kedua sisi <= lebar bahan:
      // Sisi terbesar disejajarkan dengan lebar roll (dibulatkan ke lebarBahan)
      // Sisi terkecil berjalan di sepanjang panjang roll (tetap ukuran aslinya)
      effectivePanjang = lebarBahan;
      effectiveLebar = Math.min(panjang, lebar);
    } else {
      // Jika salah satu atau kedua sisi > lebar bahan:
      // Sisi terbesar berjalan di sepanjang panjang roll (tetap ukuran aslinya)
      // Sisi satunya disejajarkan dengan lebar roll (dibulatkan ke lebarBahan)
      const sisiTerbesar = Math.max(panjang, lebar);
      effectivePanjang = sisiTerbesar;
      effectiveLebar = lebarBahan;
    }
    
    // Rumus: panjang_efektif * lebar_efektif * (harga_jual / 10000)
    let hargaPerUnit = effectivePanjang * effectiveLebar * ((product.harga_jual || 0) / 10000);
    
    // Terapkan batas harga minimum per unit (default 10.000)
    if (hargaPerUnit < rounding.minUnitPrice) {
      hargaPerUnit = rounding.minUnitPrice;
    }
    
    const total = hargaPerUnit * quantity;
    return roundPrice(total, rounding);
  }

  // Fallback: harga absolut jika data tidak lengkap
  let hargaPerUnit = product.harga_jual || 0;
  if (hargaPerUnit < rounding.minUnitPrice) {
    hargaPerUnit = rounding.minUnitPrice;
  }
  
  return roundPrice(hargaPerUnit * quantity, rounding);
};

export const formatCurrency = (amount: number): string => {
  return `IDR ${amount.toLocaleString('id-ID')}`;
};
