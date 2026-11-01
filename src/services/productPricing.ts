
import { Product } from '@/hooks/useProducts';

export interface MaterialForPricing {
  lebar_maksimum: number; // dalam cm
}

// Fungsi pembulatan custom ratusan
function customRounding(value: number): number {
  const ribuan = Math.floor(value / 1000) * 1000;
  const sisa = value - ribuan;
  if (sisa >= 1 && sisa <= 499) return ribuan;
  if (sisa >= 500 && sisa <= 999) return ribuan + 1000;
  return value; // Sudah bulat ribuan
}

export const calculateProductPrice = (
  product: Product,
  quantity: number,
  panjang?: number,
  lebar?: number,
  material?: MaterialForPricing
): number => {
  if (!product || quantity <= 0) return 0;

  // Jika harga dikunci (absolut)
  if (product.kunci_harga) {
    // Harga dikunci = TIDAK pakai pembulatan ke ribuan
    // Contoh: 200 × 11 = 2.200 (tetap 2.200, bukan 2.000)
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
    
    // Terapkan batas minimum 10.000 per unit jika di bawah 10.000
    if (hargaPerUnit < 10000) {
      hargaPerUnit = 10000;
    }
    
    const total = hargaPerUnit * quantity;
    return customRounding(total);
  }

  // Fallback: harga absolut jika data tidak lengkap
  let hargaPerUnit = product.harga_jual || 0;
  if (hargaPerUnit < 10000) {
    hargaPerUnit = 10000;
  }
  
  return customRounding(hargaPerUnit * quantity);
};

export const formatCurrency = (amount: number): string => {
  return `IDR ${amount.toLocaleString('id-ID')}`;
};
