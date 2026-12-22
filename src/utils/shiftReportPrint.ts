import { Shift } from '@/hooks/useShift';
import { Order } from '@/hooks/useOrders';
import { CashierTransaction } from '@/types/cashierTransaction';
import { cashierTransactionElectronService } from '@/services/cashierTransactionElectronService';
import { databaseService } from '@/services/databaseService';
import { getStrukSettings } from '@/utils/strukSettings';
import { getNotaSettings } from '@/utils/notaSettings';

export type PrintableShift = Shift & {
    full_name?: string;
    username?: string;
};

interface PrintShiftReportOptions {
    shift: PrintableShift;
    transactions?: CashierTransaction[];
    isReprint?: boolean;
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

const escapeHtml = (value: string) =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const parseProducts = (products: CashierTransaction['products'] | string | undefined) => {
    if (Array.isArray(products)) return products;
    if (typeof products === 'string') {
        try {
            const parsed = JSON.parse(products);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
};

export async function printShiftReport({
    shift,
    transactions,
    isReprint = false,
}: PrintShiftReportOptions): Promise<void> {
    const expectedCash = Number(shift.expected_ending_cash) || 0;
    const startingCash = Number(shift.starting_cash) || 0;
    const cashierName = shift.user_name || shift.full_name || shift.username || '-';

    // Use pre-fetched shift transactions when available (avoids row-limit truncation on reprints)
    let allTxList: CashierTransaction[] = [];
    let shiftTx: CashierTransaction[] = [];
    if (transactions) {
        allTxList = transactions;
        shiftTx = transactions.filter(tx => tx.shift_id === shift.id);
    } else {
        const allTx = await cashierTransactionElectronService.getCashierTransactions(1000, 0);
        allTxList = allTx.data;
        shiftTx = allTx.data.filter(tx => tx.shift_id === shift.id);
    }

    const shiftStart = new Date(shift.start_time);
    const shiftEnd = shift.end_time ? new Date(shift.end_time) : new Date();

    // Fetch all orders to get SPK items paid in this shift
    let shiftOrders: Order[] = [];
    try {
        const ordersRes = await window.electronAPI.orders.getAll();
        shiftOrders = ordersRes.filter((o: Order) => {
            const matchesShiftId = o.dp_shift_id === shift.id || o.pelunasan_shift_id === shift.id;

            const dpDate = o.dp_payment_date ? new Date(o.dp_payment_date) : null;
            const pelunasanDate = o.pelunasan_payment_date ? new Date(o.pelunasan_payment_date) : null;
            const dpInRange = dpDate && dpDate >= shiftStart && dpDate <= shiftEnd && (Number(o.down_payment) || 0) > 0;
            const pelunasanInRange = pelunasanDate && pelunasanDate >= shiftStart && pelunasanDate <= shiftEnd && (Number(o.pelunasan) || 0) > 0;

            return matchesShiftId || dpInRange || pelunasanInRange;
        });
    } catch (err) {
        console.error('Error fetching orders for shift report:', err);
    }

    // Fetch products and categories to map names back to specific categories
    let allProducts: { id: string; kode: string; nama: string; category_id?: string }[] = [];
    let allCategories: { id: string; code?: string; category_name: string }[] = [];
    try {
        allProducts = await databaseService.query('products');
        allCategories = await databaseService.query('categories');
    } catch (err) {
        console.error('Error fetching catalog for shift report:', err);
    }

    // Build lookup maps
    const categoryLookup = new Map<string, string>();
    allCategories.forEach(c => categoryLookup.set(c.id, c.category_name));

    // Items added via the cashier "Kategori" mode store category code/name instead of a product
    const directCategoryMap = new Map<string, string>();
    allCategories.forEach(c => {
        directCategoryMap.set(c.category_name, c.category_name);
        if (c.code) directCategoryMap.set(c.code, c.category_name);
    });

    const productCategoryMap = new Map<string, string>();
    allProducts.forEach(p => {
        const catName = p.category_id ? (categoryLookup.get(p.category_id) || 'Tanpa Kategori') : 'Tanpa Kategori';
        productCategoryMap.set(p.nama, catName);
        if (p.kode) productCategoryMap.set(p.kode, catName);
    });

    // Aggregate categories instead of products
    const categoryMap = new Map<string, { qty: number; revenue: number }>();

    // Pelunasan DP kasir disimpan tanpa produk; ambil produk dari transaksi DP-nya
    const txByCode = new Map(allTxList.map(tx => [tx.transaction_code, tx]));
    const isPelunasanTanpaProduk = (tx: CashierTransaction) =>
        tx.payment_stage === 'pelunasan' && !parseProducts(tx.products).length && !!tx.ref_transaction_code;
    for (const tx of shiftTx) {
        const ref = tx.ref_transaction_code;
        if (isPelunasanTanpaProduk(tx) && ref && !txByCode.has(ref)) {
            try {
                const dpTx = await cashierTransactionElectronService.getCashierTransactionByCode(ref);
                if (dpTx) txByCode.set(ref, dpTx);
            } catch (err) {
                console.error('Error fetching DP transaction for shift report:', err);
            }
        }
    }

    // 1. Add Cashier Transactions (Handle Discounts/Taxes)
    shiftTx.forEach(tx => {
        const txTotal = Number(tx.sub_total) || 0;

        // Pelunasan: uang dibagi ke produk transaksi DP, qty tidak dihitung lagi
        const dpTx = isPelunasanTanpaProduk(tx) ? txByCode.get(tx.ref_transaction_code!) : undefined;
        const txProducts = dpTx ? parseProducts(dpTx.products) : parseProducts(tx.products);

        if (txProducts.length === 0) {
            if (txTotal > 0) {
                const existing = categoryMap.get('Pelunasan DP Kasir') || { qty: 0, revenue: 0 };
                categoryMap.set('Pelunasan DP Kasir', { qty: existing.qty, revenue: existing.revenue + txTotal });
            }
            return;
        }

        let rawProductsSum = 0;
        txProducts.forEach(p => {
            rawProductsSum += Number(p.subtotal) || (Number(p.price) * (Number(p.quantity) || 0));
        });

        txProducts.forEach(p => {
            const rawSubtotal = Number(p.subtotal) || (Number(p.price) * (Number(p.quantity) || 0));

            let proratedRevenue = 0;
            if (rawProductsSum > 0) {
                proratedRevenue = Math.round(txTotal * (rawSubtotal / rawProductsSum));
            } else {
                proratedRevenue = Math.round(txTotal / txProducts.length);
            }

            const categoryName = p.category || productCategoryMap.get(p.name) || productCategoryMap.get(p.id)
                || directCategoryMap.get(p.name) || directCategoryMap.get(p.id) || 'Tanpa Kategori';

            const existing = categoryMap.get(categoryName) || { qty: 0, revenue: 0 };
            categoryMap.set(categoryName, {
                qty: existing.qty + (dpTx ? 0 : (Number(p.quantity) || 0)),
                revenue: existing.revenue + proratedRevenue,
            });
        });
    });

    // 2. Add SPK Order Items (Handle Discounts/Taxes/DP/Pelunasan)
    shiftOrders.forEach(o => {
        const isDpShift = o.dp_shift_id === shift.id;
        const isPelunasanShift = o.pelunasan_shift_id === shift.id;

        const dpDate = o.dp_payment_date ? new Date(o.dp_payment_date) : null;
        const pelunasanDate = o.pelunasan_payment_date ? new Date(o.pelunasan_payment_date) : null;
        const isDpInRange = dpDate && dpDate >= shiftStart && dpDate <= shiftEnd;
        const isPelunasanInRange = pelunasanDate && pelunasanDate >= shiftStart && pelunasanDate <= shiftEnd;

        let paymentInThisShift = 0;
        let countDp = false;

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
            }
        }

        if (paymentInThisShift <= 0) return;

        let rawOrderItemsSum = 0;
        (o.order_items || []).forEach(item => {
            rawOrderItemsSum += Number(item.sub_total) || 0;
        });

        (o.order_items || []).forEach(item => {
            const rawSubtotal = Number(item.sub_total) || 0;
            const itemQty = Number(item.quantity) || 0;

            let proratedRevenue = 0;
            if (rawOrderItemsSum > 0) {
                proratedRevenue = Math.round(paymentInThisShift * (rawSubtotal / rawOrderItemsSum));
            } else if (o.order_items?.length > 0) {
                proratedRevenue = Math.round(paymentInThisShift / o.order_items.length);
            }

            const effectiveQty = countDp ? itemQty : 0;

            const baseItemName = item.item_name || '';
            const categoryName = productCategoryMap.get(baseItemName) || 'Pesanan SPK';

            const existing = categoryMap.get(categoryName) || { qty: 0, revenue: 0 };
            categoryMap.set(categoryName, {
                qty: existing.qty + effectiveQty,
                revenue: existing.revenue + proratedRevenue,
            });
        });

        // Edge case: If an order has a payment but NO items, attribute it to "Pesanan SPK"
        if (!o.order_items || o.order_items.length === 0) {
            const existing = categoryMap.get('Pesanan SPK') || { qty: 0, revenue: 0 };
            categoryMap.set('Pesanan SPK', {
                qty: existing.qty,
                revenue: existing.revenue + paymentInThisShift,
            });
        }
    });

    const sortedCategories = Array.from(categoryMap.entries())
        .map(([name, d]) => ({ name, ...d }))
        .sort((a, b) => b.revenue - a.revenue);

    const totalTransactions = shiftTx.length + shiftOrders.length;

    const paymentBreakdown = shift.payment_breakdown
        ? Object.entries(shift.payment_breakdown).map(([method, amount]) => [method, Number(amount) || 0] as const)
        : [];
    const totalIncome = paymentBreakdown.length > 0
        ? paymentBreakdown.reduce((s, [, v]) => s + v, 0)
        : (Number(shift.current_cash_sales) || 0);

    const expenseEntries = shift.expense_breakdown
        ? Object.entries(shift.expense_breakdown).map(([method, amount]) => [method, Number(amount) || 0] as const)
        : [];
    const totalExpenses = expenseEntries.reduce((s, [, v]) => s + v, 0);

    const hasActualEndingCash = shift.actual_ending_cash !== null && shift.actual_ending_cash !== undefined;
    const actualEndingCash = hasActualEndingCash ? Number(shift.actual_ending_cash) : 0;
    const difference = actualEndingCash - expectedCash;
    const diffSign = difference > 0 ? '+' : difference < 0 ? '-' : '';
    const diffColor = difference > 0 ? '#047857' : difference < 0 ? '#c00' : '#000';
    const trimmedNotes = shift.notes?.trim() || '';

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
  .notes { font-size: 11px; white-space: pre-wrap; word-break: break-word; }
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
        ? `<div class="title">${escapeHtml(strukSettings.struk.headerText || 'Studio POS')}</div>`
        : '<div class="title">Studio POS</div>'}
  ${strukSettings?.struk?.showBusinessInfo && strukSettings?.struk?.businessInfo
        ? `<div class="subtitle">${escapeHtml(strukSettings.struk.businessInfo.address || '')}</div>`
        : ''}

