// Utilitas bersama halaman & form divisi Advertising

type NumLike = number | string | null | undefined;

export interface AdvOrderItem {
  id?: string;
  item_name: string;
  description?: string | null;
  panjang?: NumLike;
  lebar?: NumLike;
  satuan?: string | null;
  quantity: NumLike;
  unit_price?: NumLike;
  sub_total: NumLike;
}

// Order divisi Advertising seperti yang dikembalikan useOrders (baris orders + order_items + relasi)
export interface AdvOrder {
  id: string;
  order_number: string;
  divisi?: string | null;
  adv_stage?: string | null;
  customer_id?: string | null;
  customer_name?: string | null;
  tanggal?: string | Date | null;
  estimasi?: string | Date | null;
  estimasi_waktu?: string | null;
  lokasi_pemasangan?: string | null;
  desainer_id?: string | null;
  desainer?: { id: string; nama: string } | null;
  notes?: string | null;
  jasa_desain?: NumLike;
  biaya_lain?: NumLike;
  discount?: NumLike;
  ppn?: NumLike;
  tax_checked?: boolean | null;
  total_amount?: NumLike;
  down_payment?: NumLike;
  pelunasan?: NumLike;
  payment_type?: string | null;
  dp_payment_type?: string | null;
  order_items?: AdvOrderItem[] | null;
}

export const ADV_STAGES = [
  { key: 'survei', label: 'Survei' },
  { key: 'desain', label: 'Desain' },
  { key: 'produksi', label: 'Produksi' },
  { key: 'pemasangan', label: 'Pemasangan' },
  { key: 'selesai', label: 'Selesai' },
] as const;

export type AdvStage = typeof ADV_STAGES[number]['key'];

// Tahap tersembunyi: order di kolom Selesai yang sudah ditutup lewat tombol "Selesai"
// (setara status Selesai-Diambil di Orderan) — tidak tampil lagi di kanban
export const ADV_CLOSED_STAGE = 'ditutup';

export const ADV_SATUAN_OPTIONS = ['unit', 'm²', 'm', 'titik', 'paket', 'set', 'lembar', 'pcs'];

const pad2 = (n: number) => String(n).padStart(2, '0');
const localDateString = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const todayDateInput = () => localDateString(new Date());

/**
 * Nilai untuk <input type="date"> (YYYY-MM-DD) dari kolom tanggal database.
 * Driver PostgreSQL mengembalikan kolom DATE sebagai objek Date (tengah malam waktu lokal), bukan teks,
 * jadi String(value).slice(0, 10) menghasilkan "Sun Nov 01" yang tidak valid. Pakai tanggal lokal
 * (bukan toISOString/UTC) agar tidak mundur sehari di zona waktu +07:00.
 */
export const toDateInputValue = (value: unknown): string => {
  if (!value) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : localDateString(value);
  const text = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? '' : localDateString(parsed);
};

// PIC order advertising = desainer (sama seperti pilihan desainer di Orderan)
export const isDesigner = (employee: { posisi?: string | null }) => {
  const posisi = (employee.posisi || '').toLowerCase();
  return posisi.includes('desain') || posisi.includes('design');
};

export const formatRupiah = (value: number) =>
  `Rp ${Math.round(value || 0).toLocaleString('id-ID')}`;

/**
 * Total order dengan rumus yang sama seperti order biasa (dan yang dihitung ulang oleh nota):
 * subtotal item + jasa desain + biaya lain − diskon (%) + PPN (%), dibulatkan ke rupiah.
 */
