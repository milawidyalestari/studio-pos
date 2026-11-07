import React, { useState } from 'react';
import { X, AlertCircle, FileText, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Shift } from '@/hooks/useShift';
import { getStrukSettings } from '@/utils/strukSettings';
import { getNotaSettings } from '@/utils/notaSettings';
import { Order } from '@/hooks/useOrders';
import { cashierTransactionElectronService } from '@/services/cashierTransactionElectronService';
import { databaseService } from '@/services/databaseService';

interface CloseShiftModalProps {
    isOpen: boolean;
    shift: Shift;
    onClose: () => void;
    onSubmit: (actualCash: number, expectedCash: number, notes: string) => Promise<{ success: boolean; error?: string }>;
}

const fmt = (n: number) =>
    new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(Math.round(Number(n) || 0));

const fmtQty = (q: number) => {
    const num = Number(q) || 0;
    return Number.isInteger(num) ? num.toString() : parseFloat(num.toFixed(2)).toString();
};

const fmtDate = (d: string | Date) =>
    new Date(d).toLocaleString('id-ID', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });

export const CloseShiftModal: React.FC<CloseShiftModalProps> = ({ isOpen, shift, onClose, onSubmit }) => {
    const [actualCash, setActualCash] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [isPrinting, setIsPrinting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const expectedCash = shift.expected_ending_cash;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const cash = parseFloat(actualCash.replace(/\./g, ''));

        if (isNaN(cash) || cash < 0) {
            setError('Masukkan jumlah fisik uang yang valid');
            return;
        }

        setLoading(true);
        setError(null);

        const res = await onSubmit(cash, expectedCash, notes);
        if (!res.success) {
            setError(res.error || 'Gagal menutup kasir');
            setLoading(false);
        }
    };

    const handleCashChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        if (rawValue === '') {
            setActualCash('');
            return;
        }
        const formattedValue = new Intl.NumberFormat('id-ID').format(parseInt(rawValue, 10));
        setActualCash(formattedValue);
        setError(null);
    };

    // Print shift report
    const handlePrintReport = async () => {
        setIsPrinting(true);
        try {
            // Fetch all transactions for this shift
            const allTx = await cashierTransactionElectronService.getCashierTransactions(1000, 0);
            const shiftTx = allTx.data.filter(tx => tx.shift_id === shift.id);

            // Fetch all orders to get SPK items paid in this shift
            let shiftOrders: Order[] = [];
            try {
                const ordersRes = await window.electronAPI.orders.getAll();
                const shiftStart = new Date(shift.start_time);
                const shiftEnd = shift.end_time ? new Date(shift.end_time) : new Date();
                
                shiftOrders = ordersRes.filter((o: Order) => {
                    const matchesShiftId = o.dp_shift_id === shift.id || o.pelunasan_shift_id === shift.id;
                    
                    const dpDate = o.dp_payment_date ? new Date(o.dp_payment_date) : null;
                    const pelunasanDate = o.pelunasan_payment_date ? new Date(o.pelunasan_payment_date) : null;
                    const dpInRange = dpDate && dpDate >= shiftStart && dpDate <= shiftEnd && (Number(o.down_payment) || 0) > 0;
                    const pelunasanInRange = pelunasanDate && pelunasanDate >= shiftStart && pelunasanDate <= shiftEnd && (Number(o.pelunasan) || 0) > 0;
                    
                    return matchesShiftId || dpInRange || pelunasanInRange;
                });
            } catch (err) {
                console.error("Error fetching orders for shift report:", err);
            }

            // Fetch products and categories to map names back to specific categories
            let allProducts: { id: string; kode: string; nama: string; category_id?: string }[] = [];
            let allCategories: { id: string; code?: string; category_name: string }[] = [];
            try {
                allProducts = await databaseService.query('products');
                allCategories = await databaseService.query('categories');
            } catch (err) {
                console.error("Error fetching catalog for shift report:", err);
            }

            // Build lookup maps
            const categoryLookup = new Map<string, string>(); // category_id -> category_name
            allCategories.forEach(c => categoryLookup.set(c.id, c.category_name));

            // Items added via the cashier "Kategori" mode store category code/name instead of a product
            const directCategoryMap = new Map<string, string>(); // category code/name -> category_name
            allCategories.forEach(c => {
                directCategoryMap.set(c.category_name, c.category_name);
                if (c.code) directCategoryMap.set(c.code, c.category_name);
            });

            const productCategoryMap = new Map<string, string>(); // product name/kode -> category_name
            allProducts.forEach(p => {
                const catName = p.category_id ? (categoryLookup.get(p.category_id) || "Tanpa Kategori") : "Tanpa Kategori";
                productCategoryMap.set(p.nama, catName);
                if (p.kode) productCategoryMap.set(p.kode, catName); // as fallback
            });

            // Aggregate categories instead of products
            const categoryMap = new Map<string, { qty: number; revenue: number }>();

            // 1. Add Cashier Transactions (Handle Discounts/Taxes)
            shiftTx.forEach(tx => {
                const txTotal = Number(tx.sub_total) || 0; // The actual money collected

                // Calculate the sum of raw item subtotals for this transaction
                let rawProductsSum = 0;
                (tx.products || []).forEach(p => {
                    rawProductsSum += Number(p.subtotal) || (Number(p.price) * (Number(p.quantity) || 0));
                });

                (tx.products || []).forEach(p => {
                    const rawSubtotal = Number(p.subtotal) || (Number(p.price) * (Number(p.quantity) || 0));

                    let proratedRevenue = 0;
                    if (rawProductsSum > 0) {
                        proratedRevenue = Math.round(txTotal * (rawSubtotal / rawProductsSum));
                    } else if (tx.products?.length > 0) {
                        proratedRevenue = Math.round(txTotal / tx.products.length);
                    }

                    const categoryName = p.category || productCategoryMap.get(p.name) || productCategoryMap.get(p.id)
                        || directCategoryMap.get(p.name) || directCategoryMap.get(p.id) || "Tanpa Kategori";

                    const existing = categoryMap.get(categoryName) || { qty: 0, revenue: 0 };
                    categoryMap.set(categoryName, {
                        qty: existing.qty + (p.quantity || 0),
                        revenue: existing.revenue + proratedRevenue,
                    });
                });
            });

            // 2. Add SPK Order Items (Handle Discounts/Taxes/DP/Pelunasan)
            const shiftStart = new Date(shift.start_time);
            const shiftEnd = shift.end_time ? new Date(shift.end_time) : new Date();
            
            shiftOrders.forEach(o => {
                const isDpShift = o.dp_shift_id === shift.id;
                const isPelunasanShift = o.pelunasan_shift_id === shift.id;
                
                const dpDate = o.dp_payment_date ? new Date(o.dp_payment_date) : null;
                const pelunasanDate = o.pelunasan_payment_date ? new Date(o.pelunasan_payment_date) : null;
                const isDpInRange = dpDate && dpDate >= shiftStart && dpDate <= shiftEnd;
                const isPelunasanInRange = pelunasanDate && pelunasanDate >= shiftStart && pelunasanDate <= shiftEnd;

                let paymentInThisShift = 0;
                let countDp = false;
                let countPelunasan = false;

                if (isDpShift || isDpInRange) {
                    const dpAmount = Number(o.down_payment) || 0;
                    if (dpAmount > 0) {
                        paymentInThisShift += dpAmount;
                        countDp = true;
                    }
                }
                if (isPelunasanShift || isPelunasanInRange) {
                    const pelunasanAmount = Number(o.pelunasan) || 0;
                    if (pelunasanAmount > 0) {
                        paymentInThisShift += pelunasanAmount;
                        countPelunasan = true;
                    }
                }

                if (paymentInThisShift <= 0) return;

                let rawOrderItemsSum = 0;
                (o.order_items || []).forEach(item => {
                    rawOrderItemsSum += Number(item.sub_total) || 0;
                });

                (o.order_items || []).forEach(item => {
                    const itemName = `[SPK] ${item.item_name}`;
                    const rawSubtotal = Number(item.sub_total) || 0;
                    const itemQty = Number(item.quantity) || 0;

                    let proratedRevenue = 0;
                    if (rawOrderItemsSum > 0) {
                        proratedRevenue = Math.round(paymentInThisShift * (rawSubtotal / rawOrderItemsSum));
                    } else if (o.order_items?.length > 0) {
                        proratedRevenue = Math.round(paymentInThisShift / o.order_items.length);
                    }

                    const effectiveQty = countDp ? itemQty : 0;

                    const baseItemName = item.item_name || "";
                    let categoryName = productCategoryMap.get(baseItemName) || "Pesanan SPK";

                    const existing = categoryMap.get(categoryName) || { qty: 0, revenue: 0 };
                    categoryMap.set(categoryName, {
                        qty: existing.qty + effectiveQty,
                        revenue: existing.revenue + proratedRevenue,
                    });
                });

                // Edge case: If an order has a payment but NO items, attribute it to "Pesanan SPK"
                if (!o.order_items || o.order_items.length === 0) {
                    const existing = categoryMap.get("Pesanan SPK") || { qty: 0, revenue: 0 };
                    categoryMap.set("Pesanan SPK", {
                        qty: existing.qty,
                        revenue: existing.revenue + paymentInThisShift,
                    });
                }
            });

            const sortedCategories = Array.from(categoryMap.entries())
                .map(([name, d]) => ({ name, ...d }))
                .sort((a, b) => b.revenue - a.revenue);

            // Total DP and Pelunasan amounts
            const totalDp = shiftOrders.filter(o => o.dp_shift_id === shift.id).reduce((s, o) => s + (Number(o.down_payment) || 0), 0);
            const totalPelunasan = shiftOrders.filter(o => o.pelunasan_shift_id === shift.id).reduce((s, o) => s + (Number(o.pelunasan) || 0), 0);

            // Note: totalRevenue here is used to calculate total pemasukan if payment_breakdown is empty on legacy shifts.
            // On newer shifts, DB already calculates the total payment correctly.
            const totalRevenue = shiftTx.reduce((s, t) => s + (t.sub_total || 0), 0) + totalDp + totalPelunasan;

            // A single order could have DP and Pelunasan in the same shift. 
            // We count the order transaction as an action, so if it's in shiftOrders we count it.
            const totalTransactions = shiftTx.length + shiftOrders.length;

            // Build payment breakdown rows
            const paymentBreakdown = shift.payment_breakdown
                ? Object.entries(shift.payment_breakdown)
                : [];

            // Get settings for header
            const strukSettings = getStrukSettings();
            const notaSettings = getNotaSettings();
            const paperWidth = notaSettings.printer?.paperWidth || 80;
            const printableWidth = paperWidth === 58 ? 48 : paperWidth === 76 ? 70 : 72;
            const marginSide = (paperWidth - printableWidth) / 2;

            const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; }
  @page { 
    size: ${paperWidth}mm auto; 
    margin: 0; 
  }
  body { 
    width: 100% !important; 
    max-width: ${printableWidth}mm !important; 
    margin: 0 auto !important; 
    margin-left: ${marginSide}mm !important; 
    margin-right: ${marginSide}mm !important;
    padding: 12px 4px !important;
    overflow: hidden; 
    font-family: Arial, sans-serif;
    font-size: 11px;
    line-height: 1.4;
    background: #fff;
    color: #000;
  }
  .container {
    width: 100%;
    margin: 0 auto;
  }
  .center { text-align: center; }
  .bold { font-weight: bold; }
  .separator { border-top: 1px dashed #000; margin: 6px 0; }
  .separator-solid { border-top: 2px solid #000; margin: 8px 0; }
  .row { display: flex; justify-content: space-between; margin-bottom: 3px; font-size: 11px; }
  .row-bold { display: flex; justify-content: space-between; margin-bottom: 3px; font-size: 12px; font-weight: bold; }
  .title { font-size: 14px; font-weight: bold; text-align: center; margin-bottom: 2px; }
  .subtitle { font-size: 10px; text-align: center; color: #444; margin-bottom: 8px; }
  .section-title { font-size: 11px; font-weight: bold; margin: 8px 0 4px 0; text-transform: uppercase; border-bottom: 1px solid #eee; padding-bottom: 2px; }
  .product-row { display: flex; justify-content: space-between; font-size: 11px; margin-bottom: 3px; }
  .product-name { flex: 1; padding-right: 4px; overflow-wrap: break-word; }
  .product-qty { width: 35px; text-align: center; }
  .product-rev { width: 70px; text-align: right; }
  .footer { text-align: center; font-size: 10px; margin-top: 15px; color: #555; border-top: 1px solid #eee; padding-top: 8px; }
  @media print { 
    body { 
        margin: 0 auto !important; 
        margin-left: ${marginSide}mm !important; 
        margin-right: ${marginSide}mm !important;
        padding: 12px 0 !important; 
    }
  }
</style>
</head>
<body>
  <div class="container">

  ${strukSettings?.struk?.logo?.url
                    ? `<div class="center" style="margin-bottom:6px;"><img src="${strukSettings.struk.logo.url}" style="max-width:60px;max-height:60px;object-fit:contain;" /></div>`
                    : ''}
  ${strukSettings?.struk?.showHeader
                    ? `<div class="title">${strukSettings.struk.headerText || 'Studio POS'}</div>`
                    : '<div class="title">Studio POS</div>'}
  ${strukSettings?.struk?.showBusinessInfo && strukSettings?.struk?.businessInfo
                    ? `<div class="subtitle">${strukSettings.struk.businessInfo.address || ''}</div>`
                    : ''}

  <div class="separator-solid"></div>
  <div class="center bold" style="font-size:12px;">LAPORAN TUTUP KASIR</div>
  <div class="separator-solid"></div>

  <div class="row"><span>Kasir:</span><span class="bold">${shift.user_name || '-'}</span></div>
  <div class="row"><span>Buka Shift:</span><span>${fmtDate(shift.start_time)}</span></div>
  <div class="row"><span>Tutup Shift:</span><span>${fmtDate(new Date())}</span></div>
  <div class="row"><span>Modal Awal:</span><span>Rp ${fmt(shift.starting_cash)}</span></div>

  <div class="separator"></div>
  <div class="section-title">Pendapatan Per Metode</div>
  ${paymentBreakdown.length > 0
                    ? paymentBreakdown.map(([method, amount]) =>
                        `<div class="row"><span>${method}:</span><span>Rp ${fmt(amount)}</span></div>`
                    ).join('')
                    : `<div class="row"><span>Tunai:</span><span>Rp ${fmt(shift.current_cash_sales || 0)}</span></div>`}
  <div class="separator"></div>
  <div class="row-bold">
    <span>Total Pemasukan:</span>
    <span>Rp ${fmt(paymentBreakdown.length > 0
                        ? paymentBreakdown.reduce((s, [, v]) => s + v, 0)
                        : (shift.current_cash_sales || 0))}</span>
  </div>
  <div class="row"><span>Total Transaksi:</span><span>${totalTransactions} trx</span></div>
  ${shift.expense_breakdown && Object.keys(shift.expense_breakdown).length > 0 ? `
  <div class="separator"></div>
  <div class="section-title" style="color:#c00;">Pengeluaran Per Metode</div>
  ${Object.entries(shift.expense_breakdown).map(([method, amount]) =>
                            `<div class="row"><span>${method}:</span><span style="color:#c00;">- Rp ${fmt(amount)}</span></div>`
                        ).join('')}
  <div class="separator"></div>
  <div class="row-bold" style="color:#c00;"><span>Total Pengeluaran:</span><span>- Rp ${fmt(Object.values(shift.expense_breakdown).reduce((s, v) => s + v, 0))}</span></div>
  <div class="separator"></div>
  <div class="row-bold"><span>Net Revenue:</span><span>Rp ${fmt(
                            (paymentBreakdown.length > 0 ? paymentBreakdown.reduce((s, [, v]) => s + v, 0) : (shift.current_cash_sales || 0))
                            - Object.values(shift.expense_breakdown).reduce((s, v) => s + v, 0)
                        )}</span></div>
  ` : ''}

  <div class="separator"></div>
  <div class="section-title">Penjualan Per Kategori</div>
  <div class="product-row bold" style="border-bottom:1px solid #ccc;padding-bottom:2px;margin-bottom:4px;">
    <span class="product-name">Kategori</span>
    <span class="product-qty">Qty</span>
    <span class="product-rev">Total</span>
  </div>
  ${sortedCategories.length > 0
                    ? sortedCategories.map(c =>
                        `<div class="product-row">
          <span class="product-name">${c.name}</span>
          <span class="product-qty">${fmtQty(c.qty)}</span>
          <span class="product-rev">Rp ${fmt(c.revenue)}</span>
        </div>`
                    ).join('')
                    : '<div class="row"><span style="color:#888;">Tidak ada data</span></div>'}

  <div class="separator-solid"></div>
  <div class="row-bold"><span>Ekspektasi Saldo Laci:</span><span>Rp ${fmt(expectedCash)}</span></div>

  <div class="footer">
    Dicetak: ${new Date().toLocaleString('id-ID')}<br/>
    Terima kasih
  </div>
  </div>
</body>
</html>`;

            // Try native electron print, fallback to window.open
            if (window.electronAPI?.print?.print) {
                const notaSettingsFull = getNotaSettings();
                const printer = notaSettingsFull.printer?.notaPrinter;
                await window.electronAPI.print.print({
                    html,
                    printer: printer || '',
                    copies: 1,
                    pageWidth: paperWidth,
                });
            } else {
                const printWindow = window.open('', '_blank');
                if (printWindow) {
                    printWindow.document.write(html);
                    printWindow.document.close();
                    printWindow.focus();
                    setTimeout(() => { printWindow.print(); }, 500);
                }
            }
        } catch (err) {
            console.error('Print shift report error:', err);
            alert('Gagal mencetak laporan shift. Silakan coba lagi.');
        } finally {
            setIsPrinting(false);
        }
    };

    const currentCash = parseFloat(actualCash.replace(/\./g, '')) || 0;
    const difference = currentCash - expectedCash;
    const hasDifference = currentCash > 0 && Math.abs(difference) > 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-blue-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Tutup Kasir</h2>
                        <p className="text-sm text-gray-500 mt-1">Selesaikan shift dan verifikasi saldo laci kasir</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[70vh]">
                    {error && (
                        <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-lg flex items-start gap-2 text-sm border border-red-100">
                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
                        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <FileText className="w-4 h-4" />
                            Ringkasan Shift
                        </h3>

                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between text-gray-600">
                                <span>Waktu Mulai:</span>
                                <span className="font-medium text-gray-900">
                                    {fmtDate(shift.start_time)}
                                </span>
                            </div>
                            <div className="w-full h-px bg-gray-200 my-1"></div>
                            <div className="flex justify-between text-gray-600">
                                <span>Modal Awal:</span>
                                <span>Rp {fmt(shift.starting_cash)}</span>
                            </div>
                            {shift.payment_breakdown && Object.entries(shift.payment_breakdown).map(([method, amount]) => {
                                let textColorClass = "text-blue-600";
                                const lowerMethod = method.toLowerCase();
                                if (lowerMethod.includes('tunai') || lowerMethod.includes('cash')) textColorClass = "text-green-600";
                                else if (lowerMethod.includes('qris')) textColorClass = "text-blue-600";
                                else if (lowerMethod.includes('transfer')) textColorClass = "text-purple-600";
                                else if (lowerMethod.includes('debit') || lowerMethod.includes('card')) textColorClass = "text-orange-600";

                                return (
                                    <div key={method} className="flex justify-between text-gray-600">
                                        <span>Pemasukan {method}:</span>
                                        <span className={textColorClass}>+ Rp {fmt(amount)}</span>
                                    </div>
                                );
                            })}
                            {!shift.payment_breakdown && (
                                <div className="flex justify-between text-gray-600">
                                    <span>Pemasukan Tunai:</span>
                                    <span className="text-green-600">+ Rp {fmt(shift.current_cash_sales || 0)}</span>
                                </div>
                            )}
                            <div className="w-full h-px bg-gray-200 my-1"></div>
                            <div className="flex justify-between font-semibold text-gray-800 text-sm pt-1 pb-1">
                                <span>Total Pemasukan Shift:</span>
                                <span>Rp {fmt(
                                    shift.payment_breakdown
                                        ? Object.values(shift.payment_breakdown).reduce((a, b) => a + b, 0)
                                        : (shift.current_cash_sales || 0)
                                )}</span>
                            </div>
                            <div className="w-full h-px bg-gray-200 my-1"></div>

                            {/* Pengeluaran breakdown */}
                            {shift.expense_breakdown && Object.keys(shift.expense_breakdown).length > 0 && (
                                <>
                                    <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mt-2 mb-1">Pengeluaran</p>
                                    {Object.entries(shift.expense_breakdown).map(([method, amount]) => {
                                        const textColorClass = "text-red-600";
                                        return (
                                            <div key={`exp-${method}`} className="flex justify-between text-gray-600">
                                                <span>Pengeluaran {method}:</span>
                                                <span className={textColorClass}>- Rp {fmt(amount)}</span>
                                            </div>
                                        );
                                    })}
                                    <div className="flex justify-between font-semibold text-red-700 text-sm pt-1 pb-1">
                                        <span>Total Pengeluaran:</span>
                                        <span>- Rp {fmt(Object.values(shift.expense_breakdown).reduce((a, b) => a + b, 0))}</span>
                                    </div>
                                    <div className="w-full h-px bg-gray-200 my-1"></div>

                                    {/* Net revenue */}
                                    <div className="flex justify-between font-bold text-gray-900 text-sm pt-1 pb-1">
                                        <span>Net Revenue:</span>
                                        <span className="text-blue-700">Rp {fmt(
                                            Object.values(shift.payment_breakdown || {}).reduce((a, b) => a + b, 0)
                                            - Object.values(shift.expense_breakdown).reduce((a, b) => a + b, 0)
                                        )}</span>
                                    </div>
                                    <div className="w-full h-px bg-gray-200 my-1"></div>
                                </>
                            )}

                            <div className="flex justify-between font-semibold text-gray-900 text-base pt-1">
                                <span>Ekspektasi Saldo Laci:</span>
                                <span>Rp {fmt(expectedCash)}</span>
                            </div>
                        </div>
                    </div>

                    <form id="close-shift-form" onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Hitungan Fisik Uang di Laci (Rp)
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="text-gray-500 font-medium h-5 flex items-center">Rp</span>
                                </div>
                                <input
                                    type="text"
                                    required
                                    value={actualCash}
                                    onChange={handleCashChange}
                                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors font-semibold text-lg"
                                    placeholder="0"
                                    autoFocus
                                />
                            </div>
                        </div>

                        {hasDifference && (
                            <div className={`p-4 rounded-lg border ${difference > 0 ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'
                                }`}>
                                <div className="flex justify-between font-medium">
                                    <span>Selisih:</span>
                                    <span>{difference > 0 ? '+' : '-'} Rp {fmt(Math.abs(difference))}</span>
                                </div>
                                <p className="text-xs mt-1 opacity-80">
                                    {difference > 0
                                        ? 'Uang fisik lebih dari ekspektasi sistem.'
                                        : 'Uang fisik kurang dari ekspektasi sistem.'}
                                </p>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Catatan (Opsional)
                            </label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={3}
                                placeholder={hasDifference ? "Jelaskan mengapa ada selisih uang..." : "Tambahkan catatan penutup shift..."}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm"
                            />
                        </div>
                    </form>
                </div>

                <div className="p-6 border-t border-gray-100 flex gap-3 bg-gray-50 mt-auto">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        className="flex-1"
                        disabled={loading}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handlePrintReport}
                        disabled={isPrinting || loading}
                        className="flex items-center gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50"
                    >
                        <Printer className="w-4 h-4" />
                        {isPrinting ? 'Mencetak...' : 'Print Laporan'}
                    </Button>
                    <Button
                        type="submit"
                        form="close-shift-form"
                        disabled={loading || !actualCash}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        {loading ? 'Memproses...' : 'Tutup Kasir Sekarang'}
                    </Button>
                </div>
            </div>
        </div>
    );
};
