import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DataTable, Column } from '@/components/common/DataTable';
import { useOrders } from '@/hooks/useOrders';
import { usePaymentTypes } from '@/hooks/usePaymentTypes';
import { useProducts } from '@/hooks/useProducts';
import { useExpenses, Expense, ExpenseInsert } from '@/hooks/useExpenses';
import { useShift } from '@/hooks/useShift';
import { databaseService } from '@/services/databaseService';
import { supabase } from '@/integrations/supabase/client';
import { cashierTransactionElectronService } from '@/services/cashierTransactionElectronService';
import { PrintOverlay } from '@/components/PrintOverlay';
import ExpenseFormModal from '@/components/ExpenseFormModal';
import FinanceDashboardUnified from '@/components/FinanceDashboardUnified';
import { useQueryClient } from '@tanstack/react-query';
import type { Database } from '@/integrations/supabase/types';
import {
  Download,
  FileDown,
  RefreshCw,
  Search,
  SlidersHorizontal,
  CheckCircle,
  LoaderCircle,
  Clock,
  Check,
  Printer,
  DollarSign,
  FileText,
  CheckSquare,
  AlertCircle,
  CreditCard,
  Users,
  AlertTriangle,
  CreditCard as CreditCardIcon,
  X,
  XCircle,
  TrendingUp,
  Wallet,
  Plus,
  Trash2,
  Edit
} from 'lucide-react';
import { OrderWithItems } from '@/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { useHasAccess } from '@/context/RoleAccessContext';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

// Interface untuk data transaksi dari orders
interface PaymentTransaction {
  id: string;
  order_number: string;
  customer_name: string;
  tanggal: string;
  down_payment: number;
  pelunasan: number;
  total_amount: number;
  payment_type: string;
  status: string;
  created_at: string;
  item_name: string; // Added for product/item name
  receipt_printed: boolean; // Status apakah nota sudah dicetak
  remaining_payment: number; // Sisa pembayaran
  status_pembayaran: string; // Status pembayaran (Lunas, Belum Lunas, Belum Dibayar)
  order_status_name: string; // Nama status order
}

// Interface untuk data piutang
interface PiutangData {
  id: string;
  order_number: string;
  customer_name: string;
  customer_whatsapp?: string;
  tanggal: string;
  down_payment: number;
  pelunasan: number;
  remaining_payment: number;
  total_amount: number;
  payment_type: string;
  status_pembayaran: string;
  order_status: string;
  estimasi: string;
  admin_name?: string;
  desainer_name?: string;
  days_overdue: number;
  receipt_printed: boolean;
}

type OrderUpdate = Database['public']['Tables']['orders']['Update'];

