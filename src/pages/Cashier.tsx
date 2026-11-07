import { useState, useEffect, useMemo, useRef } from "react";
import { useProducts } from "@/hooks/useProducts";
import { useCashDrawer } from "@/hooks/useCashDrawer";
import { usePaymentMethodAccounts } from "@/hooks/usePaymentMethodAccounts";
import { usePaymentTypes } from "@/hooks/usePaymentTypes";
import { useCategories } from "@/hooks/useCategories";
import { useTransactionMaster } from "@/hooks/useTransactionMaster";
import { formatCurrencyInput, parseCurrencyInput } from "@/utils/formatters";
import { reduceMaterialStock } from "@/services/orderService";
import { cashierTransactionElectronService } from "@/services/cashierTransactionElectronService";
import { authService } from "@/services/authService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, Plus, Minus, Trash2, ShoppingCart, Settings, AlertCircle, ArrowRight, Grid3x3, Package, Power, Receipt, Pause, PlayCircle } from "lucide-react";
import { PrintOverlay } from "@/components/PrintOverlay";
import { useShift } from "@/hooks/useShift";
import { OpenShiftModal } from "@/components/cashier/OpenShiftModal";
import { CloseShiftModal } from "@/components/cashier/CloseShiftModal";
import { BayarTagihanModal } from "@/components/cashier/BayarTagihanModal";
import { PelunasanDpModal, PelunasanDpResult } from "@/components/cashier/PelunasanDpModal";
import { HoldTransactionPanel, HeldTransaction, loadHeldTransactions, saveHeldTransactions } from "@/components/cashier/HoldTransactionPanel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import CashDrawerSettings from "@/components/CashDrawerSettings";
import { getNotaSettings } from "@/utils/notaSettings";

interface CartItem {
  kode: string;
  nama: string;
  hargaJual: number;
  qty: number;
  isPriceEditable: boolean; // Track if price can be manually edited
  manualTotal?: number; // Manual total override for this item
}

interface PaymentMethod {
  payment_method: string;
  account_name: string;
  is_active: boolean;
}