export const calculateAdvTotals = ({
  itemSubTotals, jasaDesain, biayaLain, discountPercent, taxChecked, ppnPercent,
}: {
  itemSubTotals: number[];
  jasaDesain: number;
  biayaLain: number;
  discountPercent: number;
  taxChecked: boolean;
  ppnPercent: number;
}) => {
  const itemsTotal = itemSubTotals.reduce((sum, value) => sum + (Number(value) || 0), 0);
  const extras = (Number(jasaDesain) || 0) + (Number(biayaLain) || 0);
  const base = itemsTotal + extras;
  const discountAmount = discountPercent > 0 ? base * (discountPercent / 100) : 0;
  const afterDiscount = base - discountAmount;
  const taxAmount = taxChecked && ppnPercent > 0 ? afterDiscount * (ppnPercent / 100) : 0;
  return {
    itemsTotal,
    extras,
    discountAmount,
    taxAmount,
    total: Math.round(afterDiscount + taxAmount),
  };
};

export const getPaidAmount = (order: AdvOrder) =>
  (Number(order?.down_payment) || 0) + (Number(order?.pelunasan) || 0);

export const getPaymentStatus = (order: AdvOrder): { label: string; className: string } => {
  const total = Number(order?.total_amount) || 0;
  const paid = getPaidAmount(order);
  if (total > 0 && paid >= total) return { label: 'Lunas', className: 'bg-green-100 text-green-800' };
  if (paid > 0) return { label: 'DP', className: 'bg-amber-100 text-amber-800' };
  return { label: 'Belum bayar', className: 'bg-gray-100 text-gray-700' };
};

// Spesifikasi + satuan ditampilkan sebagai keterangan item di nota/SPK
const itemDescription = (item: AdvOrderItem) =>
  [item.description, item.satuan ? `Satuan: ${item.satuan}` : ''].filter(Boolean).join(' · ');

const toPrintItems = (order: AdvOrder) =>
  (order.order_items || []).map((item, index) => ({
    id: item.id || String(index + 1),
    item: item.item_name,
    quantity: Number(item.quantity) || 0,
    subTotal: Number(item.sub_total) || 0,
    description: itemDescription(item),
    finishing: '',
    ukuran: {
      panjang: item.panjang != null ? String(Number(item.panjang)) : '',
      lebar: item.lebar != null ? String(Number(item.lebar)) : '',
    },
  }));

/** Data untuk PrintOverlay jenis 'nota' (format sama dengan nota order biasa) */
export const buildAdvNotaPrint = (order: AdvOrder) => ({
  orderData: {
    orderNumber: order.order_number,
    customerName: order.customer_name,
    totalAmount: Number(order.total_amount) || 0,
    desain: Number(order.jasa_desain) || 0,
    biayaLainnya: Number(order.biaya_lain) || 0,
    downPayment: Number(order.down_payment) || 0,
    pelunasan: Number(order.pelunasan) || 0,
    ppn: Number(order.ppn) || 0,
    discount: Number(order.discount) || 0,
    taxChecked: !!order.tax_checked,
    paymentType: order.payment_type || '-',
    estimasi: toDateInputValue(order.estimasi),
    estimasiWaktu: order.estimasi_waktu || '',
    komputer: '-',
    desainer: order.desainer?.nama || '-',
  },
  orderList: toPrintItems(order),
});

/** Data untuk PrintOverlay jenis 'spk' — tanpa harga & tanpa rincian biaya */
export const buildAdvSpkPrint = (order: AdvOrder) => {
  const orderList = toPrintItems(order);
  // SPK belum punya kolom lokasi; tampilkan lokasi pemasangan di keterangan item pertama
  if (order.lokasi_pemasangan && orderList.length > 0) {
    orderList[0] = {
      ...orderList[0],
      description: [`Lokasi: ${order.lokasi_pemasangan}`, orderList[0].description].filter(Boolean).join(' · '),
    };
  }
  return {
    orderData: {
      orderNumber: order.order_number,
      customerName: order.customer_name,
      totalAmount: 0,
      outdoor: false,
      laserPrinting: false,
      mugNota: false,
      estimasi: toDateInputValue(order.estimasi),
      estimasiWaktu: order.estimasi_waktu || '',
      komputer: '-',
      desainer: order.desainer?.nama || 'Belum ditugaskan',
    },
    orderList,
  };
};
