import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format number to Indonesian Rupiah currency
 * Format: Rp 17.000 (dengan spasi dan pemisah ribuan titik)
 */
export function formatCurrency(amount: number | string): string {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  
  if (isNaN(num)) return 'Rp 0';
  
  // Format dengan pemisah ribuan (titik) tanpa desimal
  return `Rp ${num.toLocaleString('id-ID')}`;
}