const Cashier = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [showCashDrawerSettings, setShowCashDrawerSettings] = useState(false);
  const [productQuantities, setProductQuantities] = useState<Record<string, number>>({});
  const [productPrices, setProductPrices] = useState<Record<string, number>>({});
  const [selectedProducts, setSelectedProducts] = useState<Record<string, boolean>>({});
  const [selectedCategories, setSelectedCategories] = useState<Record<string, boolean>>({});
  const [categoryPrices, setCategoryPrices] = useState<Record<string, string>>({});
  const [categoryQuantities, setCategoryQuantities] = useState<Record<string, number>>({});
  const [viewMode, setViewMode] = useState<'products' | 'categories'>('products');
  const [focusedProductIndex, setFocusedProductIndex] = useState<number>(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const qtyInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [categoryPrice, setCategoryPrice] = useState<string>('');
  const [categoryQuantity, setCategoryQuantity] = useState<number>(1);
  const [cashDrawerSettings, setCashDrawerSettings] = useState({
    port: 'COM1',
    baudRate: 9600,
    timeout: 5000,
    autoOpen: true,
  });
  const [customerName, setCustomerName] = useState<string>('');
  const [cashierName, setCashierName] = useState<string>('Kasir');
  const [discountType, setDiscountType] = useState<'percent' | 'nominal'>('percent');
  const [discountValue, setDiscountValue] = useState<string>('0');
  const [includePPN, setIncludePPN] = useState<boolean>(false);
  // Jenis pembayaran saat checkout: lunas penuh atau DP (uang muka)
  const [paymentStage, setPaymentStage] = useState<'lunas' | 'dp'>('lunas');
  const [dpAmount, setDpAmount] = useState<string>('');
  const PPN_RATE = 0.11; // 11%

  // Error notification state
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showError, setShowError] = useState<boolean>(false);
  const [isFlashing, setIsFlashing] = useState<boolean>(false);

  // Success notification state
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [showSuccess, setShowSuccess] = useState<boolean>(false);

  // Print nota state
  const [printNotaAfterPayment, setPrintNotaAfterPayment] = useState<boolean>(true);
  const [showPrintOverlay, setShowPrintOverlay] = useState<boolean>(false);
  const [lastTransactionData, setLastTransactionData] = useState<any>(null);

  // Recent transactions state - REMOVED: Moved to Finance page

  const { data: products = [], isLoading } = useProducts();
  const { data: categories = [], isLoading: isCategoriesLoading } = useCategories();
  const { openCashDrawer, openViaPrinter, isOpening, error: cashDrawerError } = useCashDrawer();
  const { transactions = [], createTransaction, refetch: refetchTransactions } = useTransactionMaster({
    enableAutoRefresh: false
  });

  // Shift management
  const { activeShift, isLoading: shiftLoading, openShift, closeShift, fetchActiveShift } = useShift();
  const [isCloseShiftModalOpen, setIsCloseShiftModalOpen] = useState(false);

  // Bayar Tagihan state
  const [isBayarTagihanOpen, setIsBayarTagihanOpen] = useState(false);
  // Pelunasan DP transaksi kasir
  const [isPelunasanDpOpen, setIsPelunasanDpOpen] = useState(false);

  // Hold Transaction state
  const [heldTransactions, setHeldTransactions] = useState<HeldTransaction[]>(() => loadHeldTransactions());
  const [isHoldPanelOpen, setIsHoldPanelOpen] = useState(false);

  // Get recent cashier transactions - REMOVED: Moved to Finance page

  // Get payment types from database
  const { data: paymentTypes = [], isLoading: isLoadingPaymentTypes } = usePaymentTypes();

  // Get payment method accounts for additional info
  const paymentMethodHooks = usePaymentMethodAccounts();
  const { data: paymentMethodsData = [] } = paymentMethodHooks.usePaymentMethodAccounts();

  // Filter only active payment types - memoized to prevent unnecessary re-renders
  const activePaymentTypes = useMemo(() => paymentTypes || [], [paymentTypes]);

  // Auto-fill cashier name from logged-in user
  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (currentUser && currentUser.nama) {
      setCashierName(currentUser.nama);
    }
  }, []);

  // Function to show error with flash effect
  const showErrorNotification = (message: string) => {
    setErrorMessage(message);
    setShowError(true);
    setIsFlashing(true);

    // Flash effect (3 times)
    setTimeout(() => setIsFlashing(false), 100);
    setTimeout(() => setIsFlashing(true), 200);
    setTimeout(() => setIsFlashing(false), 300);
    setTimeout(() => setIsFlashing(true), 400);
    setTimeout(() => setIsFlashing(false), 500);
    setTimeout(() => setIsFlashing(true), 600);
    setTimeout(() => setIsFlashing(false), 700);

    // Auto hide after 4 seconds
    setTimeout(() => {
      setShowError(false);
      setErrorMessage('');
    }, 4000);
  };

  // Function to show success notification
  const showSuccessNotification = (message: string) => {
    setSuccessMessage(message);
    setShowSuccess(true);
  };

  // Set default payment method to "Tunai" when payment types are loaded
  useEffect(() => {
    if (!paymentMethod && activePaymentTypes.length > 0) {
      const tunaiPaymentType = activePaymentTypes.find((pt: any) => pt.type === 'Tunai');
      if (tunaiPaymentType) {
        setPaymentMethod(tunaiPaymentType.id);
      }
    }
  }, [activePaymentTypes, paymentMethod]);

  // Auto-fill payment amount for non-Tunai payment methods
  useEffect(() => {
    if (paymentMethod && activePaymentTypes.length > 0) {
      const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
      const isTunai = selectedPaymentType?.type === 'Tunai';

      // For non-Tunai methods, auto-fill with total amount (formatted)
      if (!isTunai && cart.length > 0) {
        const total = calculateTotal();
        setCashReceived(formatCurrencyInput(total));
      }
      // For Tunai, clear the field to allow manual input
      else if (isTunai) {
        setCashReceived('');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentMethod, cart, activePaymentTypes]);

  // Map products to ensure hargaJual is available
  const mappedProducts = products.map(product => ({
    ...product,
    // Map snake_case to camelCase for consistency
    hargaJual: product.harga_jual
  }));

  // Category name stored on each transaction item, so reports don't depend on master data lookups.
  // Items added via the "Kategori" mode use the category's own code/name.
  const resolveCartItemCategory = (item: CartItem): string | undefined => {
    const product = products.find(p => p.kode === item.kode);
    if (product) {
      return categories.find((c: any) => c.id === product.category_id)?.category_name || undefined;
    }
    return categories.find((c: any) => c.code === item.kode)?.category_name || undefined;
  };

  // Format currency to IDR dengan pemisah ribuan (titik)
  const formatCurrency = (amount: number) => {
    return `Rp ${Math.round(amount).toLocaleString('id-ID', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    })}`;
  };

  // Format payment method label
  const formatPaymentMethodLabel = (method: string, accountName: string) => {
    const labels: Record<string, string> = {
      'cash': 'Tunai (Cash)',
      'transfer': 'Transfer Bank',
      'credit': 'Kredit (Piutang)',
      'qris': 'QRIS',
      'ewallet': 'E-Wallet'
    };
    return labels[method] || `${method} - ${accountName}`;
  };

  // Calculate subtotal (before discount and PPN)
  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => {
      // Use manual total if available, otherwise calculate from price * qty
      return sum + (item.manualTotal ?? (item.hargaJual * item.qty));
    }, 0);
  };

  // Calculate discount amount
  const calculateDiscount = () => {
    const subtotal = calculateSubtotal();
    const discount = parseFloat(discountValue) || 0;

    if (discountType === 'percent') {
      return (subtotal * discount) / 100;
    } else {
      return discount;
    }
  };

  // Calculate PPN amount
  const calculatePPN = () => {
    if (!includePPN) return 0;
    const subtotal = calculateSubtotal();
    const discount = calculateDiscount();
    const afterDiscount = subtotal - discount;
    return afterDiscount * PPN_RATE;
  };

  // Nominal yang dibayar sekarang: nominal DP saat mode DP, total penuh saat lunas
  const calculateAmountDue = () => {
    return paymentStage === 'dp' ? parseCurrencyInput(dpAmount || '0') : calculateTotal();
  };

  // Calculate total (subtotal - discount + PPN)
  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discount = calculateDiscount();
    const ppn = calculatePPN();
    return subtotal - discount + ppn;
  };

  // Filter and sort products
  const filteredProducts = mappedProducts.filter(product =>
    product.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.kode.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => {
    // Selected products go to the top
    const aSelected = selectedProducts[a.kode] || false;
    const bSelected = selectedProducts[b.kode] || false;

    if (aSelected && !bSelected) return -1;
    if (!aSelected && bSelected) return 1;

    // If both selected or both not selected, maintain original order
    return 0;
  });

  const uangDiterimaRef = useRef<HTMLInputElement>(null);
  const presetRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Handle Keyboard Navigation in Product Search
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (viewMode !== 'products' || filteredProducts.length === 0) return;

    if (e.key === 'Enter' && e.shiftKey) {
      e.preventDefault();
      uangDiterimaRef.current?.focus();
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedProductIndex(prev => Math.min(prev + 1, filteredProducts.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedProductIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (focusedProductIndex >= 0 && focusedProductIndex < filteredProducts.length) {
        const product = filteredProducts[focusedProductIndex];
        // Select the product
        if (!selectedProducts[product.kode]) {
          setSelectedProducts(prev => ({
            ...prev,
            [product.kode]: true
          }));
          if (productPrices[product.kode] === undefined) {
            setProductPrices(prev => ({
              ...prev,
              [product.kode]: product.hargaJual || 0
            }));
          }
          setSearchTerm('');
        }
        // Focus its quantity input after a short delay to allow render
        setTimeout(() => {
          if (qtyInputRefs.current[product.kode]) {
            qtyInputRefs.current[product.kode]?.focus();
            qtyInputRefs.current[product.kode]?.select();
          }
        }, 50);
      }
    }
  };

  // Quick add to cart from selection area
  const handleQuickAddToCart = (product: any, currentQty: number, currentPricePerUnit: number) => {
    const existingItem = cart.find(item => item.kode === product.kode);
    if (existingItem) {
      setCart(cart.map(item =>
        item.kode === product.kode
          ? { ...item, qty: item.qty + currentQty, hargaJual: currentPricePerUnit }
          : item
      ));
    } else {
      setCart([...cart, {
        kode: product.kode,
        nama: product.nama,
        hargaJual: currentPricePerUnit,
        qty: currentQty,
        isPriceEditable: false
      }]);
    }
    // Reset and uncheck
    setSelectedProducts(prev => ({
      ...prev,
      [product.kode]: false
    }));
    setProductQuantities(prev => ({
      ...prev,
      [product.kode]: 1
    }));
    setProductPrices(prev => ({
      ...prev,
      [product.kode]: product.hargaJual || 0
    }));
    setFocusedProductIndex(-1);

    // Return focus to search input
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);
  };

  // Add product to cart
  const handleAddToCart = (product: any) => {
    const existingItem = cart.find(item => item.kode === product.kode);

    if (existingItem) {
      setCart(cart.map(item =>
        item.kode === product.kode
          ? { ...item, qty: item.qty + 1 }
          : item
      ));
    } else {
      // Check if price is locked (kunci_harga = true)
      const isPriceLocked = product.kunci_harga === true;
      const hasPrice = product.harga_jual && product.harga_jual > 0;

      setCart([...cart, {
        kode: product.kode,
        nama: product.nama,
        hargaJual: product.harga_jual || 0,
        qty: 1,
        // Price is editable only if:
        // 1. Price is NOT locked AND
        // 2. Either no price exists OR price is 0
        isPriceEditable: !isPriceLocked && !hasPrice
      }]);
    }
    setSearchTerm(""); // Clear search after adding
  };

  // Update quantity
  const handleUpdateQuantity = (kode: string, qty: number) => {
    if (qty <= 0) {
      handleRemoveFromCart(kode);
      return;
    }

    setCart(cart.map(item =>
      item.kode === kode
        ? { ...item, qty }
        : item
    ));
  };

  // Update price manually
  const handleUpdatePrice = (kode: string, price: number) => {
    setCart(cart.map(item =>
      item.kode === kode
        ? { ...item, hargaJual: price }
        : item
    ));
  };

  // Update manual total for item
  const handleUpdateManualTotal = (kode: string, total: number) => {
    setCart(cart.map(item =>
      item.kode === kode
        ? { ...item, manualTotal: total > 0 ? total : undefined }
        : item
    ));
  };

  // Clear manual total for item
  const handleClearManualTotal = (kode: string) => {
    setCart(cart.map(item =>
      item.kode === kode
        ? { ...item, manualTotal: undefined }
        : item
    ));
  };

  // Set all items to manual total mode
  const handleSetAllManual = () => {
    setCart(cart.map(item => ({
      ...item,
      manualTotal: item.hargaJual * item.qty
    })));
  };

  // Clear all manual totals
  const handleClearAllManual = () => {
    setCart(cart.map(item => ({
      ...item,
      manualTotal: undefined
    })));
  };

  // Remove from cart
  const handleRemoveFromCart = (kode: string) => {
    setCart(cart.filter(item => item.kode !== kode));
  };

  // Open cash drawer
  const handleOpenCashDrawer = async () => {
    let success = false;
    try {
      // Method 1: Try Serial Port Cash Drawer Kick
      const result = await openCashDrawer({
        port: cashDrawerSettings.port,
        baudRate: cashDrawerSettings.baudRate,
        timeout: cashDrawerSettings.timeout,
      });
      if (result && result.success) {
        success = true;
      }
    } catch (error) {
      console.error('Failed to open cash drawer via serial:', error);
    }

    // Method 2: Fallback to Printer Kick using ESC/POS raw command
    if (!success) {
      try {
        console.log('Attempting to kick cash drawer via ESC/POS command...');
        const notaSettings = getNotaSettings();
        const printerName = notaSettings.printer?.notaPrinter;

        if (printerName) {
          await openViaPrinter({ printerName });
          console.log('ESC/POS cash drawer kick command sent successfully.');
        } else {
          console.log('No notaPrinter configured for ESC/POS cash drawer kick.');
        }
      } catch (printError) {
        console.error('Failed to kick cash drawer via ESC/POS:', printError);
      }
    }
  };

  // Complete transaction
  const handleCompleteTransaction = async () => {
    if (cart.length === 0) {
      showErrorNotification('Keranjang belanja kosong!');
      return;
    }

    if (!paymentMethod) {
      showErrorNotification('Pilih metode pembayaran terlebih dahulu!');
      return;
    }

    const isDp = paymentStage === 'dp';
    const amountDue = calculateAmountDue();
    if (isDp) {
      if (!customerName.trim()) {
        showErrorNotification('Nama customer wajib diisi untuk transaksi DP agar bisa dicari saat pelunasan.');
        return;
      }
      if (!(amountDue > 0)) {
        showErrorNotification('Masukkan nominal DP.');
        return;
      }
      if (amountDue >= Math.round(calculateTotal())) {
        showErrorNotification('Nominal DP harus kurang dari total. Untuk pembayaran penuh, pilih Lunas.');
        return;
      }
    }

    // Find selected payment type
    const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
    const isTunai = selectedPaymentType?.type === 'Tunai';

    // Jika pembayaran tunai, pastikan uang diterima mencukupi
    if (isTunai) {
      const total = amountDue;
      const received = parseCurrencyInput(cashReceived || '0');
      if (isNaN(received) || received <= 0) {
        showErrorNotification('Masukkan jumlah uang tunai yang diterima.');
        return;
      }
      if (received < total) {
        const shortage = total - received;
        showErrorNotification(`Uang diterima kurang: ${formatCurrency(shortage)}`);
        return;
      }
    }

    // Check if all items have valid totals (either price*qty or manual total)
    const itemsWithoutValidTotal = cart.filter(item => {
      const calculatedTotal = item.hargaJual * item.qty;
      const manualTotal = item.manualTotal;
      return (!manualTotal || manualTotal <= 0) && (!item.hargaJual || item.hargaJual <= 0 || calculatedTotal <= 0);
    });

    if (itemsWithoutValidTotal.length > 0) {
      showErrorNotification(`Harap masukkan harga atau total yang valid untuk: ${itemsWithoutValidTotal.map(item => item.nama).join(', ')}`);
      return;
    }

    const subtotal = calculateSubtotal();
    const discount = calculateDiscount();
    const ppn = calculatePPN();
    const total = calculateTotal();

    // Declare transactionCode here so it's accessible throughout the function
    let transactionCode: string | null = null;
    let isSavingTransaction = true; // ✅ Flag untuk tracking status

    // Open cash drawer when completing transaction ONLY if print nota is not enabled.
    // If print nota is enabled, the drawer will be opened when they click print on the print overlay.
    if (!printNotaAfterPayment) {
      try {
        await handleOpenCashDrawer();
      } catch (error) {
        console.error('Failed to open cash drawer:', error);
        // Continue with transaction even if cash drawer fails
      }
    }

    // Get payment method name for display
    const paymentMethodName = selectedPaymentType
      ? selectedPaymentType.payment_method
      : paymentMethod;

    // Save transaction to database
    try {
      // Build item description
      const itemsDescription = cart.map(item =>
        `${item.nama} (${item.qty}x @ ${formatCurrency(item.hargaJual)})`
      ).join(', ');

      // Prepare transaction data
      const transactionData = {
        transaction_type: 'income' as const,
        // time removed as column does not exist in database
        description: `${isDp ? 'DP ' : ''}Penjualan Kasir: ${customerName ? `[${customerName}] ` : ''}${itemsDescription}`,
        amount: amountDue,
        currency: 'IDR',
        payment_method: paymentMethodName,
        transaction_date: new Date().toISOString().split('T')[0],
        status: 'completed' as const,
        priority: 'normal' as const,
        notes: JSON.stringify({
          customer_name: customerName || 'Guest',
          items: cart.map(item => ({
            kode: item.kode,
            nama: item.nama,
            qty: item.qty,
            harga: item.hargaJual,
            total: item.manualTotal ?? (item.hargaJual * item.qty)
          })),
          subtotal: subtotal,
          discount: discount,
          ppn: ppn,
          total: total,
          payment_stage: isDp ? 'dp' : 'lunas',
          amount_paid: amountDue,
          sisa_tagihan: isDp ? Math.round(total) - amountDue : 0,
          payment_type: selectedPaymentType?.type,
          cash_received: isTunai ? parseCurrencyInput(cashReceived) : amountDue,
          change: isTunai ? parseCurrencyInput(cashReceived) - amountDue : 0,
          shift_id: activeShift?.id || null
        })
      };

      const result = await createTransaction(transactionData);

      if (!result) {
        throw new Error('Gagal menyimpan transaksi ke database');
      }

      console.log('✅ Transaction saved successfully:', result);

    } catch (error) {
      console.error('❌ Error saving transaction to transaction_master:', error);
      showErrorNotification(`Gagal menyimpan transaksi utama. Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      isSavingTransaction = false;
      return; // ✅ Stop execution jika transaction master gagal
    }

    // Save to cashier_transaction table and get transaction code from backend
    try {
      const cashierTransactionData = {
        customer_name: customerName || 'Guest',
        // transaction_code removed - let backend generate it
        products: cart.map(item => ({
          id: item.kode,
          name: item.nama,
          category: resolveCartItemCategory(item),
          quantity: Math.round(item.qty),
          price: Math.round(item.hargaJual),
          subtotal: Math.round(item.manualTotal ?? (item.hargaJual * item.qty))
        })),
        // sub_total = uang yang benar-benar diterima sekarang (nominal DP untuk transaksi DP),
        // sehingga kas shift & rekap per metode bayar tetap benar
        sub_total: Math.round(amountDue),
        uang_diterima: Math.round(isTunai ? parseCurrencyInput(cashReceived) : amountDue),
        uang_kembalian: Math.round(isTunai ? parseCurrencyInput(cashReceived) - amountDue : 0),
        payment_stage: isDp ? 'dp' as const : 'lunas' as const,
        total_tagihan: Math.round(total),
        sisa_tagihan: isDp ? Math.round(total) - Math.round(amountDue) : 0,
        ppn: Math.round(ppn),
        discount: Math.round(discount),
        payment_method: paymentMethodName,
        receipt_printed: printNotaAfterPayment,
        shift_id: activeShift?.id || undefined
        // created_by removed - field is nullable UUID in database
      };

      const cashierResult = await cashierTransactionElectronService.saveCashierTransaction(cashierTransactionData);

      if (!cashierResult || !cashierResult.transaction_code) {
        console.error('❌ Failed to save cashier transaction or get transaction code');
        showErrorNotification('Gagal menyimpan transaksi kasir. Silakan hubungi administrator.');
        isSavingTransaction = false;
        return; // ✅ Stop execution - don't proceed without transaction code
      }

      // Store the transaction code from backend
      transactionCode = cashierResult.transaction_code;
      console.log('✅ Transaction saved with code:', transactionCode);

    } catch (cashierError) {
      console.error('❌ Error saving cashier transaction:', cashierError);
      showErrorNotification(`Gagal menyimpan transaksi kasir. Error: ${cashierError instanceof Error ? cashierError.message : 'Unknown error'}`);
      isSavingTransaction = false;
      return; // ✅ Stop execution on error
    }

    // Reduce material stock for sold items
    // ✅ IMPROVED: Better error handling untuk inventory
    try {
      // Convert cart items to order items format for reduceMaterialStock
      const orderItems = cart.map(item => ({
        item_name: item.nama,  // Product name
        quantity: item.qty,
        bahan: null,
        panjang: null,
        lebar: null,
        finishing: null,
        sub_total: item.manualTotal ?? (item.hargaJual * item.qty)
      }));

      console.log('🛒 Reducing inventory stock for cashier transaction:', orderItems);
      await reduceMaterialStock(orderItems);
      console.log('✅ Inventory stock reduced successfully for cashier transaction');
    } catch (stockError) {
      console.error('⚠️ Warning: Error reducing inventory stock:', stockError);
      // ✅ IMPROVED: Show warning but don't block transaction
      showErrorNotification(`⚠️ Transaksi tersimpan TAPI inventori mungkin tidak berkurang. Error: ${stockError instanceof Error ? stockError.message : 'Unknown error'}`);
      // Continue to show summary since transaction was already saved
    }

    // Build transaction summary
    let summary = `Transaksi Berhasil!\n\n`;
    summary += `Subtotal: ${formatCurrency(subtotal)}\n`;
    if (discount > 0) {
      summary += `Diskon: -${formatCurrency(discount)}\n`;
    }
    if (includePPN) {
      summary += `PPN (11%): +${formatCurrency(ppn)}\n`;
    }
    summary += `Total: ${formatCurrency(total)}\n`;
    if (isDp) {
      summary += `DP: ${formatCurrency(amountDue)}\n`;
      summary += `Sisa Tagihan: ${formatCurrency(Math.round(total) - amountDue)}\n`;
    }
    summary += `Metode Pembayaran: ${paymentMethodName}\n`;

    if (isTunai && cashReceived) {
      const received = parseCurrencyInput(cashReceived);
      const change = received - amountDue;
      summary += `Uang Diterima: ${formatCurrency(received)}\n`;
      summary += `Kembalian: ${formatCurrency(change)}\n`;
    }

    summary += `\nTerima kasih!`;

    // Show success notification instead of alert
    showSuccessNotification(summary);

    // Refresh transactions list
    refetchTransactions();

    // If print nota checkbox is checked AND we have transaction code, prepare data and open print overlay
    if (printNotaAfterPayment && transactionCode) {
      // Save cart data before resetting
      const cartSnapshot = [...cart];

      const transactionData = {
        orderNumber: transactionCode,           // ✅ Use backend code
        customerName: customerName || 'Guest',
        totalAmount: total,
        subtotal: subtotal,
        discount: discount, // Discount in rupiah
        ppn: ppn, // PPN in rupiah
        desain: 0,
        biayaLainnya: 0,
        downPayment: isDp ? amountDue : total, // Full payment in cashier (or DP amount)
        pelunasan: 0,
        paymentStage: isDp ? 'dp' : 'lunas',
        amountPaidNow: amountDue,
        remaining: isDp ? Math.round(total) - amountDue : 0,
        taxChecked: includePPN,
        paymentType: paymentMethod,
        paymentMethod: paymentMethodName,
        cashier: cashierName, // Auto-filled from logged-in user
        cashReceived: isTunai ? parseCurrencyInput(cashReceived) : amountDue,
        transactionId: transactionCode,         // ✅ Use backend code
        estimasi: new Date().toISOString().split('T')[0],
        estimasiWaktu: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
        komputer: '',
        desainer: '',
        cartSnapshot, // Save cart for print overlay
      };

      setLastTransactionData(transactionData);
      setShowPrintOverlay(true);
    } else {
      // If print nota is unchecked, trigger cash drawer via printer kick (ESC/POS raw command)
      try {
        const notaSettingsFull = getNotaSettings();
        const printer = notaSettingsFull.printer?.notaPrinter;
        await openViaPrinter({ printerName: printer || '' });
        console.log('✅ Sent ESC/POS cash drawer kick command to printer');
      } catch (err) {
        console.error('Failed to trigger cash drawer via printer kick', err);
      }
    }

    // Reset cart and payment method
    setCart([]);
    setCustomerName('');
    setPaymentMethod('');
    setCashReceived('');
    setPaymentStage('lunas');
    setDpAmount('');
    setDiscountValue('0');
    setIncludePPN(false);
  };

  // Clear cart
  const handleClearCart = () => {
    setCart([]);
    setCustomerName('');
    setPaymentMethod("");
    setPaymentStage('lunas');
    setDpAmount('');
    setDiscountValue('0');
    setIncludePPN(false);
    setCashReceived('');
  };

  // Handle Tagihan Payment Complete
  const handleTagihanPaymentComplete = async (orderData: any, cashReceivedAmount: number) => {
    // Determine change amount
    const changeAmount = orderData._change_amount || 0;

    // Attempt to open cash drawer since this is a cash payment
    try {
      await handleOpenCashDrawer();
    } catch (error) {
      console.error('Failed to open cash drawer:', error);
    }

    // Show success notification with change amount
    showSuccessNotification(`Pembayaran Order Berhasil!\nKembalian: Rp ${new Intl.NumberFormat('id-ID').format(changeAmount)}`);
  };

  // Pelunasan DP selesai disimpan oleh PelunasanDpModal
  const handlePelunasanDpComplete = async ({ printData, printNota, isTunai, change }: PelunasanDpResult) => {
    refetchTransactions();
    showSuccessNotification(`Pelunasan Berhasil!\nKembalian: ${formatCurrency(change)}`);

    if (printNota) {
      // Laci kas dibuka saat nota dicetak (onPrint PrintOverlay)
      setLastTransactionData(printData);
      setShowPrintOverlay(true);
    } else if (isTunai) {
      try {
        await handleOpenCashDrawer();
      } catch (error) {
        console.error('Failed to open cash drawer:', error);
      }
    }
  };

  // ── Hold Transaction handlers ──────────────────────────────────────────────

  const handleHoldTransaction = () => {
    if (cart.length === 0) return;

    const existing = loadHeldTransactions();
    const holdNumber = existing.length + 1;

    const subtotal = cart.reduce((s, item) => s + (item.manualTotal ?? (item.hargaJual * item.qty)), 0);

    const held: HeldTransaction = {
      id: Date.now().toString(),
      label: `Hold ${holdNumber}`,
      customerName,
      cart: cart.map(item => ({ ...item })),
      paymentMethod,
      discountType,
      discountValue,
      includePPN,
      total: subtotal,
      heldAt: new Date().toISOString(),
    };

    const updated = [...existing, held];
    saveHeldTransactions(updated);
    setHeldTransactions(updated);

    // Clear current cart so user can start a new transaction
    setCart([]);
    setCustomerName('');
    setPaymentMethod('');
    setCashReceived('');
    setDiscountValue('0');
    setIncludePPN(false);
    setSelectedProducts({});
    setSelectedCategories({});

    showSuccessNotification(`Transaksi di-hold sebagai "${held.label}". Keranjang direset.`);
  };

  const handleRestoreHeld = (held: HeldTransaction) => {
    // Restore cart and session state
    setCart(held.cart);
    setCustomerName(held.customerName || '');
    setPaymentMethod(held.paymentMethod || '');
    setDiscountType(held.discountType || 'percent');
    setDiscountValue(held.discountValue || '0');
    setIncludePPN(held.includePPN || false);
    setCashReceived('');

    // Remove from held list
    const updated = heldTransactions.filter(h => h.id !== held.id);
    saveHeldTransactions(updated);
    setHeldTransactions(updated);

    showSuccessNotification(`Transaksi "${held.label}" dimuat kembali ke keranjang.`);
  };

  const handleDeleteHeld = (id: string) => {
    const updated = heldTransactions.filter(h => h.id !== id);
    saveHeldTransactions(updated);
    setHeldTransactions(updated);
  };

  const handleClickCloseShift = async () => {
    await fetchActiveShift();
    setIsCloseShiftModalOpen(true);
  };

  return (
    <div className={`h-screen bg-gray-50 p-6 flex flex-col overflow-hidden transition-all duration-100 ${isFlashing ? 'bg-red-100' : ''
      }`}>
      {/* Error Notification */}
      {showError && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 animate-in slide-in-from-top duration-300">
          <Alert className="bg-red-50 border-red-500 border-2 shadow-lg max-w-md">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <AlertDescription className="text-red-800 font-medium whitespace-pre-line">
              {errorMessage}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* Success Notification */}
      {showSuccess && (
        <>
          {/* Transparent click-outside overlay to dismiss the notification instantly */}
          <div
            className="fixed inset-0 z-40 bg-transparent cursor-default"
            onClick={() => {
              setShowSuccess(false);
              setSuccessMessage('');
            }}
          />
          <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 animate-in slide-in-from-top duration-300 pointer-events-auto">
            <Alert className="bg-green-50 border-green-500 border-2 shadow-lg max-w-md">
              <AlertCircle className="h-5 w-5 text-green-600" />
              <AlertDescription className="text-green-800 font-medium whitespace-pre-line">
                {successMessage}
              </AlertDescription>
            </Alert>
          </div>
        </>
      )}

      <div className="max-w-7xl mx-auto w-full flex flex-col h-full gap-2">
        <header className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900">Kasir</h1>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Kasir:</span>
              <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                {cashierName}
              </span>
              {activeShift && (
                <>
                  {/* Hold Transaction button */}
                  <Button
                    onClick={handleHoldTransaction}
                    variant="outline"
                    size="sm"
                    disabled={cart.length === 0}
                    className="ml-2 text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100 disabled:opacity-40"
                    title={cart.length === 0 ? 'Tambahkan item ke keranjang dulu' : 'Hold transaksi'}
                  >
                    <Pause className="w-4 h-4 mr-1" />
                    Hold
                  </Button>
                  {/* View held transactions */}
                  {heldTransactions.length > 0 && (
                    <Button
                      onClick={() => setIsHoldPanelOpen(true)}
                      variant="outline"
                      size="sm"
                      className="text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100 relative"
                    >
                      <PlayCircle className="w-4 h-4 mr-1" />
                      Held ({heldTransactions.length})
                    </Button>
                  )}
                  <Button
                    onClick={() => setIsBayarTagihanOpen(true)}
                    variant="outline"
                    size="sm"
                    className="ml-2 text-blue-700 bg-blue-50 border-blue-200 hover:bg-blue-100"
                  >
                    <Receipt className="w-4 h-4 mr-1" />
                    Bayar Tagihan
                  </Button>
                  <Button
                    onClick={() => setIsPelunasanDpOpen(true)}
                    variant="outline"
                    size="sm"
                    className="ml-2 text-purple-700 bg-purple-50 border-purple-200 hover:bg-purple-100"
                  >
                    <Receipt className="w-4 h-4 mr-1" />
                    Pelunasan DP
                  </Button>
                   <Button
                     onClick={handleClickCloseShift}
                     variant="outline"
                     size="sm"
                     className="ml-2 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
                     disabled={shiftLoading}
                   >
                     <Power className="w-4 h-4 mr-1" />
                     {shiftLoading ? 'Memuat...' : 'Tutup Kasir'}
                   </Button>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Recent Transactions Modal - REMOVED: Moved to Finance page */}

        {/* Total - Full Width */}
        <Card className="bg-blue-50 border-blue-200 flex-shrink-0">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center justify-end gap-4">
              <div className="flex flex-col items-end gap-1">
                <div className="flex items-baseline gap-3">
                  <p className="text-sm text-gray-600">Subtotal:</p>
                  <p className="text-lg font-semibold text-gray-700">
                    {formatCurrency(calculateSubtotal())}
                  </p>
                </div>
                {calculateDiscount() > 0 && (
                  <div className="flex items-baseline gap-3">
                    <p className="text-sm text-gray-600">Diskon:</p>
                    <p className="text-lg font-semibold text-red-600">
                      - {formatCurrency(calculateDiscount())}
                    </p>
                  </div>
                )}
                {includePPN && (
                  <div className="flex items-baseline gap-3">
                    <p className="text-sm text-gray-600">PPN (11%):</p>
                    <p className="text-lg font-semibold text-green-600">
                      + {formatCurrency(calculatePPN())}
                    </p>
                  </div>
                )}
                <div className="flex items-baseline gap-3 mt-1 pt-1 border-t border-blue-300">
                  <p className="text-lg font-medium">Total:</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {formatCurrency(calculateTotal())}
                  </p>
                  {cart.some(item => item.manualTotal !== undefined) && (
                    <span className="text-xs bg-orange-100 text-orange-700 px-2 py-1 rounded">
                      Manual Total
                    </span>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 flex-1 overflow-hidden min-h-0">
          {/* Left Side - Product Search & List */}
          <div className="h-full overflow-y-auto">
            <Card className="h-full flex flex-col">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm">
                    <Search className="w-4 h-4" />
                    {viewMode === 'products' ? 'Cari Produk' : 'Pilih Kategori'}
                  </CardTitle>
                  <div className="flex gap-1">
                    <Button
                      variant={viewMode === 'products' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setViewMode('products')}
                      className="h-7 px-2 text-xs"
                    >
                      <Package className="w-3 h-3 mr-1" />
                      Produk
                    </Button>
                    <Button
                      variant={viewMode === 'categories' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setViewMode('categories')}
                      className="h-7 px-2 text-xs"
                    >
                      <Grid3x3 className="w-3 h-3 mr-1" />
                      Kategori
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col overflow-hidden">
                {viewMode === 'products' ? (
                  <>
                    <Input
                      type="text"
                      placeholder="Ketik nama atau kode produk..."
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value);
                        setFocusedProductIndex(-1); // reset when typing
                      }}
                      onKeyDown={handleSearchKeyDown}
                      ref={searchInputRef}
                      className="w-full text-sm mb-4 mt-2 flex-shrink-0"
                      autoFocus
                    />

                    {/* Product List */}
                    <div className="flex-1 flex flex-col min-h-0">
                      <p className="text-sm font-medium text-gray-700 mb-2 flex-shrink-0">
                        {searchTerm ? 'Hasil Pencarian' : 'Semua Produk'}
                      </p>
                      <div className="flex-1 space-y-2 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 min-h-0">
                        {isLoading ? (
                          <p className="text-gray-500 text-sm">Memuat produk...</p>
                        ) : filteredProducts.length === 0 ? (
                          <p className="text-gray-500 text-sm">Produk tidak ditemukan</p>
                        ) : (
                          filteredProducts.map((product, index) => {
                            const hasPrice = product.hargaJual && product.hargaJual > 0;
                            const isPriceLocked = product.kunci_harga === true;
                            const currentQty = productQuantities[product.kode] !== undefined ? productQuantities[product.kode] : 1;
                            const currentPricePerUnit = productPrices[product.kode] !== undefined ? productPrices[product.kode] : product.hargaJual || 0;
                            const currentTotalPrice = currentPricePerUnit * currentQty;
                            const isSelected = selectedProducts[product.kode] || false;

                            return (
                              <div
                                key={product.kode}
                                className={`flex items-center gap-3 p-2 rounded-lg ${focusedProductIndex === index
                                  ? 'bg-blue-100 ring-2 ring-blue-500'
                                  : 'bg-gray-50 hover:bg-gray-100'
                                  }`}
                              >
                                {/* Checkbox */}
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  className="w-4 h-4 rounded border-gray-300"
                                  onChange={(e) => {
                                    setSelectedProducts(prev => ({
                                      ...prev,
                                      [product.kode]: e.target.checked
                                    }));
                                    // Initialize price when selected
                                    if (e.target.checked) {
                                      if (productPrices[product.kode] === undefined) {
                                        setProductPrices(prev => ({
                                          ...prev,
                                          [product.kode]: product.hargaJual || 0
                                        }));
                                      }
                                      // Clear search when checkbox is checked
                                      setSearchTerm('');
                                    }
                                  }}
                                />

                                {/* Nama Produk */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm truncate">{product.nama}</p>
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    {hasPrice ? (
                                      <span className="font-semibold text-blue-600">
                                        {formatCurrency(product.hargaJual)}
                                        {isPriceLocked && (
                                          <span className="text-blue-600 ml-1">*</span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="text-orange-600">Harga belum diset</span>
                                    )}
                                  </div>
                                </div>

                                {/* Controls - hanya muncul jika checkbox dicentang */}
                                {isSelected ? (
                                  <>
                                    {/* Quantity Controls */}
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-6 w-6 bg-white"
                                      onClick={() => {
                                        const newQty = Math.max(1, currentQty - 1);
                                        setProductQuantities(prev => ({
                                          ...prev,
                                          [product.kode]: newQty
                                        }));
                                      }}
                                    >
                                      <Minus className="w-3 h-3" />
                                    </Button>

                                    <input
                                      type="text"
                                      ref={(el) => {
                                        if (qtyInputRefs.current) {
                                          qtyInputRefs.current[product.kode] = el;
                                        }
                                      }}
                                      value={currentQty === 0 ? '' : currentQty}
                                      placeholder="1"
                                      className="w-16 h-7 text-center text-sm border rounded-md px-2"
                                      onChange={(e) => {
                                        const value = e.target.value;
                                        // Allow empty string
                                        if (value === '') {
                                          setProductQuantities(prev => ({
                                            ...prev,
                                            [product.kode]: 0
                                          }));
                                          // Don't reset price when quantity is 0
                                        } else {
                                          // Only allow numbers
                                          const numericValue = value.replace(/\D/g, '');
                                          if (numericValue !== '') {
                                            const qty = parseInt(numericValue);
                                            setProductQuantities(prev => ({
                                              ...prev,
                                              [product.kode]: qty
                                            }));
                                          }
                                        }
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleQuickAddToCart(product, currentQty, currentPricePerUnit);
                                        }
                                      }}
                                      onBlur={() => {
                                        // Set to 1 if empty when user leaves the field
                                        if (!currentQty || currentQty === 0) {
                                          setProductQuantities(prev => ({
                                            ...prev,
                                            [product.kode]: 1
                                          }));
                                        }
                                      }}
                                    />

                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-6 w-6 bg-white"
                                      onClick={() => {
                                        const newQty = currentQty + 1;
                                        setProductQuantities(prev => ({
                                          ...prev,
                                          [product.kode]: newQty
                                        }));
                                      }}
                                    >
                                      <Plus className="w-3 h-3" />
                                    </Button>

                                    {/* Input Harga */}
                                    <div className="relative w-28 bg-white">
                                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                        Rp
                                      </span>
                                      <Input
                                        type="text"
                                        value={currentTotalPrice === 0 ? '' : currentTotalPrice.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                                        className="w-28 h-7 pl-7 pr-2 text-right text-sm"
                                        placeholder="0"
                                        onChange={(e) => {
                                          // Remove non-numeric characters except digits
                                          const numericValue = e.target.value.replace(/\D/g, '');

                                          // Allow empty input
                                          if (numericValue === '') {
                                            setProductPrices(prev => ({
                                              ...prev,
                                              [product.kode]: 0
                                            }));
                                            return;
                                          }

                                          const totalPrice = parseInt(numericValue);
                                          // Calculate price per unit from total
                                          // Use quantity 1 as default if current quantity is 0 to allow price input
                                          const qtyForCalculation = currentQty > 0 ? currentQty : 1;
                                          const pricePerUnit = Math.round(totalPrice / qtyForCalculation);
                                          setProductPrices(prev => ({
                                            ...prev,
                                            [product.kode]: pricePerUnit
                                          }));
                                        }}
                                      />
                                    </div>

                                    {/* Tombol Tambah ke Keranjang */}
                                    <Button
                                      size="sm"
                                      className="h-7 px-2 bg-blue-700 hover:bg-blue-800 text-white"
                                      onClick={() => {
                                        handleQuickAddToCart(product, currentQty, currentPricePerUnit);
                                      }}
                                    >
                                      <ArrowRight className="w-4 h-4" />
                                    </Button>
                                  </>
                                ) : null}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                ) : (
                  /* Category View */
                  <div className="flex-1 flex flex-col min-h-0 mt-2">
                    <Input
                      type="text"
                      placeholder="Cari kategori..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full text-sm mb-4 flex-shrink-0"
                    />

                    <p className="text-sm font-medium text-gray-700 mb-2 flex-shrink-0">
                      {searchTerm ? 'Hasil Pencarian' : 'Semua Kategori'}
                    </p>

                    <div className="flex-1 space-y-2 overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 min-h-0">
                      {isCategoriesLoading ? (
                        <p className="text-gray-500 text-sm">Memuat kategori...</p>
                      ) : categories.filter((cat: any) =>
                        cat.category_name && cat.category_name.toLowerCase().includes(searchTerm.toLowerCase())
                      ).length === 0 ? (
                        <p className="text-gray-500 text-sm">Kategori tidak ditemukan</p>
                      ) : (
                        categories
                          .filter((cat: any) => cat.category_name && cat.category_name.toLowerCase().includes(searchTerm.toLowerCase()))
                          .sort((a: any, b: any) => {
                            const aSelected = selectedCategories[a.id] || false;
                            const bSelected = selectedCategories[b.id] || false;
                            if (aSelected && !bSelected) return -1;
                            if (!aSelected && bSelected) return 1;
                            return 0;
                          })
                          .map((category: any) => {
                            const isSelected = selectedCategories[category.id] || false;
                            const currentQty = categoryQuantities[category.id] !== undefined ? categoryQuantities[category.id] : 1;
                            const currentPricePerUnit = parseCurrencyInput(categoryPrices[category.id] || '0');
                            const currentTotalPrice = currentPricePerUnit * currentQty;

                            return (
                              <div
                                key={category.id}
                                className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg hover:bg-gray-100"
                              >
                                {/* Checkbox */}
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  className="w-4 h-4 rounded border-gray-300"
                                  onChange={(e) => {
                                    setSelectedCategories(prev => ({
                                      ...prev,
                                      [category.id]: e.target.checked
                                    }));
                                    // Clear search when checkbox is checked
                                    if (e.target.checked) {
                                      setSearchTerm('');
                                    }
                                  }}
                                />

                                {/* Nama Kategori */}
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium text-sm truncate">{category.category_name}</p>
                                  <div className="flex items-center gap-1 text-xs text-gray-500">
                                    <span>Kode: {category.code}</span>
                                    {category.group_name && (
                                      <>
                                        <span>•</span>
                                        <span>{category.group_name}</span>
                                      </>
                                    )}
                                  </div>
                                </div>

                                {/* Controls - hanya muncul jika checkbox dicentang */}
                                {isSelected ? (
                                  <>
                                    {/* Price Input */}
                                    <div className="relative">
                                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs bg-w text-gray-500 pointer-events-none">
                                        Rp
                                      </span>
                                      <Input
                                        type="text"
                                        value={currentPricePerUnit.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
                                        className="w-28 h-7 pl-7 pr-2 text-right text-sm bg-white"
                                        placeholder="0"
                                        onChange={(e) => {
                                          // Remove dots for calculation
                                          const numericValue = e.target.value.replace(/\D/g, '');
                                          const price = parseInt(numericValue) || 0;
                                          setCategoryPrices(prev => ({
                                            ...prev,
                                            [category.id]: formatCurrencyInput(price)
                                          }));
                                        }}
                                      />
                                    </div>

                                    {/* Tombol Tambah */}
                                    <Button
                                      variant="outline"
                                      size="icon"
                                      className="h-7 w-8 bg-blue-700 hover:bg-blue-800 text-white flex-shrink-0"
                                      onClick={() => {
                                        const price = parseCurrencyInput(categoryPrices[category.id] || '0');

                                        if (price <= 0) {
                                          showErrorNotification('Masukkan harga yang valid');
                                          return;
                                        }

                                        const existingItem = cart.find(item => item.kode === category.code);

                                        if (existingItem) {
                                          setCart(cart.map(item =>
                                            item.kode === category.code
                                              ? { ...item, qty: item.qty + 1, hargaJual: price }
                                              : item
                                          ));
                                        } else {
                                          setCart([...cart, {
                                            kode: category.code,
                                            nama: category.category_name,
                                            hargaJual: price,
                                            qty: 1,
                                            isPriceEditable: false
                                          }]);
                                        }

                                        // Reset state setelah ditambahkan
                                        setSelectedCategories(prev => ({
                                          ...prev,
                                          [category.id]: false
                                        }));
                                        setCategoryPrices(prev => ({
                                          ...prev,
                                          [category.id]: ''
                                        }));
                                        setCategoryQuantities(prev => ({
                                          ...prev,
                                          [category.id]: 1
                                        }));
                                      }}
                                      disabled={currentTotalPrice <= 0}
                                    >
                                      <ArrowRight className="w-4 h-4" />
                                    </Button>
                                  </>
                                ) : null}
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Side - Cart & Payment */}
          <div className="h-full flex flex-col gap-2 overflow-hidden min-h-0">
            {/* Cart */}
            <Card className="flex-1 flex flex-col overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <ShoppingCart className="w-4 h-4" />
                  Keranjang ({cart.length})
                </CardTitle>
                {cart.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={handleClearCart}
                  >
                    Kosongkan
                  </Button>
                )}
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto">
                <div className="space-y-2">
                  {cart.length === 0 ? (
                    <p className="text-center text-gray-500 py-8 text-sm">
                      Keranjang kosong
                    </p>
                  ) : (
                    cart.map((item) => (
                      <div
                        key={item.kode}
                        className={`flex items-center gap-3 p-3 rounded-lg ${item.isPriceEditable && (!item.hargaJual || item.hargaJual <= 0)
                          ? 'bg-yellow-50 border border-yellow-300'
                          : 'bg-gray-50'
                          }`}
                      >
                        {/* Nama Produk */}
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.nama}</p>
                          <p className="text-xs text-gray-500">
                            {item.qty}x @ {formatCurrency(item.hargaJual)}
                          </p>
                        </div>

                        {/* Total Harga */}
                        <div className="min-w-[120px] text-right">
                          <p className="font-semibold text-sm">
                            {formatCurrency(item.manualTotal ?? (item.hargaJual * item.qty))}
                          </p>
                        </div>

                        {/* Tombol Hapus */}
                        <Button
                          variant="destructive"
                          size="icon"
                          className="h-6 w-6 text-red-600 bg-transparent hover:bg-red-100"
                          onClick={() => handleRemoveFromCart(item.kode)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Payment Section - placed under Cart */}
            <Card className="flex-shrink-0">
              <CardContent className="pt-4">
                <div className="flex flex-col gap-3">
                  {/* Diskon dan PPN */}
                  <div className="mb-3">
                    <p className="text-sm font-medium mb-1">
                      {paymentStage === 'dp' ? 'Nama Customer (Wajib untuk DP)' : 'Nama Customer (Opsional)'}
                    </p>
                    <Input
                      type="text"
                      placeholder="Nama Customer (Default: Guest)"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="h-10 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <p className="text-sm font-medium mb-1">Diskon</p>
                      <div className="flex gap-2">
                        <Select value={discountType} onValueChange={(value: 'percent' | 'nominal') => setDiscountType(value)}>
                          <SelectTrigger className="w-24 h-10 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="percent">%</SelectItem>
                            <SelectItem value="nominal">Rp</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          placeholder="0"
                          value={discountValue}
                          onChange={(e) => setDiscountValue(e.target.value)}
                          className="h-10 text-sm flex-1"
                          min="0"
                        />
                      </div>
                    </div>

                    <div className="flex items-end">
                      <label className="flex items-center gap-2 cursor-pointer h-10">
                        <input
                          type="checkbox"
                          checked={includePPN}
                          onChange={(e) => setIncludePPN(e.target.checked)}
                          className="w-4 h-4 rounded border-gray-300"
                        />
                        <span className="text-sm font-medium">Termasuk PPN 11%</span>
                      </label>
                    </div>
                  </div>

                  {/* Jenis Pembayaran: Lunas / DP */}
                  <div>
                    <p className="text-sm font-medium mb-1">Jenis Pembayaran</p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant={paymentStage === 'lunas' ? 'default' : 'outline'}
                        className="h-9 text-sm"
                        onClick={() => {
                          setPaymentStage('lunas');
                          setDpAmount('');
                        }}
                      >
                        Lunas
                      </Button>
                      <Button
                        type="button"
                        variant={paymentStage === 'dp' ? 'default' : 'outline'}
                        className="h-9 text-sm"
                        onClick={() => setPaymentStage('dp')}
                      >
                        DP (Uang Muka)
                      </Button>
                    </div>
                    {paymentStage === 'dp' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end mt-2">
                        <div>
                          <p className="text-sm font-medium mb-1">Nominal DP</p>
                          <Input
                            type="text"
                            placeholder="0"
                            value={dpAmount}
                            onChange={(e) => setDpAmount(formatCurrencyInput(parseCurrencyInput(e.target.value)))}
                            className="h-10 text-sm"
                          />
                        </div>
                        <div className="text-sm text-gray-600 pb-2">
                          Sisa tagihan:{' '}
                          <span className="font-semibold text-gray-900">
                            {formatCurrency(Math.max(0, Math.round(calculateTotal()) - calculateAmountDue()))}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                    <div>
                      <p className="text-sm font-medium mb-1">Metode Pembayaran</p>
                      <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                        <SelectTrigger className="w-full h-10 text-sm">
                          <SelectValue placeholder="Metode Pembayaran" />
                        </SelectTrigger>
                        <SelectContent>
                          {isLoadingPaymentTypes ? (
                            <SelectItem value="loading" disabled>Loading...</SelectItem>
                          ) : activePaymentTypes.length > 0 ? (
                            activePaymentTypes.map((paymentType: any) => (
                              <SelectItem
                                key={paymentType.id}
                                value={paymentType.id}
                                data-type={paymentType.type}
                              >
                                {paymentType.payment_method}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="cash">Tunai (Cash)</SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <p className="text-sm font-medium mb-1">
                        {(() => {
                          if (!paymentMethod) return 'Jumlah Pembayaran';
                          const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
                          return selectedPaymentType?.type === 'Tunai' ? 'Uang Diterima' : 'Jumlah Pembayaran';
                        })()}
                      </p>
                      <Input
                        type="text"
                        placeholder="0"
                        value={cashReceived}
                        onChange={(e) => {
                          // Only allow changes for Tunai payment method
                          const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
                          const isTunai = selectedPaymentType?.type === 'Tunai';
                          if (isTunai) {
                            const inputValue = e.target.value;
                            const numValue = parseCurrencyInput(inputValue);
                            setCashReceived(formatCurrencyInput(numValue));
                          }
                        }}
                        className="h-10 text-sm"
                        readOnly={(() => {
                          const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
                          return selectedPaymentType?.type !== 'Tunai';
                        })()}
                        ref={uangDiterimaRef}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleCompleteTransaction();
                          } else if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            presetRefs.current[0]?.focus();
                          }
                        }}
                      />
                    </div>
                  </div>

                  {(() => {
                    // Find selected payment type
                    const selectedPaymentType = activePaymentTypes.find((pt: any) => pt.id === paymentMethod);
                    const isTunai = selectedPaymentType?.type === 'Tunai';

                    if (!isTunai) return null;

                    const presetAmounts = [2000, 5000, 10000, 15000, 20000, 50000, 100000];
                    const total = calculateAmountDue();
                    const received = parseCurrencyInput(cashReceived || '0');
                    const change = received - total;

                    return (
                      <div className="flex flex-col gap-3">
                        {/* Preset Buttons */}
                        <div className="grid grid-cols-4 gap-2 mt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100"
                            ref={(el) => { presetRefs.current[0] = el; }}
                            onClick={() => {
                              setCashReceived(formatCurrencyInput(total));
                              setTimeout(() => handleCompleteTransaction(), 50);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'ArrowRight') presetRefs.current[1]?.focus();
                              if (e.key === 'ArrowDown') presetRefs.current[4]?.focus();
                              if (e.key === 'ArrowUp') uangDiterimaRef.current?.focus();
                              if (e.key === 'Enter') {
                                setCashReceived(formatCurrencyInput(total));
                                setTimeout(() => handleCompleteTransaction(), 50);
                              }
                            }}
                          >
                            Uang Pas
                          </Button>
                          {presetAmounts.map((amount, idx) => {
                            const index = idx + 1; // 0 is 'Uang Pas'
                            return (
                              <Button
                                key={amount}
                                type="button"
                                variant="outline"
                                size="sm"
                                className="text-xs"
                                ref={(el) => { presetRefs.current[index] = el; }}
                                onClick={() => {
                                  setCashReceived(formatCurrencyInput(amount));
                                  setTimeout(() => handleCompleteTransaction(), 50);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'ArrowRight') presetRefs.current[index + 1]?.focus();
                                  if (e.key === 'ArrowLeft') presetRefs.current[index - 1]?.focus();
                                  if (e.key === 'ArrowDown') presetRefs.current[index + 4]?.focus();
                                  if (e.key === 'ArrowUp') {
                                    if (index < 4) uangDiterimaRef.current?.focus();
                                    else presetRefs.current[index - 4]?.focus();
                                  }
                                  if (e.key === 'Enter') {
                                    setCashReceived(formatCurrencyInput(amount));
                                    setTimeout(() => handleCompleteTransaction(), 50);
                                  }
                                }}
                              >
                                {formatCurrency(amount)}
                              </Button>
                            );
                          })}
                        </div>

                        {/* Kembalian / Kurang amount */}
                        {cashReceived && (
                          <div className="text-sm">
                            <div className={change < 0 ? 'text-red-600' : 'text-green-600'}>
                              {change < 0 ? (
                                <>Kurang: {formatCurrency(Math.abs(change))}</>
                              ) : (
                                <>Kembalian: {formatCurrency(change)}</>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="flex items-center justify-end gap-4">
                    {/* Checkbox Cetak Nota */}
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="printNota"
                        checked={printNotaAfterPayment}
                        onCheckedChange={(checked) => setPrintNotaAfterPayment(!!checked)}
                      />
                      <label
                        htmlFor="printNota"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        Cetak Nota
                      </label>
                    </div>

                    <Button
                      onClick={handleCompleteTransaction}
                      className="h-10 px-6 text-sm bg-green-600 hover:bg-green-700 text-white"
                      size="default"
                      disabled={cart.length === 0 || !paymentMethod || !activeShift}
                    >
                      {paymentStage === 'dp' ? 'Bayar DP' : 'Bayar'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Print Overlay */}
      {showPrintOverlay && lastTransactionData && (
        <PrintOverlay
          isOpen={showPrintOverlay}
          onClose={() => {
            setShowPrintOverlay(false);
            setLastTransactionData(null);
          }}
          onPrint={async () => {
            console.log('Print completed, opening cash drawer...');
            try {
              await handleOpenCashDrawer();
            } catch (error) {
              console.error('Failed to open cash drawer on print:', error);
            }
            setShowPrintOverlay(false);
            setLastTransactionData(null);
          }}
          title="Print Nota (Kasir)"
          printType="cashier-nota"
          orderData={lastTransactionData}
          orderList={(lastTransactionData.cartSnapshot || []).map((item: any, index: number) => ({
            id: (index + 1).toString(),
            item: item.nama,
            quantity: item.qty,
            subTotal: item.manualTotal ?? (item.hargaJual * item.qty),
            ukuran: {
              panjang: '',
              lebar: '',
            },
            description: '',
            finishing: '',
          }))}
        />
      )}

      {/* Shift Modals */}
      <OpenShiftModal
        isOpen={!shiftLoading && !activeShift}
        onOpenShift={openShift}
      />

      {activeShift && (
        <CloseShiftModal
          isOpen={isCloseShiftModalOpen}
          shift={activeShift}
          onClose={() => setIsCloseShiftModalOpen(false)}
          onSubmit={async (actual, expected, notes) => {
            const res = await closeShift(actual, expected, notes);
            if (res.success) {
              setIsCloseShiftModalOpen(false);
              showSuccessNotification('Shift berhasil ditutup!');
            }
            return res;
          }}
        />
      )}

      <BayarTagihanModal
        isOpen={isBayarTagihanOpen}
        activeShiftId={activeShift?.id || ''}
        onClose={() => setIsBayarTagihanOpen(false)}
        onPaymentComplete={handleTagihanPaymentComplete}
      />

      <PelunasanDpModal
        isOpen={isPelunasanDpOpen}
        onClose={() => setIsPelunasanDpOpen(false)}
        paymentTypes={activePaymentTypes}
        activeShiftId={activeShift?.id || null}
        cashierName={cashierName}
        createTransaction={createTransaction}
        onComplete={handlePelunasanDpComplete}
      />

      <HoldTransactionPanel
        isOpen={isHoldPanelOpen}
        onClose={() => setIsHoldPanelOpen(false)}
        onRestore={handleRestoreHeld}
        onDelete={handleDeleteHeld}
        heldTransactions={heldTransactions}
      />
    </div>
  );
};

export default Cashier;