const TransactionPage = () => {
  const hasAccess = useHasAccess();
  const queryClient = useQueryClient();
  const { orders = [], isLoading, refetch } = useOrders({ enableAutoRefresh: false });
  const { data: paymentTypes = [] } = usePaymentTypes();
  const { data: products } = useProducts();
  const { activeShift, fetchActiveShift } = useShift();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [localReceipt, setLocalReceipt] = useState<Record<string, boolean>>({});
  const [filterOpen, setFilterOpen] = useState(false);
  const [dateMode, setDateMode] = useState<'single' | 'range'>('single');
  const [singleDate, setSingleDate] = useState<Date | undefined>();
  const [range, setRange] = useState<{ from: Date | undefined; to: Date | undefined }>({ from: undefined, to: undefined });
  const [filterField, setFilterField] = useState('customer_name');
  const [filterValue, setFilterValue] = useState('');
  const [showPrintOverlay, setShowPrintOverlay] = useState(false);
  const [printOrderData, setPrintOrderData] = useState<OrderWithItems | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [showPelunasanModal, setShowPelunasanModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<string>('');
  const [pelunasanAmount, setPelunasanAmount] = useState<number>(0);
  const [pelunasanNote, setPelunasanNote] = useState<string>('');
  const [customerOrders, setCustomerOrders] = useState<PiutangData[]>([]);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [pelunasanPaymentMethodId, setPelunasanPaymentMethodId] = useState<string>('');
  const [cashierTransactions, setCashierTransactions] = useState<any[]>([]);
  const [cashierLoading, setCashierLoading] = useState(false);
  const [cashierFilter, setCashierFilter] = useState<string>('all');
  const [cashierFilterField, setCashierFilterField] = useState<string>('transaction_code');
  const [cashierFilterValue, setCashierFilterValue] = useState<string>('');
  const [customerOrderItems, setCustomerOrderItems] = useState<any[]>([]);

  // Expense states
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expenseSearchTerm, setExpenseSearchTerm] = useState('');

  // Expense hook
  const {
    expenses,
    isLoading: expensesLoading,
    createExpense,
    updateExpense,
    deleteExpense,
    isCreating: isCreatingExpense,
    refetch: refetchExpenses
  } = useExpenses();

  // Initialize and restore filter when component mounts or when returning to this page
  useEffect(() => {
    // Get stored filter state from sessionStorage
    const storedSingleDate = sessionStorage.getItem('transactionSingleDate');
    const storedFilterField = sessionStorage.getItem('transactionFilterField');
    const storedDateMode = sessionStorage.getItem('transactionDateMode');

    // If we have stored filter state, restore it
    if (storedSingleDate && storedFilterField) {
      setSingleDate(new Date(storedSingleDate));
      setFilterField(storedFilterField);
      setDateMode((storedDateMode as 'single' | 'range') || 'single');
    } else {
      // First time loading - set default filter to today
      setSingleDate(new Date());
      setFilterField('tanggal');
      setDateMode('single');
    }

    // Fetch fresh data when component mounts or returns to page
    const fetchData = async () => {
      await refetch();
      if (activeShift) {
        await fetchActiveShift();
      }
      setRefreshTrigger(prev => prev + 1);
    };

    fetchData();
  }, []);

  // Save filter state when it changes (for restoration when returning to page)
  useEffect(() => {
    if (singleDate && filterField === 'tanggal') {
      sessionStorage.setItem('transactionSingleDate', singleDate.toISOString());
      sessionStorage.setItem('transactionFilterField', filterField);
      sessionStorage.setItem('transactionDateMode', dateMode);
    }
  }, [singleDate, filterField, dateMode]);

  // Fetch cashier transactions
  useEffect(() => {
    const fetchCashierTransactions = async () => {
      setCashierLoading(true);
      try {
        // Jika ada filter tanggal, fetch SEMUA data agar tidak ada yang terlewat
        const hasDateFilter = filterField === 'tanggal' && 
          ((dateMode === 'single' && singleDate) || 
           (dateMode === 'range' && range.from && range.to));
        
        const fetchLimit = hasDateFilter ? 99999 : 1000;
        const result = await cashierTransactionElectronService.getCashierTransactions(fetchLimit, 0);
        setCashierTransactions(result.data || []);
      } catch (error) {
        console.error('Exception fetching cashier transactions:', error);
        setCashierTransactions([]);
      } finally {
        setCashierLoading(false);
      }
    };

    if (activeTab === 'cashier') {
      fetchCashierTransactions();
    }
  }, [activeTab, refreshTrigger]);

  // Fetch fresh data when switching tabs or returning to page
  useEffect(() => {
    const fetchData = async () => {
      await refetch();
      if (activeShift) {
        await fetchActiveShift();
      }
    };

    fetchData();
  }, [activeTab]);

  // Buat mapping id -> payment_method
  const paymentTypeMap = React.useMemo(() => {
    const map: Record<string, string> = {};
    paymentTypes.forEach(pt => {
      map[pt.id] = pt.payment_method;
    });
    return map;
  }, [paymentTypes]);

  // Helper untuk akses pelunasan secara aman
  type OrderWithMaybePelunasan = OrderWithItems & { 
    pelunasan?: number | null, 
    down_payment?: number | null, 
    order_statuses?: { id: number; name: string } | null, 
    payment_update?: string,
    dp_payment_type?: string | null,
    pelunasan_payment_type?: string | null
  };

  // Mapping semua order menjadi data transaksi (dipisah berdasarkan Pembayaran)
  const allTransactionData = (orders as OrderWithMaybePelunasan[])
    .flatMap(order => {
      // Pastikan semua nilai numerik valid (bukan null/undefined/NaN)
      const uangMuka = Number(order.down_payment) || 0;
      const pelunasan = Number(order.pelunasan) || 0;
      const totalOrder = Number(order.total_amount) || 0;

      // Gunakan Math.max untuk memastikan sisa tidak negatif dan handle NaN
      const sisaPembayaran = isNaN(totalOrder - (uangMuka + pelunasan))
        ? 0
        : Math.max(0, totalOrder - (uangMuka + pelunasan));

      // Tentukan metode pembayaran berbeda untuk DP dan Pelunasan
      const dpPaymentTypeId = order.dp_payment_type;
      const dpPaymentMethod =
        (dpPaymentTypeId && paymentTypeMap[dpPaymentTypeId]) ||
        paymentTypeMap[order.payment_type || ''] ||
        '-';

      const pelunasanPaymentMethod =
        paymentTypeMap[order.payment_type || ''] ||
        '-';

      const baseRow = {
        order_number: order.order_number,
        customer_name: order.customer_name || '-',
        total_amount: totalOrder,
        // Nilai default, akan dioverride per baris DP / Pelunasan di bawah
        payment_type: pelunasanPaymentMethod,
        receipt_printed: order.receipt_printed || false,
        order_status_name: order.order_statuses?.name || '',
        order_id: order.id // Simpan referensi ID asli untuk Nota
      };

      const rows: Array<{
        id: string;
        order_number: string;
        customer_name: string;
        total_amount: number;
        payment_type: string;
        receipt_printed: boolean;
        order_status_name: string;
        order_id: string;
        payment_entry: string;
        amount: number;
        payment_date?: string;
        tanggal?: string;
        amount_paid?: number;
        keterangan?: string;
        status_pembayaran?: string;
        remaining_payment?: number;
      }> = [];
      const totalPaid = uangMuka + pelunasan;

      if (totalPaid === 0) {
        // Belum ada pembayaran sama sekali
        rows.push({
          ...baseRow,
          id: `${order.id}-unpaid`,
          tanggal: order.tanggal,
          amount_paid: 0,
          keterangan: 'Belum Dibayar',
          status_pembayaran: 'Belum Dibayar',
          remaining_payment: totalOrder
        });
      } else {
        // Jika ada DP
        if (uangMuka > 0) {
          const orderAlreadyFullyPaid = totalPaid >= totalOrder;
          rows.push({
            ...baseRow,
            id: `${order.id}-dp`,
            tanggal: order.tanggal, // DP biasanya pada tanggal order
            payment_type: dpPaymentMethod,
            amount_paid: uangMuka,
            keterangan: (uangMuka >= totalOrder && pelunasan === 0) ? 'Lunas Langsung' : 'Uang Muka (DP)',
            // Jika total pembayaran (DP + pelunasan) sudah >= total order,
            // maka status baris DP juga dianggap Lunas agar order tidak
            // lagi tampil di kategori "Belum Lunas".
            status_pembayaran: orderAlreadyFullyPaid ? 'Lunas' : 'Belum Lunas',
            remaining_payment: Math.max(0, totalOrder - uangMuka)
          });
        }

        // Jika ada Pelunasan
        if (pelunasan > 0) {
          // Gunakan tanggal update terakhir untuk pelunasan jika tersedia
          const tanggalPelunasan = order.payment_update
            ? new Date(order.payment_update).toISOString()
            : order.updated_at;

          rows.push({
            ...baseRow,
            id: `${order.id}-pelunasan`,
            tanggal: tanggalPelunasan,
            payment_type: pelunasanPaymentMethod,
            amount_paid: pelunasan,
            keterangan: 'Pelunasan',
            status_pembayaran: 'Lunas',
            remaining_payment: sisaPembayaran
          });
        }
      }

      return rows;
    });

  const paymentTransactions = allTransactionData;

  // Filter untuk piutang (order yang memenuhi kriteria piutang) - dikelompokkan per customer
  // Menampilkan orderan dengan kondisi:
  // 1. Masih ada sisa pembayaran (remaining_payment > 0)
  // 2. Status order 'Done' atau 'Selesai-Diambil'
  const piutangDataRaw = (orders as OrderWithMaybePelunasan[])
    .map(order => {
      // Pastikan semua nilai numerik valid dan tidak null/undefined
      const uangMuka = Number(order.down_payment) || 0;
      const pelunasan = Number(order.pelunasan) || 0;
      const totalOrder = Number(order.total_amount) || 0;

      // Validasi bahwa totalOrder > 0 untuk menghindari NaN
      if (totalOrder <= 0) {
        console.warn(`Order ${order.order_number} memiliki total_amount invalid:`, order.total_amount);
        return null;
      }

      const sisaPembayaran = Math.max(0, totalOrder - (uangMuka + pelunasan));

      // Hitung hari keterlambatan dengan validasi tanggal
      let daysDiff = 0;
      try {
        const orderDate = new Date(order.tanggal);
        if (!isNaN(orderDate.getTime())) {
          const today = new Date();
          daysDiff = Math.floor((today.getTime() - orderDate.getTime()) / (1000 * 60 * 60 * 24));
        }
      } catch (error) {
        console.warn(`Order ${order.order_number} memiliki tanggal invalid:`, order.tanggal);
      }

      let statusPembayaran = 'Belum Dibayar';
      if (uangMuka === 0 && pelunasan === 0) statusPembayaran = 'Belum Dibayar';
      else if (uangMuka + pelunasan < totalOrder) statusPembayaran = 'Belum Lunas';
      else statusPembayaran = 'Lunas';

      return {
        id: order.id,
        order_number: order.order_number,
        customer_name: order.customer_name || '-',
        customer_whatsapp: (order as any).customer_whatsapp,
        tanggal: order.tanggal,
        down_payment: uangMuka,
        pelunasan: pelunasan,
        remaining_payment: sisaPembayaran,
        total_amount: totalOrder,
        payment_type: paymentTypeMap[order.payment_type as string] || '-',
        status_pembayaran: statusPembayaran,
        order_status: order.order_statuses?.name || '',
        estimasi: order.estimasi || '-',
        admin_name: order.admin?.nama || '-',
        desainer_name: order.desainer?.nama || '-',
        days_overdue: daysDiff,
        receipt_printed: (order as any).receipt_printed || false
      };
    })
    .filter(order => {
      // Filter out order yang null atau invalid
      if (!order) return false;

      // Tampilkan order yang Masih punya sisa pembayaran (belum lunas)
      // Order yang sudah lunas (sisa pembayaran = 0) tidak muncul di halaman piutang
      const hasRemainingPayment = order.remaining_payment > 0;

      // HANYA tampilkan order dengan status 'Done' atau 'Selesai-Diambil'
      const orderStatusName = order.order_status?.trim() || '';
      const isStatusValid = (orderStatusName === 'Done' || orderStatusName === 'Selesai-Diambil');

      // Orderan harus memenuhi kriteria: masih ada sisa pembayaran DAN status valid
      return hasRemainingPayment && isStatusValid && order.total_amount > 0;
    });

  // Kelompokkan piutang berdasarkan customer
  const piutangDataGrouped = piutangDataRaw.reduce((acc, order) => {
    const customerName = order.customer_name;

    if (!acc[customerName]) {
      acc[customerName] = {
        customer_name: customerName,
        customer_whatsapp: order.customer_whatsapp,
        total_piutang: 0,
        total_orders: 0,
        orders: [],
        max_days_overdue: 0,
        total_down_payment: 0,
        total_pelunasan: 0
      };
    }

    // Pastikan semua nilai numerik valid sebelum melakukan operasi matematika
    const remainingPayment = Number(order.remaining_payment) || 0;
    const downPayment = Number(order.down_payment) || 0;
    const pelunasan = Number(order.pelunasan) || 0;
    const daysOverdue = Number(order.days_overdue) || 0;

    acc[customerName].total_piutang += remainingPayment;
    acc[customerName].total_orders += 1;
    acc[customerName].orders.push(order);
    acc[customerName].max_days_overdue = Math.max(acc[customerName].max_days_overdue, daysOverdue);
    acc[customerName].total_down_payment += downPayment;
    acc[customerName].total_pelunasan += pelunasan;

    return acc;
  }, {} as Record<string, any>);

  // Convert ke array untuk DataTable
  const piutangData: any[] = Object.values(piutangDataGrouped);

  // Helper function to normalize dates for comparison
  const normalizeDate = (date: Date) => {
    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
  };

  // Filter berdasarkan search term untuk transaksi
  const filteredTransactions = paymentTransactions.filter(transaction => {
    // Filter berdasarkan search term
    if (searchTerm.trim() !== '') {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        (transaction.customer_name || '').toLowerCase().includes(searchLower) ||
        (transaction.order_number || '').toLowerCase().includes(searchLower) ||
        (transaction.payment_type || '').toLowerCase().includes(searchLower) ||
        (transaction.status_pembayaran || '').toLowerCase().includes(searchLower);

      if (!matchesSearch) return false;
    }

    // Filter berdasarkan field filter
    if (filterField === 'tanggal') {
      if (dateMode === 'single' && singleDate) {
        const tgl = normalizeDate(new Date(transaction.tanggal));
        const selectedDate = normalizeDate(singleDate);
        return tgl.getTime() === selectedDate.getTime();
      } else if (dateMode === 'range' && range.from && range.to) {
        const tgl = normalizeDate(new Date(transaction.tanggal));
        const fromDate = normalizeDate(range.from);
        const toDate = normalizeDate(range.to);
        return tgl.getTime() >= fromDate.getTime() && tgl.getTime() <= toDate.getTime();
      }
      return true;
    } else {
      const fieldValue = (transaction[filterField] || '').toString().toLowerCase();
      return !filterValue || fieldValue.includes(filterValue.toLowerCase());
    }
  });

  // Filter berdasarkan search term untuk piutang
  const filteredPiutang = piutangData.filter(customer => {
    // Filter berdasarkan search term
    if (searchTerm.trim() !== '') {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch =
        (customer.customer_name || '').toLowerCase().includes(searchLower) ||
        ((customer.customer_whatsapp || '').toLowerCase().includes(searchLower));

      if (!matchesSearch) return false;
    }

    // Filter berdasarkan status
    if (selectedStatus !== 'all') {
      if (selectedStatus === 'overdue' && customer.max_days_overdue <= 7) return false;
      if (selectedStatus === 'overdue' && customer.max_days_overdue > 7) return true;
      if (selectedStatus === 'recent' && customer.max_days_overdue <= 7) return true;
      return false;
    }

    // Filter berdasarkan field lain (tidak termasuk tanggal karena sudah dikelompokkan)
    if (filterField !== 'tanggal') {
      const fieldValue = (customer[filterField] || '').toString().toLowerCase();
      return !filterValue || fieldValue.includes(filterValue.toLowerCase());
    }

    return true;
  });

  // Filter untuk penjualan kasir
  const filteredCashierTransactions = cashierTransactions.filter(transaction => {
    // 1. Filter berdasarkan status filter (cashierFilter) - HARUS DITERAPKAN PERTAMA
    if (cashierFilter === 'printed') {
      if (transaction.receipt_printed !== true) return false;
    } else if (cashierFilter === 'not_printed') {
      if (transaction.receipt_printed) return false;
    } else if (cashierFilter === 'cash') {
      if (transaction.payment_method !== 'cash') return false;
    }

    // 2. Filter berdasarkan global calendar selection jika filterField='tanggal'
    if (filterField === 'tanggal') {
      if (dateMode === 'single' && singleDate) {
        const tgl = normalizeDate(new Date(transaction.created_at));
        const selectedDate = normalizeDate(singleDate);
        if (tgl.getTime() !== selectedDate.getTime()) return false;
      } else if (dateMode === 'range' && range.from && range.to) {
        const tgl = normalizeDate(new Date(transaction.created_at));
        const fromDate = normalizeDate(range.from);
        const toDate = normalizeDate(range.to);
        if (tgl.getTime() < fromDate.getTime() || tgl.getTime() > toDate.getTime()) return false;
      }
    }

    // 3. Filter berdasarkan field filter specifik cashier (cashierFilterField dan cashierFilterValue)
    if (cashierFilterValue.trim() !== '') {
      const filterLower = cashierFilterValue.toLowerCase();
      let matchesFieldFilter = false;

      if (cashierFilterField === 'transaction_code') {
        matchesFieldFilter = (transaction.transaction_code || '').toLowerCase().includes(filterLower);
      } else if (cashierFilterField === 'tanggal') {
        const dateStr = new Date(transaction.created_at).toLocaleDateString('id-ID').toLowerCase();
        matchesFieldFilter = dateStr.includes(filterLower);
      } else if (cashierFilterField === 'payment_method') {
        matchesFieldFilter = (transaction.payment_method || '').toLowerCase().includes(filterLower);
      } else if (cashierFilterField === 'product_name') {
        if (Array.isArray(transaction.products)) {
          matchesFieldFilter = transaction.products.some((p: any) =>
            (p.name || '').toLowerCase().includes(filterLower)
          );
        }
      }

      if (!matchesFieldFilter) return false;
    }

    // 3. Filter berdasarkan search term - HANYA JIKA TIDAK ADA FIELD FILTER
    if (searchTerm.trim() !== '' && cashierFilterValue.trim() === '') {
      const searchLower = searchTerm.toLowerCase();

      // Cek kode transaksi
      const matchesCode = (transaction.transaction_code || '').toLowerCase().includes(searchLower);

      // Cek tanggal
      const dateStr = new Date(transaction.created_at).toLocaleDateString('id-ID').toLowerCase();
      const matchesDate = dateStr.includes(searchLower);

      // Cek payment method
      const matchesPayment = (transaction.payment_method || '').toLowerCase().includes(searchLower);

      // Cek produk (item name)
      let matchesProduct = false;
      if (Array.isArray(transaction.products)) {
        matchesProduct = transaction.products.some((p: any) =>
          (p.name || '').toLowerCase().includes(searchLower)
        );
      }

      if (!matchesCode && !matchesDate && !matchesPayment && !matchesProduct) {
        return false;
      }
    }

    return true;
  });

  const formatCurrency = (amount: number) => {
    // Handle NaN dan nilai invalid
    if (isNaN(amount) || amount === null || amount === undefined) {
      return 'Rp 0';
    }
    // Bulatkan ke integer untuk mata uang IDR (tidak ada sen)
    const roundedAmount = Math.round(amount);
    return `Rp ${roundedAmount.toLocaleString('id-ID')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit'
    });
  };

  const getPaymentStatus = (downPayment: number, pelunasan: number, totalAmount: number) => {
    const totalPaid = downPayment + pelunasan;
    if (totalPaid >= totalAmount) return 'Lunas';
    if (totalPaid > 0) return 'DP';
    return 'Belum Bayar';
  };

  const statusMap = {
    "Completed": {
      color: "bg-green-100 text-green-700",
      icon: <CheckCircle className="w-4 h-4 mr-1" />
    },
    "In Progress": {
      color: "bg-blue-100 text-blue-700",
      icon: <LoaderCircle className="w-4 h-4 mr-1" />
    },
    "Ready": {
      color: "bg-yellow-100 text-yellow-700",
      icon: <Clock className="w-4 h-4 mr-1" />
    }
    // Tambahkan status lain jika perlu
  };

  // Handler print nota
  const handlePrintNota = async (orderId: string) => {
    try {
      // ✅ FIXED: Refetch fresh data dari database sebelum print
      // Ini mencegah stale data jika order baru saja diedit
      console.log('🔄 Fetching fresh order data before print...');
      
      // Re-fetch semua orders untuk memastikan kita punya versi terbaru
      const freshOrdersResult = await refetch();
      
      // Cari order di fresh data
      const freshOrders = freshOrdersResult.data || orders;
      const order = freshOrders.find((o: any) => o.id === orderId);
      
      if (!order) {
        console.error('Order not found after refetch');
        return;
      }

      console.log('✅ Fresh order data loaded:', {
        orderId: order.id,
        itemCount: order.order_items?.length || 0,
        updatedAt: order.updated_at
      });

      // Set order data for print overlay
      setPrintOrderData(order);
      setShowPrintOverlay(true);
    } catch (error) {
      console.error('Error in handlePrintNota:', error);
    }
  };

  const handlePrintOverlayClose = () => {
    setShowPrintOverlay(false);
    setPrintOrderData(null);
  };

  const handlePrintSuccess = async () => {
    if (printOrderData) {
      try {
        console.log('handlePrintSuccess called for order:', printOrderData.id);

        // Update receipt_printed di database
        const { error } = await supabase
          .from('orders')
          .update({ receipt_printed: true } as any)
          .eq('id', printOrderData.id);

        if (error) {
          console.error('Error updating receipt_printed:', error);
          return;
        }

        console.log('receipt_printed updated successfully in database');

        // Update state lokal agar badge langsung berubah
        setLocalReceipt(prev => ({ ...prev, [printOrderData.id]: true }));

        // Refresh data untuk memastikan perubahan tercermin
        refetch();

        // Close overlay
        setShowPrintOverlay(false);
        setPrintOrderData(null);

        console.log('Print status updated successfully');
      } catch (error) {
        console.error('Error in handlePrintSuccess:', error);
      }
    }
  };

  // Helper untuk mendapatkan item yang belum lunas per customer
  const getCustomerUnpaidItems = (ordersList: any[], customerName: string) => {
    return (ordersList as OrderWithMaybePelunasan[])
      .filter((order: any) => order.customer_name === customerName)
      .flatMap((order: any) => {
        const orderItems = order.order_items || [];
        const totalPaid = Number(order.down_payment || 0) + Number(order.pelunasan || 0);
        const totalAmount = Number(order.total_amount || 0);
        const remaining = totalAmount - totalPaid;

        // Skip order yang sudah lunas penuh (remaining <= 0)
        if (remaining <= 0) return [];

        // Cek apakah ada item yang sudah ditandai is_paid === true
        const hasPaidFlag = orderItems.some((item: any) => item.is_paid === true);

        if (hasPaidFlag) {
          // Hanya tampilkan item yang BELUM dibayar (!item.is_paid)
          return orderItems
            .filter((item: any) => !item.is_paid)
            .map((item: any) => ({
              id: item.id,
              order_id: order.id,
              order_number: order.order_number,
              customer_name: order.customer_name || '-',
              customer_whatsapp: order.customer_whatsapp,
              tanggal: order.tanggal,
              item_name: item.item_name || '-',
              description: item.description || '-',
              quantity: item.quantity || 0,
              sub_total: Number(item.sub_total) || 0,
              remaining_payment: Number(item.sub_total) || 0,
              is_paid: false
            }));
        }

        // Jika belum ada flag is_paid pada item sama sekali:
        // Jika order belum pernah dibayar (totalPaid <= 0), semua item belum dibayar
        if (totalPaid <= 0) {
          return orderItems.map((item: any) => ({
            id: item.id,
            order_id: order.id,
            order_number: order.order_number,
            customer_name: order.customer_name || '-',
            customer_whatsapp: order.customer_whatsapp,
            tanggal: order.tanggal,
            item_name: item.item_name || '-',
            description: item.description || '-',
            quantity: item.quantity || 0,
            sub_total: Number(item.sub_total) || 0,
            remaining_payment: Number(item.sub_total) || 0,
            is_paid: false
          }));
        }

        // Fallback untuk order lama yang sudah ada cicilan/DP tetapi belum ada flag is_paid per item
        let cumulativeTotal = 0;
        return orderItems.map((item: any) => {
          const itemSubTotal = Number(item.sub_total) || 0;
          cumulativeTotal += itemSubTotal;
          if (cumulativeTotal <= totalPaid) return null;
          return {
            id: item.id,
            order_id: order.id,
            order_number: order.order_number,
            customer_name: order.customer_name || '-',
            customer_whatsapp: order.customer_whatsapp,
            tanggal: order.tanggal,
            item_name: item.item_name || '-',
            description: item.description || '-',
            quantity: item.quantity || 0,
            sub_total: itemSubTotal,
            remaining_payment: itemSubTotal,
            is_paid: false
          };
        }).filter((item: any) => item !== null);
      })
      .sort((a: any, b: any) => (a.order_number || '').localeCompare(b.order_number || ''));
  };

  // Handler untuk membuka modal pelunasan
  const handleOpenPelunasanModal = (customerName: string) => {
    setSelectedCustomer(customerName);
    const items = getCustomerUnpaidItems(orders, customerName);
    setCustomerOrderItems(items);

    // Reset selection saat modal dibuka
    setSelectedItemIds([]);
    setPelunasanAmount(0);
    setPelunasanNote('');

    setShowPelunasanModal(true);
  };

  // Auto-select all items and calculate amount when customerOrderItems change
  useEffect(() => {
    if (showPelunasanModal && customerOrderItems.length > 0) {
      const allItemIds = customerOrderItems.map((item: any) => item.id);
      setSelectedItemIds(allItemIds);
    }
  }, [showPelunasanModal, customerOrderItems]);

  // Auto-calculate pelunasanAmount based on selected items
  useEffect(() => {
    if (selectedItemIds.length > 0 && customerOrderItems.length > 0) {
      let totalSelected = 0;
      customerOrderItems.forEach((item: any) => {
        if (selectedItemIds.includes(item.id)) {
          totalSelected += Number(item.sub_total) || 0;
        }
      });
      setPelunasanAmount(totalSelected);
    } else {
      setPelunasanAmount(0);
    }
  }, [selectedItemIds, customerOrderItems]);

  // Handler untuk submit pelunasan
  const handleSubmitPelunasan = async () => {
    try {
      const currentTimestamp = new Date().toISOString();

      // Validasi pemilihan
      if (selectedItemIds.length === 0) {
        alert('Silakan pilih minimal satu item untuk pelunasan');
        return;
      }

      // Filter items yang dipilih
      const selectedItems = customerOrderItems.filter((item: any) => selectedItemIds.includes(item.id));

      // Kelompokkan items berdasarkan order_id
      const itemsByOrder = new Map<string, any[]>();
      selectedItems.forEach((item: any) => {
        const orderItems = itemsByOrder.get(item.order_id) || [];
        orderItems.push(item);
        itemsByOrder.set(item.order_id, orderItems);
      });

      // Update setiap order
      for (const [orderId, orderItems] of itemsByOrder) {
        // Hitung total pembayaran untuk order ini
        const totalPaymentForOrder = orderItems.reduce((sum: number, item: any) => sum + Number(item.sub_total), 0);

        // Ambil data order terbaru dari orders
        const order = orders.find((o: any) => o.id === orderId);
        if (!order) {
          console.error(`Order ${orderId} not found`);
          continue;
        }

        // Hitung pembayaran baru
        const currentDownPayment = Number(order.down_payment) || 0;
        const currentPelunasan = Number(order.pelunasan) || 0;
        const totalOrderAmount = Number(order.total_amount) || 0;

        // Tentukan pembayaran DP vs Pelunasan
        let newDownPayment = currentDownPayment;
        let newPelunasan = currentPelunasan;

        // Jika belum ada pembayaran sama sekali, pembayaran pertama masuk DP
        if (currentDownPayment === 0 && currentPelunasan === 0) {
          newDownPayment = totalPaymentForOrder;
        } else {
          // Jika sudah ada pembayaran (DP atau pelunasan), tambahkan ke pelunasan
          newPelunasan = currentPelunasan + totalPaymentForOrder;

          // Cap pelunasan agar tidak melebihi sisa pembayaran
          const remaining = totalOrderAmount - newDownPayment;
          if (newPelunasan > remaining) {
            newPelunasan = remaining;
          }
        }

        const isOrderFullyPaid = (newDownPayment + newPelunasan) >= totalOrderAmount;

        // Update orderan
        const updateData: OrderUpdate = {
          updated_at: currentTimestamp
        };

        // Update DP jika ada perubahan
        if (Math.abs(newDownPayment - currentDownPayment) > 0.01) {
          updateData.down_payment = newDownPayment;
          updateData.dp_payment_type = pelunasanPaymentMethodId || null;
          updateData.dp_payment_date = currentTimestamp;
          updateData.dp_shift_id = activeShift?.id || null;
        }

        // Update pelunasan jika ada perubahan
        if (Math.abs(newPelunasan - currentPelunasan) > 0.01) {
          updateData.pelunasan = newPelunasan;
          updateData.payment_type = pelunasanPaymentMethodId || null;
          updateData.pelunasan_payment_date = currentTimestamp;
          updateData.pelunasan_shift_id = activeShift?.id || null;
        }

        const { error: orderError } = await supabase
          .from('orders')
          .update(updateData)
          .eq('id', orderId);

        if (orderError) {
          console.error(`Error updating order ${order.order_number}: `, orderError);
          return;
        }

        // Update is_paid di order_items untuk item yang dibayar
        for (const item of orderItems) {
          try {
            await databaseService.update('order_items', item.id, { is_paid: true, remaining_payment: 0 } as any);
          } catch (itemErr) {
            console.error(`Error updating order_item ${item.id} is_paid:`, itemErr);
            await supabase
              .from('order_items')
              .update({ is_paid: true, remaining_payment: 0 } as any)
              .eq('id', item.id);
          }
        }

        // Jika seluruh order sudah lunas penuh, tandai semua item di order ini sebagai is_paid = true
        if (isOrderFullyPaid && order.order_items) {
          for (const item of order.order_items) {
            try {
              await databaseService.update('order_items', item.id, { is_paid: true, remaining_payment: 0 } as any);
            } catch (e) {
              console.error(e);
            }
          }
        }
      }

      // Refresh data dari database
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      const freshOrders = await refetch();
      const freshOrdersData = freshOrders.data || [];

      // Reload customerOrderItems dengan helper yang sudah diperbarui
      const newCustomerOrderItems = getCustomerUnpaidItems(freshOrdersData, selectedCustomer);
      setCustomerOrderItems(newCustomerOrderItems);

      // Reset modal state
      setShowPelunasanModal(false);
      setSelectedCustomer('');
      setPelunasanAmount(0);
      setPelunasanNote('');
      setSelectedItemIds([]);
      setPelunasanPaymentMethodId('');

      // Tampilkan notifikasi sukses
      alert('Pelunasan berhasil disimpan!');
    } catch (error) {
      console.error('Error in handleSubmitPelunasan:', error);
      alert('Terjadi kesalahan saat menyimpan pelunasan');
    }
  };

  // Columns untuk transaksi riwayat (Pembayaran terpisah per entry)
  const transactionColumns: Column<typeof paymentTransactions[0]>[] = [
    {
      key: 'order_number',
      label: 'Nomor Orderan',
      render: value => <span className="font-semibold text-sm text-gray-900">{value}</span>
    },
    {
      key: 'customer_name',
      label: 'Nama Customer',
      render: value => <span className="text-gray-900">{value}</span>
    },
    {
      key: 'tanggal',
      label: 'Waktu Transaksi',
      render: value => <span className="text-gray-700">{formatDate(value)}</span>
    },
    {
      key: 'keterangan',
      label: 'Jenis Pembayaran',
      render: value => <span className="text-gray-900 font-medium">{value}</span>
    },
    {
      key: 'amount_paid',
      label: 'Nominal Masuk',
      render: value => <span className="font-bold text-green-700">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'remaining_payment',
      label: 'Sisa Transaksi',
      render: value => {
        const numValue = Number(value);
        const displayValue = isNaN(numValue) ? 0 : Math.max(0, numValue);
        if (displayValue === 0) {
          return <span className="font-bold text-green-600">Lunas</span>;
        }
        return <span className="font-bold text-red-600">{formatCurrency(displayValue)}</span>;
      }
    },
    {
      key: 'total_amount',
      label: 'Total Order',
      render: value => <span className="font-bold text-[#0050C8]">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'payment_type',
      label: 'Metode',
      render: value => <span className="text-gray-700">{value}</span>
    },
    {
      key: 'receipt_printed',
      label: 'Nota',
      render: (value, row) => {
        const printed = localReceipt[row.order_id] ?? value;
        return printed
          ? <button
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 hover:bg-green-200 hover:text-green-800 transition-colors cursor-pointer"
              onClick={() => handlePrintNota(row.order_id)}
              type="button"
              title="Klik untuk cetak ulang nota"
            >
              <Check className="w-4 h-4 mr-1" />Tercetak
            </button>
          : <button
              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-blue-100 hover:text-blue-700 transition-colors cursor-pointer"
              onClick={() => handlePrintNota(row.order_id)}
              type="button"
              title="Klik untuk cetak nota"
            >
              <Printer className="w-4 h-4 mr-1" />Print
            </button>;
      }
    }
  ];

  // Columns untuk penjualan kasir
  const cashierColumns: Column<any>[] = [
    {
      key: 'transaction_code',
      label: 'Kode Transaksi',
      render: value => <span className="font-semibold text-gray-900">{value}</span>
    },
    {
      key: 'created_at',
      label: 'Tanggal & Waktu',
      render: value => (
        <span className="text-gray-700">
          {new Date(value).toLocaleDateString('id-ID')} {new Date(value).toLocaleTimeString('id-ID')}
        </span>
      )
    },
    {
      key: 'products',
      label: 'Pembelian',
      render: (value, row) => {
        const products = Array.isArray(value) ? value : [];
        if (products.length === 0) {
          return <span className="text-gray-400 text-sm italic">Tidak ada produk</span>;
        }
        return (
          <div className="space-y-1 max-w-md">
            {products.map((product: any, index: number) => (
              <div key={index} className="flex items-start gap-2 text-sm border-b border-gray-100 pb-1 last:border-0">
                <span className="text-xs text-gray-600 font-medium">
                  {product.quantity || 0}x
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{product.name || 'Produk'}</div>
                  <div className="text-xs text-gray-500">
                    {formatCurrency(Number(product.price || 0))} × {product.quantity || 0} = {formatCurrency(Number(product.subtotal || 0))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        );
      }
    },
    {
      key: 'payment_method',
      label: 'Metode Pembayaran',
      render: value => {
        let color = 'bg-gray-100 text-gray-700';
        if (value === 'cash') color = 'bg-green-100 text-green-700';
        else if (value === 'transfer') color = 'bg-blue-100 text-blue-700';
        else if (value === 'card') color = 'bg-purple-100 text-purple-700';
        return <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${color}`}>{value}</span>;
      }
    },
    {
      key: 'sub_total',
      label: 'Total Penjualan',
      render: value => <span className="font-bold text-blue-600">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'discount',
      label: 'Diskon',
      render: value => <span className="text-gray-700">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'ppn',
      label: 'Pajak',
      render: value => <span className="text-gray-700">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'uang_diterima',
      label: 'Uang Diterima',
      render: value => <span className="font-semibold text-green-700">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'uang_kembalian',
      label: 'Kembalian',
      render: value => <span className="text-gray-700">{formatCurrency(Number(value))}</span>
    },
    {
      key: 'receipt_printed',
      label: 'Struk',
      render: value => (
        <Badge variant={value ? 'default' : 'outline'} className={value ? 'bg-green-600' : ''}>
          {value ? 'Tercetak' : 'Belum'}
        </Badge>
      )
    }
  ];

  // Columns untuk piutang (dikelompokkan per customer)
  // Menampilkan orderan yang memenuhi kriteria piutang:
  // - Status Done, Proses Cetak, Export, Selesai-Diambil
  // - Atau yang sudah melakukan pembayaran (Uang Muka/Pelunasan)
  const piutangColumns: Column<any>[] = [
    {
      key: 'customer_name',
      label: 'Nama Customer',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          {row.customer_whatsapp && (
            <div className="text-xs text-gray-500">{row.customer_whatsapp}</div>
          )}
        </div>
      )
    },
    {
      key: 'total_piutang',
      label: 'Total Piutang',
      render: (value, row) => {
        const isOverdue = row.max_days_overdue > 7;
        return (
          <div className="flex flex-col">
            <span className={`font-bold text-lg ${isOverdue ? 'text-red-600' : 'text-orange-600'}`}>
              {formatCurrency(Number(value))}
            </span>
            {isOverdue && (
              <Badge variant="destructive" className="text-xs mt-1">
                {row.max_days_overdue} hari
              </Badge>
            )}
          </div>
        );
      }
    },
    {
      key: 'total_orders',
      label: 'Jumlah Orderan',
      render: (value) => (
        <div className="text-center">
          <span className="font-bold text-blue-600 text-lg">{value}</span>
          <div className="text-xs text-gray-500">Orderan</div>
        </div>
      )
    },
    {
      key: 'total_down_payment',
      label: 'Total Uang Muka',
      render: value => (
        <span className="font-semibold text-green-700">{formatCurrency(Number(value))}</span>
      )
    },
    {
      key: 'max_days_overdue',
      label: 'Umur Piutang',
      render: (value) => {
        const days = Number(value);
        let color = 'text-gray-600';
        if (days > 30) color = 'text-red-600';
        else if (days > 14) color = 'text-orange-600';
        else if (days > 7) color = 'text-yellow-600';

        return (
          <span className={`text-sm font-medium ${color}`}>
            {days} hari
          </span>
        );
      }
    },
    {
      key: 'actions',
      label: 'Aksi',
      render: (_, row) => (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="default"
            onClick={() => handleOpenPelunasanModal(row.customer_name)}
            className="h-9 px-3 text-xs font-medium bg-green-600 hover:bg-green-700 text-white"
          >
            <CreditCardIcon className="w-4 h-4" />
          </Button>
        </div>
      )
    }
  ];

  const handleRefresh = () => {
    console.log('Refreshing transactions...');
    refetch();
  };

  // Export functionality
  const handleExport = () => {
    const currentData = activeTab === 'transactions' ? filteredTransactions : filteredPiutang;
    const exportData = currentData.map(item => {
      if (activeTab === 'transactions') {
        return {
          'Nomor Order': item.order_number,
          'Customer': item.customer_name,
          'Waktu Transaksi': item.tanggal,
          'Jenis Pembayaran': item.keterangan,
          'Nominal Masuk': item.amount_paid,
          'Total Amount': item.total_amount,
          'Sisa Transaksi': item.remaining_payment,
          'Metode Pembayaran': item.payment_type,
          'Status Pembayaran': item.status_pembayaran,
          'Status Order': item.order_status_name
        };
      } else {
        return {
          'Customer': item.customer_name,
          'WhatsApp': item.customer_whatsapp || '-',
          'Total Piutang': item.total_piutang,
          'Jumlah Order': item.total_orders,
          'Uang Muka': item.total_down_payment,
          'Pelunasan': item.total_pelunasan,
          'Umur Piutang': item.max_days_overdue
        };
      }
    });

    // Convert to CSV
    const headers = Object.keys(exportData[0] || {});
    const csvContent = [
      headers.join(','),
      ...exportData.map(row =>
        headers.map(header => `"${row[header as keyof typeof row] || ''}"`).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${activeTab === 'transactions' ? 'transaksi' : 'piutang'} -${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Download functionality (same as export but with different naming)
  const handleDownload = () => {
    handleExport();
  };

  // Hitung total statistik untuk transaksi - BERDASARKAN DATA YANG SUDAH DI-FILTER
  const totalRevenue = filteredTransactions.reduce((sum, t) => {
    const paid = Number(t.amount_paid) || 0;
    return sum + paid;
  }, 0);
  const totalOrders = filteredTransactions.length;

  // Hitung orderan berdasarkan status pembayaran - BERDASARKAN DATA YANG SUDAH DI-FILTER
  const completedPayments = filteredTransactions.filter(t =>
    t.status_pembayaran === 'Lunas'
  ).length;

  const incompletePayments = filteredTransactions.filter(t =>
    t.status_pembayaran === 'Belum Lunas'
  ).length;

  const unpaidOrders = filteredTransactions.filter(t =>
    t.status_pembayaran === 'Belum Dibayar'
  ).length;

  // Hitung total statistik untuk piutang (dikelompokkan per customer) - BERDASARKAN DATA YANG SUDAH DI-FILTER
  const totalPiutang = filteredPiutang.reduce((sum, customer) => {
    const piutang = Number(customer.total_piutang) || 0;
    return sum + piutang;
  }, 0);
  const totalPiutangOrders = filteredPiutang.reduce((sum, customer) => {
    const orders = Number(customer.total_orders) || 0;
    return sum + orders;
  }, 0);
  const overdueOrders = filteredPiutang.filter(customer => customer.max_days_overdue > 7).length;
  const recentOrders = filteredPiutang.filter(customer => customer.max_days_overdue <= 7).length;

  // Date Logic for Dashboard
  const dashboardUseCustomDate = !!((dateMode === 'single' && singleDate) || (dateMode === 'range' && range.from && range.to));
  const dashboardDateModeResult = dashboardUseCustomDate ? 'custom' : 'all';
  const dashboardStartDate = dashboardUseCustomDate ? (dateMode === 'single' ? singleDate : range.from) : undefined;
  const dashboardEndDate = dashboardUseCustomDate ? (dateMode === 'range' ? range.to : undefined) : undefined;

  const isFilterActive = activeTab === 'dashboard'
    ? dashboardUseCustomDate
    : !!(
      (filterField === 'tanggal' && (
        (dateMode === 'single' && singleDate) ||
        (dateMode === 'range' && range.from && range.to)
      )) ||
      (filterField !== 'tanggal' && filterValue.trim() !== '') ||
      (activeTab === 'piutang' && selectedStatus !== 'all') ||
      (activeTab === 'cashier' && (cashierFilter !== 'all' || cashierFilterValue.trim() !== ''))
    );

  // Check access to Transaction page
  if (!hasAccess('Transaction', 'view_transactions')) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <CheckSquare className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Akses Ditolak</h2>
            <p className="text-gray-600">Anda tidak memiliki izin untuk mengakses halaman transaksi.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="bg-white rounded-xl border shadow-sm p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Transaksi & Piutang</h1>
              <p className="text-gray-600">Kelola pembayaran dan piutang customer</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <DollarSign className="w-4 h-4" />
              {new Date().toLocaleDateString('id-ID', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex gap-1 mt-6 border-b border-gray-200">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
              { id: 'transactions', label: 'Orderan', icon: FileText },
              { id: 'cashier', label: 'Penjualan', icon: DollarSign },
              { id: 'piutang', label: 'Piutang', icon: CreditCard },
              { id: 'pengeluaran', label: 'Pengeluaran', icon: Wallet }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${activeTab === tab.id
                    ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50'
                    : 'text-gray-600 hover:text-gray-800 hover:bg-gray-50'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 mt-4 ">
            <Popover open={filterOpen} onOpenChange={setFilterOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant={isFilterActive ? 'default' : 'outline'}
                  className={`gap-2 ${isFilterActive ? 'bg-[#0050C8] text-white' : ''}`}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filter
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[300px]">
                <div className="mb-3 font-semibold text-sm">
                  Filter {activeTab === 'transactions' ? 'Transaksi' : activeTab === 'piutang' ? 'Piutang' : 'Penjualan Kasir'}
                </div>

                {/* Status Filter untuk Piutang */}
                {activeTab === 'piutang' && (
                  <div className="mb-3">
                    <label className="block text-xs font-semibold mb-1">Status Piutang</label>
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Status</SelectItem>
                        <SelectItem value="recent">Piutang Baru (≤7 hari)</SelectItem>
                        <SelectItem value="overdue">Piutang Lama (&gt;7 hari)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Status Filter untuk Cashier */}
                {activeTab === 'cashier' && (
                  <div className="mb-3">
                    <label className="block text-xs font-semibold mb-1">Status Transaksi</label>
                    <Select value={cashierFilter} onValueChange={setCashierFilter}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Transaksi</SelectItem>
                        <SelectItem value="not_printed">Belum Tercetak</SelectItem>
                        <SelectItem value="printed">Sudah Tercetak</SelectItem>
                        <SelectItem value="cash">Pembayaran Cash</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Field Filter */}
                {activeTab !== 'dashboard' && (
                  <div className="mb-3">
                    <label className="block text-xs font-semibold mb-1">Field</label>
                    <Select value={activeTab === 'cashier' ? cashierFilterField : filterField} onValueChange={activeTab === 'cashier' ? setCashierFilterField : setFilterField}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {activeTab === 'transactions' && (
                          <>
                            <SelectItem value="customer_name">Customer</SelectItem>
                            <SelectItem value="order_number">Nomor Orderan</SelectItem>
                            <SelectItem value="status_pembayaran">Status Pembayaran</SelectItem>
                            <SelectItem value="payment_type">Metode</SelectItem>
                            <SelectItem value="tanggal">Tanggal</SelectItem>
                          </>
                        )}
                        {activeTab === 'piutang' && (
                          <>
                            <SelectItem value="customer_name">Customer</SelectItem>
                            <SelectItem value="order_number">Nomor Orderan</SelectItem>
                            <SelectItem value="order_status">Status Order</SelectItem>
                            <SelectItem value="tanggal">Tanggal</SelectItem>
                          </>
                        )}
                        {activeTab === 'cashier' && (
                          <>
                            <SelectItem value="transaction_code">Kode Transaksi</SelectItem>
                            <SelectItem value="product_name">Nama Item</SelectItem>
                            <SelectItem value="payment_method">Metode Pembayaran</SelectItem>
                            <SelectItem value="tanggal">Tanggal</SelectItem>
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Date or Value Filter */}
                {(activeTab === 'dashboard' || (activeTab === 'cashier' ? cashierFilterField : filterField) === 'tanggal') ? (
                  <>
                    <Select value={dateMode} onValueChange={v => setDateMode(v as 'single' | 'range')}>
                      <SelectTrigger className="w-full mb-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">Per Tanggal</SelectItem>
                        <SelectItem value="range">Rentang Tanggal</SelectItem>
                      </SelectContent>
                    </Select>
                    {dateMode === 'single' ? (
                      <Calendar
                        mode="single"
                        selected={singleDate}
                        onSelect={setSingleDate}
                        className="w-full"
                        classNames={{
                          day_selected: "bg-[#0050C8] text-white hover:bg-[#003a8c]",
                          day_today: "border border-[#0050C8]",
                          day_range_end: "bg-[#0050C8] text-white",
                        }}
                      />
                    ) : (
                      <Calendar
                        mode="range"
                        selected={range}
                        onSelect={(value) => setRange(value as any)}
                        className="w-full"
                        classNames={{
                          day_selected: "bg-[#0050C8] text-white hover:bg-[#003a8c]",
                          day_range_end: "bg-[#0050C8] text-white",
                        }}
                      />
                    )}
                  </>
                ) : (
                  <div className="mb-3">
                    <label className="block text-xs font-semibold mb-1">Cari</label>
                    <Input
                      value={activeTab === 'cashier' ? cashierFilterValue : filterValue}
                      onChange={e => activeTab === 'cashier' ? setCashierFilterValue(e.target.value) : setFilterValue(e.target.value)}
                      placeholder="Ketik kata kunci..."
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 mt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSingleDate(undefined);
                      setRange({ from: undefined, to: undefined });
                      setFilterField('customer_name');
                      setFilterValue('');
                      setSelectedStatus('all');
                      setSearchTerm('');

                      // Also reset Dashboard's virtual date filter state to force refresh
                      if (activeTab === 'dashboard') {
                        setDateMode('single'); // Reset mode
                      }

                      setCashierFilter('all');
                      setCashierFilterField('transaction_code');
                      setCashierFilterValue('');
                      setFilterOpen(false);
                    }}
                  >
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    className="bg-[#0050C8] text-white hover:bg-[#003a8c]"
                    onClick={() => setFilterOpen(false)}
                  >
                    Terapkan
                  </Button>
                </div>
              </PopoverContent>
            </Popover>

            <Button variant="outline" className="gap-2" onClick={handleRefresh}>
              <RefreshCw className="h-4 w-4" />
              Sync
            </Button>
          </div>
        </div>

        {/* Content */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <FinanceDashboardUnified
              dateRange={dashboardDateModeResult}
              selectedDate={dashboardStartDate}
              selectedEndDate={dashboardEndDate}
            />
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-6">
            {/* Statistik Transaksi */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Pendapatan</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{formatCurrency(totalRevenue)}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Order</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{totalOrders}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Orderan Lunas</CardTitle>
                  <CheckSquare className="h-4 w-4 text-emerald-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-emerald-600">{completedPayments}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Orderan Belum Lunas</CardTitle>
                  <Clock className="h-4 w-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{incompletePayments}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Belum Dibayar</CardTitle>
                  <XCircle className="h-4 w-4 text-red-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{unpaidOrders}</div>
                </CardContent>
              </Card>
            </div>

            {/* Search Bar Transaksi */}
            <div className="flex items-center justify-between bg-white p-4 rounded-lg border">
              <div className="flex items-center gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Cari orderan atau customer..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Transaction Table */}
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  Daftar Pembayaran Orderan ({filteredTransactions.length})
                </h3>
              </div>
              <DataTable
                data={filteredTransactions}
                columns={transactionColumns}
                loading={isLoading}
                emptyMessage="Tidak ada pembayaran yang ditemukan"
              />
            </div>
          </div>
        )}

        {/* Tab Content - Penjualan Kasir */}
        {activeTab === 'cashier' && (
          <div className="space-y-6">
            {/* Statistik Penjualan Kasir */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Penjualan</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(filteredCashierTransactions.reduce((sum, t) => sum + (Number(t.sub_total) || 0), 0))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Transaksi</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{filteredCashierTransactions.length}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Diskon</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">
                    {formatCurrency(filteredCashierTransactions.reduce((sum, t) => sum + (Number(t.discount) || 0), 0))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Pajak</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-purple-600">
                    {formatCurrency(filteredCashierTransactions.reduce((sum, t) => sum + (Number(t.ppn) || 0), 0))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Search Bar Penjualan Kasir */}
            <div className="flex items-center justify-between bg-white p-4 rounded-lg border">
              <div className="flex items-center gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Cari kode transaksi, item, atau tanggal..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Penjualan Kasir Table */}
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  Daftar Penjualan Kasir ({filteredCashierTransactions.length})
                </h3>
              </div>
              <DataTable
                data={filteredCashierTransactions}
                columns={cashierColumns}
                loading={cashierLoading}
                emptyMessage="Tidak ada penjualan kasir yang ditemukan"
              />
            </div>
          </div>
        )}

        {/* Tab Content - Piutang */}
        {activeTab === 'piutang' && (
          <div className="space-y-6">
            {/* Statistik Piutang */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Piutang</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">{formatCurrency(totalPiutang)}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Order</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{totalPiutangOrders}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Piutang Baru</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{recentOrders}</div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Piutang Lama</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{overdueOrders}</div>
                </CardContent>
              </Card>
            </div>

            {/* Search Bar Piutang */}
            <div className="flex items-center justify-between bg-white p-4 rounded-lg border">
              <div className="flex items-center gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Cari orderan, customer, atau nomor order..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Piutang Table */}
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  Daftar Piutang ({filteredPiutang.length})
                </h3>
              </div>
              <DataTable
                data={filteredPiutang}
                columns={piutangColumns}
                loading={isLoading}
                emptyMessage="Tidak ada piutang yang ditemukan"
              />
            </div>
          </div>
        )}

        {/* Tab Pengeluaran */}
        {activeTab === 'pengeluaran' && (
          <div className="space-y-6">
            {/* Statistik Pengeluaran */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Pengeluaran</CardTitle>
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(expenses.reduce((sum, e) => sum + Number(e.amount), 0))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Hari Ini</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">
                    {formatCurrency(
                      expenses
                        .filter(e => e.expense_date === new Date().toISOString().slice(0, 10))
                        .reduce((sum, e) => sum + Number(e.amount), 0)
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Bulan Ini</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">
                    {formatCurrency(
                      expenses
                        .filter(e => {
                          const expDate = new Date(e.expense_date);
                          const now = new Date();
                          return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
                        })
                        .reduce((sum, e) => sum + Number(e.amount), 0)
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Jumlah Transaksi</CardTitle>
                  <FileText className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-600">{expenses.length}</div>
                </CardContent>
              </Card>
            </div>

            {/* Search Bar & Add Button */}
            <div className="flex items-center justify-between bg-white p-4 rounded-lg border">
              <div className="flex items-center gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Cari pengeluaran..."
                    className="pl-10"
                    value={expenseSearchTerm}
                    onChange={(e) => setExpenseSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <Button
                onClick={() => {
                  setEditingExpense(null);
                  setShowExpenseModal(true);
                }}
                className="bg-[#0050C8] hover:bg-[#003a9b] text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Tambah Pengeluaran
              </Button>
            </div>

            {/* Expense Table */}
            <div className="bg-white rounded-lg border shadow-sm">
              <div className="p-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">
                  Daftar Pengeluaran ({expenses.filter(e =>
                    e.expense_code.toLowerCase().includes(expenseSearchTerm.toLowerCase()) ||
                    e.category.toLowerCase().includes(expenseSearchTerm.toLowerCase()) ||
                    (e.description || '').toLowerCase().includes(expenseSearchTerm.toLowerCase())
                  ).length})
                </h3>
              </div>
              <DataTable
                data={expenses.filter(e =>
                  e.expense_code.toLowerCase().includes(expenseSearchTerm.toLowerCase()) ||
                  e.category.toLowerCase().includes(expenseSearchTerm.toLowerCase()) ||
                  (e.description || '').toLowerCase().includes(expenseSearchTerm.toLowerCase())
                )}
                columns={[
                  {
                    key: 'expense_code' as keyof Expense,
                    label: 'Kode',
                    render: (_value: any, row: Expense) => (
                      <span className="font-medium text-blue-600">{row.expense_code}</span>
                    ),
                  },
                  {
                    key: 'expense_date' as keyof Expense,
                    label: 'Tanggal',
                    render: (_value: any, row: Expense) => (
                      <span>{new Date(row.expense_date).toLocaleDateString('id-ID')}</span>
                    ),
                  },
                  {
                    key: 'category' as keyof Expense,
                    label: 'Kategori',
                    render: (_value: any, row: Expense) => (
                      <span className="px-2 py-1 bg-gray-100 rounded-full text-sm">{row.category}</span>
                    ),
                  },
                  {
                    key: 'description' as keyof Expense,
                    label: 'Deskripsi',
                    render: (_value: any, row: Expense) => (
                      <span className="text-gray-600">{row.description || '-'}</span>
                    ),
                  },
                  {
                    key: 'amount' as keyof Expense,
                    label: 'Jumlah',
                    render: (_value: any, row: Expense) => (
                      <span className="font-semibold text-red-600">{formatCurrency(Number(row.amount))}</span>
                    ),
                  },
                  {
                    key: 'payment_method' as keyof Expense,
                    label: 'Metode',
                    render: (_value: any, row: Expense) => (
                      <span className="capitalize">{row.payment_method || '-'}</span>
                    ),
                  },
                  {
                    key: 'id' as keyof Expense,
                    label: 'Aksi',
                    render: (_value: any, row: Expense) => (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingExpense(row);
                            setShowExpenseModal(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            if (confirm('Apakah Anda yakin ingin menghapus pengeluaran ini?')) {
                              deleteExpense(row.id);
                            }
                          }}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ),
                  },
                ]}
                loading={expensesLoading}
                emptyMessage="Tidak ada pengeluaran yang ditemukan"
              />
            </div>
          </div>
        )}
      </div>

      {/* Expense Form Modal */}
      <ExpenseFormModal
        isOpen={showExpenseModal}
        onClose={() => {
          setShowExpenseModal(false);
          setEditingExpense(null);
        }}
        onSubmit={(data) => {
          if (editingExpense) {
            updateExpense({ id: editingExpense.id, data });
          } else {
            createExpense(data);
          }
          setShowExpenseModal(false);
          setEditingExpense(null);
        }}
        editingExpense={editingExpense}
        isSubmitting={isCreatingExpense}
      />

      {/* Print Overlay */}
      {
        printOrderData && (
          <PrintOverlay
            isOpen={showPrintOverlay}
            onClose={handlePrintOverlayClose}
            onPrint={handlePrintSuccess}
            title="Print Nota"
            printType="nota"
            orderData={{
              orderNumber: printOrderData.order_number,
              customerName: printOrderData.customer_name,
              totalAmount: Number(printOrderData.total_amount) || 0,
              desain: Number(printOrderData.jasa_desain) || 0,
              biayaLainnya: Number(printOrderData.biaya_lain) || 0,
              downPayment: Number((printOrderData as any).down_payment) || 0,
              pelunasan: Number((printOrderData as any).pelunasan) || 0,
              ppn: Number((printOrderData as any).ppn) || 0,
              discount: Number((printOrderData as any).discount) || 0,
              taxChecked: (printOrderData as any).tax_checked || false,
              paymentType: (printOrderData as any).payment_type || '-',
              estimasi: printOrderData.estimasi,
              estimasiWaktu: printOrderData.waktu,
              komputer: printOrderData.admin?.nama,
              admin: printOrderData.admin?.nama,
              desainer: printOrderData.desainer?.nama,
            }}
            orderList={(printOrderData.order_items || []).map((item: any) => {
              // Convert product code to product name if needed (for backward compatibility)
              const product = products?.find(p => p.kode === item.item_name);
              const displayName = product?.nama || item.item_name; // Use product name if found, otherwise use existing value

              return {
                id: item.id,
                item: displayName,
                quantity: Number(item.quantity) || 0,
                subTotal: Number(item.sub_total) || 0,
                ukuran: {
                  panjang: item.panjang,
                  lebar: item.lebar,
                },
                description: item.description,
                finishing: item.finishing,
              };
            })}
          />
        )
      }

      {/* Modal Pelunasan */}
      <Dialog open={showPelunasanModal} onOpenChange={setShowPelunasanModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCardIcon className="w-5 h-5 text-green-600" />
              Aksi Pelunasan - {selectedCustomer}
            </DialogTitle>
          </DialogHeader>
          
          {/* Refresh button */}
          <div className="flex justify-end pb-2">
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const fresh = await refetch();
                const freshData = fresh.data || orders;
                const items = getCustomerUnpaidItems(freshData, selectedCustomer);
                setCustomerOrderItems(items);
              }}
              className="text-xs"
            >
              <RefreshCw className="w-3 h-3 mr-2" />
              Refresh Data
            </Button>
          </div>

          <div className="space-y-6">
                 {/* Ringkasan Orderan Customer */}
                 <div className="bg-gray-50 p-4 rounded-lg">
                   <h3 className="font-semibold text-lg mb-3">Ringkasan Orderan Customer</h3>
                   <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                     <div className="text-center">
                       <div className="text-2xl font-bold text-blue-600">{customerOrderItems.length}</div>
                       <div className="text-sm text-gray-600">Total Item</div>
                     </div>
                     <div className="text-center">
                       <div className="text-2xl font-bold text-purple-600">
                         {selectedItemIds.length}
                       </div>
                       <div className="text-sm text-gray-600">Dipilih</div>
                     </div>
                     <div className="text-center">
                       <div className="text-2xl font-bold text-red-600">
                         {formatCurrency(customerOrderItems.reduce((sum: number, item: any) => {
                           const remaining = Number(item.remaining_payment) || 0;
                           return sum + remaining;
                         }, 0))}
                       </div>
                       <div className="text-sm text-gray-600">Total Sisa Pembayaran</div>
                     </div>
                     <div className="text-center">
                       <div className="text-2xl font-bold text-green-600">
                         {formatCurrency(pelunasanAmount)}
                       </div>
                       <div className="text-sm text-gray-600">Jumlah Bayar</div>
                     </div>
                   </div>
                 </div>

            {/* Daftar Pembelian */}
            <div>
               <h3 className="font-semibold text-lg mb-3">Daftar Pembelian</h3>
               <div className="border rounded-lg overflow-hidden">
                 <table className="w-full">
                   <thead className="bg-gray-50">
                     <tr>
                       <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">
                         <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                             checked={customerOrderItems.length > 0 && selectedItemIds.length === customerOrderItems.length && customerOrderItems.length > 0}
                             onChange={(e) => {
                               if (e.target.checked) {
                                 const allItemIds = customerOrderItems.map((item: any) => item.id);
                                 setSelectedItemIds(allItemIds);
                               } else {
                                 setSelectedItemIds([]);
                               }
                             }}
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                            />
                         </label>
                       </th>
                       <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">No Order</th>
                       <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Tanggal</th>
                       <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Nama Item</th>
                       <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Deskripsi</th>
                       <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Qty</th>
                       <th className="px-4 py-3 text-left text-sm font-medium text-gray-700">Sub Total</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-gray-200">
                     {customerOrderItems.map((item: any, index: number) => {
                       const isChecked = selectedItemIds.includes(item.id);

                       return (
                         <tr key={`${item.order_id}-${item.id}`} className="hover:bg-gray-50">
                           <td className="px-4 py-3">
                             <label className="flex items-center gap-2 cursor-pointer">
                               <input
                                 type="checkbox"
                                 checked={isChecked}
                                 onChange={() => {
                                   if (isChecked) {
                                     setSelectedItemIds(selectedItemIds.filter(id => id !== item.id));
                                   } else {
                                     setSelectedItemIds([...selectedItemIds, item.id]);
                                   }
                                 }}
                                 className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                               />
                             </label>
                           </td>
                           <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.order_number}</td>
                           <td className="px-4 py-3 text-sm text-gray-700">
                             {item.tanggal ? formatDate(item.tanggal) : '-'}
                           </td>
                           <td className="px-4 py-3 text-sm text-gray-900 font-medium">{item.item_name || '-'}</td>
                           <td className="px-4 py-3 text-sm text-gray-600 max-w-xs truncate">{item.description || '-'}</td>
                           <td className="px-4 py-3 text-sm text-gray-700">{item.quantity || 0}</td>
                           <td className="px-4 py-3 text-sm font-bold text-blue-600">{formatCurrency(Number(item.sub_total) || 0)}</td>
                         </tr>
                       );
                     })}
                   </tbody>
                   <tfoot className="bg-gray-50">
                     <tr>
                       <td colSpan={6} className="px-4 py-3 text-right text-sm font-semibold text-gray-700">
                         Total Sub Total:
                       </td>
                       <td className="px-4 py-3 text-sm font-bold text-blue-600">
                         {formatCurrency(
                           customerOrderItems.reduce((total: number, item: any) => {
                             return selectedItemIds.includes(item.id)
                               ? total + (Number(item.sub_total) || 0)
                               : total;
                           }, 0)
                         )}
                       </td>
                     </tr>
                   </tfoot>
                 </table>
               </div>
             </div>

            {/* Form Pelunasan */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Form Pelunasan</h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="pelunasanAmount">Jumlah Pelunasan</Label>
                  <Input
                    id="pelunasanAmount"
                    type="number"
                    value={pelunasanAmount}
                    onChange={(e) => setPelunasanAmount(Number(e.target.value))}
                    className="mt-1"
                    placeholder="0"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    {selectedItemIds.length > 0
                      ? `Total ${selectedItemIds.length} item yang dipilih`
                      : 'Pilih item terlebih dahulu atau masukkan jumlah manual'}
                  </p>
                </div>

                <div>
                  <Label htmlFor="pelunasanPaymentMethod">Metode Pembayaran</Label>
                  <Select value={pelunasanPaymentMethodId} onValueChange={setPelunasanPaymentMethodId}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Pilih metode pembayaran" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentTypes.map((pt: any) => (
                        <SelectItem key={pt.id} value={pt.id}>
                          {pt.payment_method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="pelunasanNote">Catatan Pelunasan</Label>
                  <Textarea
                    id="pelunasanNote"
                    value={pelunasanNote}
                    onChange={(e) => setPelunasanNote(e.target.value)}
                    className="mt-1"
                    placeholder="Catatan tambahan untuk pelunasan..."
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                variant="outline"
                onClick={() => setShowPelunasanModal(false)}
                className="flex items-center gap-2"
              >
                <X className="w-4 h-4" />
                Batal
              </Button>
              <Button
                onClick={handleSubmitPelunasan}
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <CreditCardIcon className="w-4 h-4" />
                Simpan Pelunasan
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div >
  );
};

export default TransactionPage;
