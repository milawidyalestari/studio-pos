/**
 * Format currency untuk Indonesia (IDR)
 * Menggunakan titik (.) sebagai pemisah ribuan, TANPA desimal
 * Contoh: 17000 -> "Rp 17.000"
 */
export const formatCurrency = (amount: number | string): string => {
  const numAmount = typeof amount === 'string' ? parseFloat(amount.replace(/[^\d.-]/g, '')) : amount;
  
  if (isNaN(numAmount)) return 'Rp 0';
  
  // Format dengan pemisah ribuan (titik) tanpa desimal
  // Menggunakan Math.round untuk memastikan tidak ada desimal
  return `Rp ${Math.round(numAmount).toLocaleString('id-ID', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 0 
  })}`;
};

export const formatDate = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) return 'Invalid Date';
  
  return dateObj.toLocaleDateString('id-ID', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

export const formatDateTime = (date: string | Date): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(dateObj.getTime())) return 'Invalid Date';
  
  return dateObj.toLocaleString('id-ID', {
    timeZone: 'Asia/Kuala_Lumpur',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatPhoneNumber = (phone: string): string => {
  // Remove all non-digit characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Format Indonesian phone numbers
  if (cleaned.startsWith('62')) {
    return `+${cleaned}`;
  } else if (cleaned.startsWith('0')) {
    return `+62${cleaned.slice(1)}`;
  }
  
  return phone;
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength)}...`;
};

export const generateOrderNumber = (): string => {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000);
  return `#${timestamp.toString().slice(-6)}${random.toString().padStart(3, '0')}`;
};

// Simple currency input formatting functions
export const formatCurrencyInput = (value: string | number): string => {
  // Convert to string and remove non-digit characters
  const stringValue = value.toString().replace(/[^\d]/g, '');
  
  // Handle empty input
  if (!stringValue) return '';
  
  // Convert to number
  const numValue = parseInt(stringValue);
  
  // Handle invalid numbers
  if (isNaN(numValue)) return '';
  
  // Format with thousands separator (period for Indonesian) WITHOUT decimals
  return numValue.toLocaleString('id-ID', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 0 
  });
};

export const parseCurrencyInput = (formattedValue: string): number => {
  // Remove all non-digit characters
  const cleaned = formattedValue.replace(/[^\d]/g, '');
  
  // Handle empty input
  if (!cleaned) return 0;
  
  // Convert to integer
  const result = parseInt(cleaned);
  return isNaN(result) ? 0 : result;
};

/**
 * Format currency untuk display (sama dengan formatCurrency)
 * Menggunakan titik (.) sebagai pemisah ribuan, TANPA desimal
 * Contoh: 17000 -> "Rp 17.000"
 */
export const formatCurrencyDisplay = (amount: number): string => {
  // Format dengan pemisah ribuan (titik) tanpa desimal
  return `Rp ${Math.round(amount).toLocaleString('id-ID', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 0 
  })}`;
};

/**
 * Format angka dengan pemisah ribuan TANPA prefix "Rp"
 * Digunakan untuk harga beli, harga jual, atau angka biasa
 * Contoh: 17000 -> "17.000"
 */
export const formatNumber = (amount: number | string): string => {
  // Konversi ke number jika string
  const numAmount = typeof amount === 'string' ? parseFloat(amount.replace(/[^\d.-]/g, '')) : amount;
  
  // Handle invalid numbers
  if (isNaN(numAmount)) return '0';
  
  // Format dengan pemisah ribuan (titik) tanpa desimal, tanpa prefix Rp
  return Math.round(numAmount).toLocaleString('id-ID', { 
    minimumFractionDigits: 0, 
    maximumFractionDigits: 0 
  });
};