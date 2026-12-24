
export const APP_CONFIG = {
  APP_NAME: 'Cetakasir',
  TAGLINE: 'POS Percetakan Spanduk & Digital',
  VERSION: '3.0.1',
  COMPANY_NAME: 'Cana',
} as const;

export const ROUTES = {
  DASHBOARD: '/dashboard',
  ORDERAN: '/orderan',
  ADVERTISING: '/advertising',
  TRANSACTION: '/transaction',
  CASHIER: '/cashier',
  INVENTORY: '/inventory',
  SUPPLIERS: '/suppliers',
  REPORT: '/report',
  MASTER_DATA: '/master-data',
  SETTINGS: '/settings',
} as const;

export const ORDER_STATUS = {
  DESIGN: 'Design',
  CEK_FILE: 'Cek File',
  KONFIRMASI: 'Konfirmasi',
  EXPORT: 'Menunggu Pembayaran',
  DONE: 'Done',
  PROSES_CETAK: 'Proses Cetak',
} as const;

export const CUSTOMER_LEVELS = {
  REGULER: 'Reguler',
  VIP: 'VIP',
  VENDOR: 'Vendor',
  ORGANISASI: 'Organisasi',
} as const;

export const EMPLOYEE_STATUS = {
  AKTIF: 'Aktif',
  TIDAK_AKTIF: 'Tidak Aktif',
} as const;

export const PAGINATION = {
  DEFAULT_PAGE_SIZE: 10,
  PAGE_SIZE_OPTIONS: [10, 25, 50, 100],
} as const;

export const COLORS = {
  PRIMARY: '#0050C8',
  PRIMARY_HOVER: '#003a9b',
  SUCCESS: '#10B981',
  WARNING: '#F59E0B',
  ERROR: '#EF4444',
  INFO: '#3B82F6',
} as const;