  <div class="separator-solid"></div>
  <div class="center bold" style="font-size:12px;">LAPORAN TUTUP KASIR</div>
  ${isReprint ? '<div class="center" style="font-size:10px;color:#444;">(Cetak Ulang)</div>' : ''}
  <div class="separator-solid"></div>

  <div class="row"><span>Kasir:</span><span class="bold">${escapeHtml(cashierName)}</span></div>
  <div class="row"><span>Buka Shift:</span><span>${fmtDate(shift.start_time)}</span></div>
  <div class="row"><span>Tutup Shift:</span><span>${fmtDate(shift.end_time || new Date())}</span></div>
  <div class="row"><span>Modal Awal:</span><span>Rp ${fmt(startingCash)}</span></div>

  <div class="separator"></div>
  <div class="section-title">Pendapatan Per Metode</div>
  ${paymentBreakdown.length > 0
        ? paymentBreakdown.map(([method, amount]) =>
            `<div class="row"><span>${escapeHtml(method)}:</span><span>Rp ${fmt(amount)}</span></div>`
        ).join('')
        : `<div class="row"><span>Tunai:</span><span>Rp ${fmt(Number(shift.current_cash_sales) || 0)}</span></div>`}
  <div class="separator"></div>
  <div class="row-bold">
    <span>Total Pemasukan:</span>
    <span>Rp ${fmt(totalIncome)}</span>
  </div>
  <div class="row"><span>Total Transaksi:</span><span>${totalTransactions} trx</span></div>
  ${expenseEntries.length > 0 ? `
  <div class="separator"></div>
  <div class="section-title" style="color:#c00;">Pengeluaran Per Metode</div>
  ${expenseEntries.map(([method, amount]) =>
            `<div class="row"><span>${escapeHtml(method)}:</span><span style="color:#c00;">- Rp ${fmt(amount)}</span></div>`
        ).join('')}
  <div class="separator"></div>
  <div class="row-bold" style="color:#c00;"><span>Total Pengeluaran:</span><span>- Rp ${fmt(totalExpenses)}</span></div>
  <div class="separator"></div>
  <div class="row-bold"><span>Net Revenue:</span><span>Rp ${fmt(totalIncome - totalExpenses)}</span></div>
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
          <span class="product-name">${escapeHtml(c.name)}</span>
          <span class="product-qty">${fmtQty(c.qty)}</span>
          <span class="product-rev">Rp ${fmt(c.revenue)}</span>
        </div>`
        ).join('')
        : '<div class="row"><span style="color:#888;">Tidak ada data</span></div>'}

  <div class="separator-solid"></div>
  <div class="row-bold"><span>Ekspektasi Saldo Laci:</span><span>Rp ${fmt(expectedCash)}</span></div>
  ${hasActualEndingCash ? `
  <div class="row-bold"><span>Saldo Fisik Akhir:</span><span>Rp ${fmt(actualEndingCash)}</span></div>
  <div class="row-bold" style="color:${diffColor};"><span>Selisih:</span><span>${diffSign}Rp ${fmt(Math.abs(difference))}</span></div>
  ` : ''}
  ${trimmedNotes ? `
  <div class="separator"></div>
  <div class="section-title">Catatan</div>
  <div class="notes">${escapeHtml(trimmedNotes)}</div>
  ` : ''}

  <div class="footer">
    ${isReprint ? 'Dicetak ulang' : 'Dicetak'}: ${new Date().toLocaleString('id-ID')}<br/>
    Terima kasih
  </div>
  </div>
</body>
</html>`;

    if (window.electronAPI?.print?.print) {
        const printer = notaSettings.printer?.notaPrinter;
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
}

