import React, { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart
} from 'recharts';

import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Download,
  FileDown,
  FileSpreadsheet,
  FileText,
  Search,
  Calendar,
  Receipt,
  BarChart3,
  ChevronDown,
  Loader2,
  RefreshCw,
  SlidersHorizontal,
  Edit,
  XCircle,
  Printer,
  Package,
  TrendingUp,
  DollarSign,
  CreditCard,
  Users,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  List,
  FileCheck
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePaymentTypes } from '@/hooks/usePaymentTypes';
import { useToast } from '@/hooks/use-toast';
import { getStrukSettings } from '@/utils/strukSettings';
import { getNotaSettings } from '@/utils/notaSettings';
import { cashierTransactionElectronService } from '@/services/cashierTransactionElectronService';
import { databaseService } from '@/services/databaseService';
import { useOrders } from '@/hooks/useOrders';
import { useOrderStatus } from '@/hooks/useOrderStatus';
import { useProducts } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { formatCurrency } from '@/utils/formatters';

import { useQuery } from '@tanstack/react-query';
import { databaseManager } from '@/lib/database-manager';
import RequestOrderModal from '@/components/RequestOrderModal';
import { ShiftHistoryTab } from '@/components/report/ShiftHistoryTab';
import { useCashierTransaction } from '@/hooks/use-cashier-transaction';

// Import libraries for export functionality
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const Report = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dateFilter, setDateFilter] = useState('all');
  const [customDateRange, setCustomDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({ from: undefined, to: undefined });

  // Search state - separate for each tab
  const [searchTerm, setSearchTerm] = useState({
    dailyOrders: '',
    sales: '',
    transactions: '',
    cashier: ''
  });
  const [statusFilter, setStatusFilter] = useState('all');

  // Dashboard date filter state
  const [dashboardDateFilter, setDashboardDateFilter] = useState<'today' | 'yesterday' | '7days' | 'thisMonth' | 'lastMonth' | 'custom'>('today');
  const [dashboardCustomDateRange, setDashboardCustomDateRange] = useState<{
    from: Date | undefined;
    to: Date | undefined;
  }>({ from: undefined, to: undefined });
  const [dashboardDateMode, setDashboardDateMode] = useState<'single' | 'range'>('single');
  const [dashboardSingleDate, setDashboardSingleDate] = useState<Date | undefined>(new Date());

  // Dashboard filter state
  const [dashboardCategoryFilter, setDashboardCategoryFilter] = useState('all');
  const [dashboardPaymentStatusFilter, setDashboardPaymentStatusFilter] = useState('all');
  const [dashboardCashierFilter, setDashboardCashierFilter] = useState('all');
  const [dashboardSearchTerm, setDashboardSearchTerm] = useState('');
  const [showAllTransactions, setShowAllTransactions] = useState(false);
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [showAllProductsByRevenue, setShowAllProductsByRevenue] = useState(false);
  const [showAllProductsInChart, setShowAllProductsInChart] = useState(false);
  const [transactionLimit, setTransactionLimit] = useState(10);
  const [salesTableLimit, setSalesTableLimit] = useState(10);

  // Dashboard pagination state
  const [dashboardReceivablesPage, setDashboardReceivablesPage] = useState(1);
  const [dashboardTransactionsPage, setDashboardTransactionsPage] = useState(1);
  const [dashboardReceivablesPageSize] = useState(10);
  const [dashboardTransactionsPageSize] = useState(15);

  // State for edit modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedOrderForEdit, setSelectedOrderForEdit] = useState<any>(null);

  // State for view order items modal
  const [isViewItemsModalOpen, setIsViewItemsModalOpen] = useState(false);
  const [selectedOrderForItems, setSelectedOrderForItems] = useState<any>(null);

  // Filter state - separate for each tab
  const [filterOpen, setFilterOpen] = useState({
    dailyOrders: false,
    sales: false,
    transactions: false,
    cashier: false
  });
  const [dateMode, setDateMode] = useState({
    dailyOrders: 'single' as 'single' | 'range',
    sales: 'single' as 'single' | 'range',
    transactions: 'single' as 'single' | 'range',
    cashier: 'single' as 'single' | 'range'
  });
  const [singleDate, setSingleDate] = useState({
    dailyOrders: new Date() as Date | undefined,
    sales: undefined as Date | undefined,
    transactions: undefined as Date | undefined,
    cashier: new Date() as Date | undefined
  });
  const [range, setRange] = useState({
    dailyOrders: { from: undefined as Date | undefined, to: undefined as Date | undefined },
    sales: { from: undefined as Date | undefined, to: undefined as Date | undefined },
    transactions: { from: undefined as Date | undefined, to: undefined as Date | undefined },
    cashier: { from: undefined as Date | undefined, to: undefined as Date | undefined }
  });
  const [filterField, setFilterField] = useState({
    dailyOrders: 'tanggal',
    sales: 'tanggal',
    transactions: 'tanggal',
    cashier: 'transaction_code'
  });
  const [filterValue, setFilterValue] = useState({
    dailyOrders: '',
    sales: '',
    transactions: '',
    cashier: ''
  });

  // Cashier filter state (matching Transaction.tsx)
  const [cashierFilter, setCashierFilter] = useState('all');
  const [cashierFilterField, setCashierFilterField] = useState('transaction_code');
  const [cashierFilterValue, setCashierFilterValue] = useState('');

  // Dashboard table pagination state
  const [dashboardCategoryPageSize, setDashboardCategoryPageSize] = useState(20);
  const [dashboardCategoryPage, setDashboardCategoryPage] = useState(1);
  const [dashboardProductPageSize, setDashboardProductPageSize] = useState(20);
  const [dashboardProductPage, setDashboardProductPage] = useState(1);

  const { toast } = useToast();
  const { orders, isLoading, refetch, isFetching } = useOrders({ enableAutoRefresh: false });
  const { data: orderStatuses, isLoading: statusesLoading } = useOrderStatus();
  const { data: products, isLoading: productsLoading } = useProducts();
  const { data: categories, isLoading: categoriesLoading } = useCategories();
  const { data: paymentTypes = [] } = usePaymentTypes();
  const { 
    transactions: cashierTransactions = [], 
    loading: cashierLoading, 
    fetchCashierTransactions 
  } = useCashierTransaction();

  // State for cashier transactions data
  const [cashierData, setCashierData] = useState<any[]>([]);
  const [isLoadingCashier, setIsLoadingCashier] = useState(false);

  // Fetch cashier transactions on component mount and when filters change
  useEffect(() => {
    const loadCashierData = async () => {
      // Skip redundant fetch if already loading or dashboard data exists
      if (isLoadingCashier) return;
      
      setIsLoadingCashier(true);
      try {
        // Fetch SEMUA data cashier transactions (tidak ada limit)
        await fetchCashierTransactions(99999, 0);
      } catch (error) {
        console.error('Error fetching cashier transactions:', error);
      } finally {
        setIsLoadingCashier(false);
      }
    };

    loadCashierData();
  }, [fetchCashierTransactions]); // Reduced dependencies to prevent redundant fetches on tab switch

  // Update cashierData when cashierTransactions changes
  useEffect(() => {
    setCashierData(cashierTransactions);
  }, [cashierTransactions]);

  // Data loaded effect
  useEffect(() => {
    // Data has been loaded
  }, [products, categories, categoriesLoading, orders]);

  // Reset dashboard pagination when date filter changes
  useEffect(() => {
    setDashboardCategoryPage(1);
    setDashboardProductPage(1);
  }, [dashboardDateFilter, dashboardCustomDateRange, dashboardSingleDate]);
  const { data: dbInfo } = useQuery({
    queryKey: ['database-info'],
    queryFn: async () => {
      return await databaseManager.getInfo();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Function to handle edit order
  const handleEditOrder = (order: any) => {
    // Validate order data
    if (!order || !order.order_number) {
      toast({
        title: "Error",
        description: "Data order tidak valid",
        variant: "destructive"
      });
      return;
    }

    // Set the selected order and open modal

    // Set the selected order and open modal
    setSelectedOrderForEdit(order);
    setIsEditModalOpen(true);
  };

  // Function to close edit modal
  const handleCloseEditModal = () => {
    // Close modal and clear data
    setIsEditModalOpen(false);
    setSelectedOrderForEdit(null);
  };

  // Function to handle view order items
  const handleViewOrderItems = (order: any) => {
    // Set the selected order and open modal
    setSelectedOrderForItems(order);
    setIsViewItemsModalOpen(true);
  };

  // Function to close view items modal
  const handleCloseViewItemsModal = () => {
    // Close modal and clear data
    setIsViewItemsModalOpen(false);
    setSelectedOrderForItems(null);
  };

  // Reset filter field when tab changes to ensure it's appropriate for the current tab
  useEffect(() => {
    const defaultFields = {
      'daily-orders': 'tanggal', // Keep date filter for daily orders
      'sales': 'tanggal',
      'transactions': 'tanggal'
    };

    setFilterField(prev => ({
      ...prev,
      [activeTab === 'daily-orders' ? 'dailyOrders' :
        activeTab === 'sales' ? 'sales' : 'transactions']: defaultFields[activeTab as keyof typeof defaultFields]
    }));

    // Also reset filter values when tab changes, but preserve date for daily orders
    setFilterValue(prev => ({
      ...prev,
      [activeTab === 'daily-orders' ? 'dailyOrders' :
        activeTab === 'sales' ? 'sales' : 'transactions']: ''
    }));
  }, [activeTab]);

  // Set default filter only when component first mounts (not when switching tabs)
  useEffect(() => {
    // Only set default filter for daily orders when component first loads
    // This ensures the filter doesn't reset when switching between tabs
    const hasInitialized = sessionStorage.getItem('dailyOrdersFilterInitialized');

    if (!hasInitialized) {
      setSingleDate(prev => ({
        ...prev,
        dailyOrders: new Date()
      }));
      setFilterField(prev => ({
        ...prev,
        dailyOrders: 'tanggal'
      }));

      // Mark as initialized
      sessionStorage.setItem('dailyOrdersFilterInitialized', 'true');
    }
  }, []); // Empty dependency array means this only runs once when component mounts

  // Restore filter state when returning to this page
  useEffect(() => {
    // Get stored filter state from sessionStorage for each tab
    const storedDailyOrdersDate = sessionStorage.getItem('reportDailyOrdersDate');
    const storedSalesDate = sessionStorage.getItem('reportSalesDate');
    const storedTransactionsDate = sessionStorage.getItem('reportTransactionsDate');

    // Restore daily orders filter
    if (storedDailyOrdersDate) {
      setSingleDate(prev => ({
        ...prev,
        dailyOrders: new Date(storedDailyOrdersDate)
      }));
    }

    // Restore sales filter
    if (storedSalesDate) {
      setSingleDate(prev => ({
        ...prev,
        sales: new Date(storedSalesDate)
      }));
    }

    // Restore transactions filter
    if (storedTransactionsDate) {
      setSingleDate(prev => ({
        ...prev,
        transactions: new Date(storedTransactionsDate)
      }));
    }
  }, []);

  // Save filter state when it changes (for restoration when returning to page)
  useEffect(() => {
    if (singleDate.dailyOrders) {
      sessionStorage.setItem('reportDailyOrdersDate', singleDate.dailyOrders.toISOString());
    }
    if (singleDate.sales) {
      sessionStorage.setItem('reportSalesDate', singleDate.sales.toISOString());
    }
    if (singleDate.transactions) {
      sessionStorage.setItem('reportTransactionsDate', singleDate.transactions.toISOString());
    }
  }, [singleDate]);

  // Helper function to check if date matches filter
  const matchesDateFilter = (orderDate: string) => {
    if (!orderDate) return false;

    const today = new Date();
    const orderDateObj = new Date(orderDate);

    // Normalize dates to start of day for accurate comparison
    const normalizeDate = (date: Date) => {
      const normalized = new Date(date);
      normalized.setHours(0, 0, 0, 0);
      return normalized;
    };

    const normalizedToday = normalizeDate(today);
    const normalizedOrderDate = normalizeDate(orderDateObj);

    // Check custom date range first
    if (dateFilter === 'custom' && customDateRange.from) {
      const fromDate = normalizeDate(customDateRange.from);
      const toDate = customDateRange.to ? normalizeDate(customDateRange.to) : fromDate;
      return normalizedOrderDate >= fromDate && normalizedOrderDate <= toDate;
    }

    switch (dateFilter) {
      case 'all':
        return true; // Show all orders regardless of date
      case 'today':
        return normalizedOrderDate.getTime() === normalizedToday.getTime();
      case 'yesterday': {
        const yesterday = new Date(normalizedToday);
        yesterday.setDate(normalizedToday.getDate() - 1);
        return normalizedOrderDate.getTime() === yesterday.getTime();
      }
      case 'week': {
        const weekStart = new Date(normalizedToday);
        weekStart.setDate(normalizedToday.getDate() - normalizedToday.getDay());
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekStart.getDate() + 6);
        return normalizedOrderDate >= weekStart && normalizedOrderDate <= weekEnd;
      }
      case 'month':
        return normalizedOrderDate.getMonth() === normalizedToday.getMonth() &&
          normalizedOrderDate.getFullYear() === normalizedToday.getFullYear();
      case 'quarter': {
        const currentQuarter = Math.floor(normalizedToday.getMonth() / 3);
        const orderQuarter = Math.floor(normalizedOrderDate.getMonth() / 3);
        return orderQuarter === currentQuarter &&
          normalizedOrderDate.getFullYear() === normalizedToday.getFullYear();
      }
      case 'year':
        return normalizedOrderDate.getFullYear() === normalizedToday.getFullYear();
      default:
        return true;
    }
  };

  // Dashboard date filter helper
  const matchesDashboardDateFilter = (orderDate: string) => {
    if (!orderDate) return false;

    const today = new Date();
    const orderDateObj = new Date(orderDate);

    const normalizeDate = (date: Date) => {
      const normalized = new Date(date);
      normalized.setHours(0, 0, 0, 0);
      return normalized;
    };

    const normalizedToday = normalizeDate(today);
    const normalizedOrderDate = normalizeDate(orderDateObj);

    switch (dashboardDateFilter) {
      case 'today':
        return normalizedOrderDate.getTime() === normalizedToday.getTime();
      case 'yesterday': {
        const yesterday = new Date(normalizedToday);
        yesterday.setDate(normalizedToday.getDate() - 1);
        return normalizedOrderDate.getTime() === yesterday.getTime();
      }
      case '7days': {
        const weekAgo = new Date(normalizedToday);
        weekAgo.setDate(normalizedToday.getDate() - 6);
        return normalizedOrderDate >= weekAgo && normalizedOrderDate <= normalizedToday;
      }
      case 'thisMonth':
        return normalizedOrderDate.getMonth() === normalizedToday.getMonth() &&
          normalizedOrderDate.getFullYear() === normalizedToday.getFullYear();
      case 'lastMonth': {
        const lastMonth = new Date(normalizedToday);
        lastMonth.setMonth(normalizedToday.getMonth() - 1);
        return normalizedOrderDate.getMonth() === lastMonth.getMonth() &&
          normalizedOrderDate.getFullYear() === lastMonth.getFullYear();
      }
      case 'custom': {
        if (dashboardCustomDateRange.from) {
          const fromDate = normalizeDate(dashboardCustomDateRange.from);
          const toDate = dashboardCustomDateRange.to ? normalizeDate(dashboardCustomDateRange.to) : fromDate;
          return normalizedOrderDate >= fromDate && normalizedOrderDate <= toDate;
        }
        if (dashboardSingleDate) {
          const singleNormalized = normalizeDate(dashboardSingleDate);
          return normalizedOrderDate.getTime() === singleNormalized.getTime();
        }
        return true;
      }
      default:
        return true;
    }
  };

  // Helper function to get current search term based on active tab
  const getCurrentSearchTerm = () => {
    switch (activeTab) {
      case 'daily-orders':
        return searchTerm.dailyOrders;
      case 'sales':
        return searchTerm.sales;
      case 'transactions':
        return searchTerm.transactions;
      default:
        return '';
    }
  };

  // Helper function to update current search term based on active tab
  const setCurrentSearchTerm = (value: string) => {
    switch (activeTab) {
      case 'daily-orders':
        setSearchTerm(prev => ({ ...prev, dailyOrders: value }));
        break;
      case 'sales':
        setSearchTerm(prev => ({ ...prev, sales: value }));
        break;
      case 'transactions':
        setSearchTerm(prev => ({ ...prev, transactions: value }));
        break;
    }
  };

  // Enhanced filtering logic for each tab
  const getFilteredData = useMemo(() => {
    if (!orders) return { dailyOrders: [], sales: [], transactions: [] };

    // Dashboard-specific fast filter
    if (activeTab === 'dashboard') {
      const dashboardOrders = orders.filter(order => matchesDashboardDateFilter(order.created_at || ''));
      return {
        dailyOrders: dashboardOrders,
        sales: dashboardOrders,
        transactions: dashboardOrders
      };
    }

    const baseFiltered = orders.filter(order => {
      // Global search filter - different logic for each tab
      const currentSearchTerm = getCurrentSearchTerm();
      let matchesSearch = true;

      if (currentSearchTerm && currentSearchTerm.trim() !== '') {
        const searchLower = currentSearchTerm.toLowerCase();

        if (activeTab === 'sales') {
          // For sales tab, search in products and categories
          matchesSearch = order.order_items?.some(item => {
            if (products && item.item_name) {
              const product = products.find(p => p.kode === item.item_name);
              if (product) {
                // Search in product name
                if (product.nama && product.nama.toLowerCase().includes(searchLower)) return true;
                // Search in product code
                if (product.kode && product.kode.toLowerCase().includes(searchLower)) return true;
                // Search in category
                if (product.category_id && categories && categories.length > 0) {
                  const category = categories.find(c => c.id === product.category_id);
                  if (category && category.category_name.toLowerCase().includes(searchLower)) return true;
                }
                // Search in jenis (fallback)
                if (product.jenis && product.jenis.toLowerCase().includes(searchLower)) return true;
              }
            }
            // Fallback to item name
            return item.item_name && item.item_name.toLowerCase().includes(searchLower);
          }) || false;
        } else {
          // For other tabs, search in order number and customer name
          matchesSearch =
            order.order_number?.toLowerCase().includes(searchLower) ||
            order.customer_name?.toLowerCase().includes(searchLower);
        }
      }

      // Global status filter
      const actualStatus = order.order_statuses?.name || 'Unknown';
      const matchesStatus = statusFilter === 'all' ||
        actualStatus.toLowerCase() === statusFilter.toLowerCase();

      // Global date filter - use dashboard filter for dashboard tab, global filter for others
      let matchesDate = matchesDateFilter(order.created_at || '');
      if (activeTab === 'dashboard') {
        matchesDate = matchesDashboardDateFilter(order.created_at || '');
      }

      return matchesSearch && matchesStatus && matchesDate;
    });



    // Tab-specific filtering
    const dailyOrdersFiltered = baseFiltered.filter(order => {
      // Skip daily-orders-specific date filter when on dashboard tab (use dashboard date filter instead)
      if (activeTab !== 'dashboard' && filterField.dailyOrders === 'tanggal') {
        if (dateMode.dailyOrders === 'single' && singleDate.dailyOrders) {
          const orderDate = new Date(order.created_at || '');
          const filterDate = new Date(singleDate.dailyOrders);
          return orderDate.toDateString() === filterDate.toDateString();
        } else if (dateMode.dailyOrders === 'range' && range?.dailyOrders?.from && range?.dailyOrders?.to) {
          const orderDate = new Date(order.created_at || '');
          const fromDate = new Date(range.dailyOrders.from);
          const toDate = new Date(range.dailyOrders.to);
          return orderDate >= fromDate && orderDate <= toDate;
        }
      } else if (filterField.dailyOrders === 'order_number' && filterValue.dailyOrders) {
        return order.order_number?.toLowerCase().includes(filterValue.dailyOrders.toLowerCase());
      } else if (filterField.dailyOrders === 'customer_name' && filterValue.dailyOrders) {
        return order.customer_name?.toLowerCase().includes(filterValue.dailyOrders.toLowerCase());
      } else if (filterField.dailyOrders === 'estimasi' && filterValue.dailyOrders) {
        // Handle estimasi date filtering
        if (dateMode.dailyOrders === 'single' && singleDate.dailyOrders) {
          const estimasiDate = new Date(order.estimasi || '');
          const filterDate = new Date(singleDate.dailyOrders);
          return estimasiDate.toDateString() === filterDate.toDateString();
        } else if (dateMode.dailyOrders === 'range' && range?.dailyOrders?.from && range?.dailyOrders?.to) {
          const estimasiDate = new Date(order.estimasi || '');
          const fromDate = new Date(range.dailyOrders.from);
          const toDate = new Date(range.dailyOrders.to);
          return estimasiDate >= fromDate && estimasiDate <= toDate;
        }
      } else if (filterField.dailyOrders === 'order_status' && filterValue.dailyOrders) {
        return order.order_statuses?.name?.toLowerCase().includes(filterValue.dailyOrders.toLowerCase());
      } else if (filterField.dailyOrders === 'desainer' && filterValue.dailyOrders) {
        return order.desainer?.nama?.toLowerCase().includes(filterValue.dailyOrders.toLowerCase());
      }

      return true;
    });

    const salesFiltered = baseFiltered.filter(order => {
      // Skip sales-specific date filter when on dashboard tab (use dashboard date filter instead)
      if (activeTab !== 'dashboard' && filterField.sales === 'tanggal') {
        if (dateMode.sales === 'single' && singleDate.sales) {
          const orderDate = new Date(order.created_at || '');
          const filterDate = new Date(singleDate.sales);
          return orderDate.toDateString() === filterDate.toDateString();
        } else if (dateMode.sales === 'range' && range?.sales?.from && range?.sales?.to) {
          const orderDate = new Date(order.created_at || '');
          const fromDate = new Date(range.sales.from);
          const toDate = new Date(range.sales.to);
          return orderDate >= fromDate && orderDate <= toDate;
        }
      } else if (filterField.sales === 'product_name' && filterValue.sales) {
        return order.order_items?.some(item => {
          if (products && item.item_name) {
            const product = products.find(p => p.kode === item.item_name);
            const productName = product?.nama || product?.kode || item.item_name;
            const matches = productName.toLowerCase().includes(filterValue.sales.toLowerCase());
            return matches;
          }
          return item.item_name?.toLowerCase().includes(filterValue.sales.toLowerCase());
        });
      } else if (filterField.sales === 'category' && filterValue.sales) {
        const filterLower = filterValue.sales.toLowerCase().trim();

        // Check if this order has any items that match the category filter
        const hasMatchingItems = order.order_items?.some(item => {


          if (products && item.item_name) {
            const product = products.find(p => p.kode === item.item_name);


            if (product) {
              // Priority 1: Get category from categories table using category_id
              if (product.category_id && categories && categories.length > 0) {
                const category = categories.find(c => c.id === product.category_id);


                if (category && category.category_name) {
                  const categoryName = category.category_name.toLowerCase();
                  const matches = categoryName.includes(filterLower) || filterLower.includes(categoryName);
                  if (matches) {
                    return true;
                  }
                }
              }

              // Priority 2: Try to match jenis with existing category names (case-insensitive)
              if (product.jenis && product.jenis.trim() !== '' && categories && categories.length > 0) {


                // Try exact match first
                let matchedCategory = categories.find(c =>
                  c.category_name.toLowerCase() === product.jenis.toLowerCase()
                );

                // If no exact match, try partial match
                if (!matchedCategory) {
                  matchedCategory = categories.find(c =>
                    c.category_name.toLowerCase().includes(product.jenis.toLowerCase()) ||
                    product.jenis.toLowerCase().includes(c.category_name.toLowerCase())
                  );
                }

                if (matchedCategory && matchedCategory.category_name) {
                  const matchedCategoryName = matchedCategory.category_name.toLowerCase();
                  const matches = matchedCategoryName.includes(filterLower) || filterLower.includes(matchedCategoryName);
                  if (matches) {
                    return true;
                  }
                }
              }

              // Priority 3: Use jenis as fallback (only if no category found)
              if (product.jenis && product.jenis.trim() !== '') {
                const jenisLower = product.jenis.toLowerCase();
                const matches = jenisLower.includes(filterLower) || filterLower.includes(jenisLower);
                if (matches) {
                  return true;
                }
              }
            }
          }
          return false;
        });


        return hasMatchingItems;
      }

      return true;
    });



    const transactionsFiltered = baseFiltered.filter(order => {
      // Skip transactions-specific date filter when on dashboard tab (use dashboard date filter instead)
      if (activeTab !== 'dashboard' && filterField.transactions === 'tanggal') {
        if (dateMode.transactions === 'single' && singleDate.transactions) {
          const filterDate = new Date(singleDate.transactions);
          const filterDateStr = filterDate.toDateString();

          // Gunakan payment_update untuk filtering transaksi
          const paymentUpdateDate = new Date(order.payment_update || order.created_at || '');
          return paymentUpdateDate.toDateString() === filterDateStr;
        } else if (dateMode.transactions === 'range' && range?.transactions?.from && range?.transactions?.to) {
          const fromDate = new Date(range.transactions.from);
          const toDate = new Date(range.transactions.to);

          // Gunakan payment_update untuk filtering transaksi
          const paymentUpdateDate = new Date(order.payment_update || order.created_at || '');
          return paymentUpdateDate >= fromDate && paymentUpdateDate <= toDate;
        }
      } else if (filterField.transactions === 'order_number' && filterValue.transactions) {
        return order.order_number?.toLowerCase().includes(filterValue.transactions.toLowerCase());
      } else if (filterField.transactions === 'customer_name' && filterValue.transactions) {
        return order.customer_name?.toLowerCase().includes(filterValue.transactions.toLowerCase());
      } else if (filterField.transactions === 'estimasi' && filterValue.transactions) {
        if (dateMode.transactions === 'single' && singleDate.transactions) {
          const estimasiDate = new Date(order.estimasi || '');
          const filterDate = new Date(singleDate.transactions);
          return estimasiDate.toDateString() === filterDate.toDateString();
        } else if (dateMode.transactions === 'range' && range?.transactions?.from && range?.transactions?.to) {
          const estimasiDate = new Date(order.estimasi || '');
          const fromDate = new Date(range.transactions.from);
          const toDate = new Date(range.transactions.to);
          return estimasiDate >= fromDate && estimasiDate <= toDate;
        }
      } else if (filterField.transactions === 'status' && filterValue.transactions) {
        return order.order_statuses?.name?.toLowerCase().includes(filterValue.transactions.toLowerCase());
      } else if (filterField.transactions === 'category' && filterValue.transactions) {
        return order.order_items?.some(item => {
          if (products && item.item_name) {
            const product = products.find(p => p.kode === item.item_name);
            const productName = product?.nama || product?.kode || item.item_name;
            return productName.toLowerCase().includes(filterValue.transactions.toLowerCase());
          }
          return item.item_name?.toLowerCase().includes(filterValue.transactions.toLowerCase());
        });
      } else if (filterField.transactions === 'total' && filterValue.transactions) {
        return order.total_amount?.toString().includes(filterValue.transactions);
      }

      return true;
    });

    return {
      dailyOrders: dailyOrdersFiltered,
      sales: salesFiltered,
      transactions: transactionsFiltered
    };
  }, [orders, searchTerm, statusFilter, dateFilter, customDateRange, filterField, filterValue, dateMode, singleDate, range, products, categories, activeTab, matchesDateFilter, getCurrentSearchTerm]);

  const formattedCashierData = useMemo(() => {
    const normalizeDate = (date: Date) => {
      const normalized = new Date(date);
      normalized.setHours(0, 0, 0, 0);
      return normalized;
    };

    const filtered = cashierData.filter((tx: any) => {
      // 1. Filter by status (cashierFilter)
      if (cashierFilter === 'printed') {
        if (tx.receipt_printed !== true) return false;
      } else if (cashierFilter === 'not_printed') {
        if (tx.receipt_printed) return false;
      } else if (cashierFilter === 'cash') {
        if (tx.payment_method !== 'cash') return false;
      }

      // 2. Date filter
      if (cashierFilterField === 'tanggal') {
        if (dateMode.cashier === 'single' && singleDate.cashier) {
          const tgl = normalizeDate(new Date(tx.created_at));
          const selectedDate = normalizeDate(singleDate.cashier);
          if (tgl.getTime() !== selectedDate.getTime()) return false;
        } else if (dateMode.cashier === 'range' && range?.cashier?.from && range?.cashier?.to) {
          const tgl = normalizeDate(new Date(tx.created_at));
          const fromDate = normalizeDate(range.cashier.from);
          const toDate = normalizeDate(range.cashier.to);
          if (tgl.getTime() < fromDate.getTime() || tgl.getTime() > toDate.getTime()) return false;
        }
      }

      // 3. Field-specific filter
      if (cashierFilterValue.trim() !== '') {
        const filterLower = cashierFilterValue.toLowerCase();
        if (cashierFilterField === 'transaction_code') {
          return (tx.transaction_code || '').toLowerCase().includes(filterLower);
        } else if (cashierFilterField === 'tanggal') {
          return new Date(tx.created_at).toLocaleDateString('id-ID').toLowerCase().includes(filterLower);
        } else if (cashierFilterField === 'payment_method') {
          return (tx.payment_method || '').toLowerCase().includes(filterLower);
        } else if (cashierFilterField === 'product_name') {
          if (Array.isArray(tx.products)) {
            return tx.products.some((p: any) => (p.name || '').toLowerCase().includes(filterLower));
          }
          return false;
        }
      }

      // 4. Global search
      if (searchTerm.cashier.trim() !== '') {
        const searchLower = searchTerm.cashier.toLowerCase();
        const matchesCode = (tx.transaction_code || '').toLowerCase().includes(searchLower);
        const matchesDate = new Date(tx.created_at).toLocaleDateString('id-ID').toLowerCase().includes(searchLower);
        const matchesPayment = (tx.payment_method || '').toLowerCase().includes(searchLower);
        let matchesProduct = false;
        if (Array.isArray(tx.products)) {
          matchesProduct = tx.products.some((p: any) => (p.name || '').toLowerCase().includes(searchLower));
        }
        if (!matchesCode && !matchesDate && !matchesPayment && !matchesProduct) return false;
      }

      return true;
    });

    return filtered.map(tx => ({
      id: tx.transaction_code,
      customer: tx.customer_name || 'Guest',
      orderDate: tx.created_at ? new Date(tx.created_at).toLocaleDateString('id-ID') : new Date().toLocaleDateString('id-ID'),
      paymentMethod: tx.payment_method || 'Cash',
      totalAmount: tx.sub_total || 0,
      products: tx.products || [],
      customerName: tx.customer_name || 'Guest',
      created_at: tx.created_at,
      receipt_printed: tx.receipt_printed || false,
      sub_total: tx.sub_total || 0,
      uang_diterima: tx.uang_diterima || 0,
      uang_kembalian: tx.uang_kembalian || 0,
      ppn: tx.ppn || 0,
      discount: tx.discount || 0,
      shift_id: tx.shift_id,
      transaction_code: tx.transaction_code,
    }));
  }, [cashierData, cashierFilter, cashierFilterField, cashierFilterValue, dateMode.cashier, singleDate.cashier, range.cashier, searchTerm.cashier]);

  // Agregasi produk terjual dari transaksi kasir
  const cashierSalesData = useMemo(() => {
    if (!formattedCashierData || formattedCashierData.length === 0) return [];

    const productSales: Record<string, { quantity: number; revenue: number }> = {};

    formattedCashierData.forEach(tx => {
      if (Array.isArray(tx.products)) {
        tx.products.forEach((p: any) => {
          const name = p.name || 'Produk';
          if (!productSales[name]) {
            productSales[name] = { quantity: 0, revenue: 0 };
          }
          productSales[name].quantity += Number(p.quantity) || 0;
          productSales[name].revenue += Number(p.subtotal) || 0;
        });
      }
    });

    return Object.entries(productSales)
      .map(([product, data]) => ({ product, quantity: data.quantity, revenue: data.revenue }))
      .sort((a, b) => b.quantity - a.quantity);
  }, [formattedCashierData]);

  // Get filter fields for each tab based on active tab
  const getFilterFieldsForTab = (tabName: string) => {
    switch (tabName) {
      case 'daily-orders':
        return [
          { value: 'order_number', label: 'Nomor Orderan' },
          { value: 'customer_name', label: 'Customer' },
          { value: 'tanggal', label: 'Tanggal Order' },
          { value: 'estimasi', label: 'Deadline' },
          { value: 'order_status', label: 'Status Order' },
          { value: 'desainer', label: 'Designer' }
        ];
      case 'sales':
        return [
          { value: 'tanggal', label: 'Tanggal Order' },
          { value: 'product_name', label: 'Produk' },
          { value: 'category', label: 'Kategori' }
        ];
      case 'transactions':
        return [
          { value: 'order_number', label: 'Nomor Orderan' },
          { value: 'customer_name', label: 'Customer' },
          { value: 'tanggal', label: 'Tanggal Order' },
          { value: 'estimasi', label: 'Deadline' },
          { value: 'status', label: 'Status Order' },
          { value: 'category', label: 'Kategori Produk' },
          { value: 'total', label: 'Total Transaksi' }
        ];
      default:
        return [];
    }
  };

  // Get current filter fields based on active tab
  const currentFilterFields = getFilterFieldsForTab(activeTab);

  // Get current filter field and value based on active tab
  const getCurrentFilterField = () => {
    const result = (() => {
      switch (activeTab) {
        case 'daily-orders':
          return filterField.dailyOrders;
        case 'sales':
          return filterField.sales;
        case 'transactions':
          return filterField.transactions;
        default:
          return 'customer_name';
      }
    })();


    return result;
  };

  const getCurrentFilterValue = () => {
    const result = (() => {
      switch (activeTab) {
        case 'daily-orders':
          return filterValue.dailyOrders;
        case 'sales':
          return filterValue.sales;
        case 'transactions':
          return filterValue.transactions;
        default:
          return '';
      }
    })();


    return result;
  };

  const setCurrentFilterField = (value: string) => {
    switch (activeTab) {
      case 'daily-orders':
        setFilterField(prev => ({ ...prev, dailyOrders: value }));
        break;
      case 'sales':
        setFilterField(prev => {
          const newState = { ...prev, sales: value };
          return newState;
        });
        break;
      case 'transactions':
        setFilterField(prev => ({ ...prev, transactions: value }));
        break;
    }
  };

  const setCurrentFilterValue = (value: string) => {
    switch (activeTab) {
      case 'daily-orders':
        setFilterValue(prev => ({ ...prev, dailyOrders: value }));
        break;
      case 'sales':
        setFilterValue(prev => {
          const newState = { ...prev, sales: value };
          return newState;
        });
        break;
      case 'transactions':
        setFilterValue(prev => ({ ...prev, transactions: value }));
        break;
    }
  };

  // Get current date mode and single date based on active tab
  const getCurrentDateMode = () => {
    switch (activeTab) {
      case 'daily-orders':
        return dateMode.dailyOrders;
      case 'sales':
        return dateMode.sales;
      case 'transactions':
        return dateMode.transactions;
      default:
        return 'single';
    }
  };

  const getCurrentSingleDate = () => {
    switch (activeTab) {
      case 'daily-orders':
        return singleDate.dailyOrders;
      case 'sales':
        return singleDate.sales;
      case 'transactions':
        return singleDate.transactions;
      default:
        return undefined;
    }
  };

  const getCurrentRange = () => {
    switch (activeTab) {
      case 'daily-orders':
        return range.dailyOrders;
      case 'sales':
        return range.sales;
      case 'transactions':
        return range.transactions;
      default:
        return { from: undefined, to: undefined };
    }
  };

  const setCurrentDateMode = (value: 'single' | 'range') => {
    switch (activeTab) {
      case 'daily-orders':
        setDateMode(prev => ({ ...prev, dailyOrders: value }));
        break;
      case 'sales':
        setDateMode(prev => ({ ...prev, sales: value }));
        break;
      case 'transactions':
        setDateMode(prev => ({ ...prev, transactions: value }));
        break;
    }
  };

  const setCurrentSingleDate = (date: Date | undefined) => {
    switch (activeTab) {
      case 'daily-orders':
        setSingleDate(prev => ({ ...prev, dailyOrders: date }));
        break;
      case 'sales':
        setSingleDate(prev => ({ ...prev, sales: date }));
        break;
      case 'transactions':
        setSingleDate(prev => ({ ...prev, transactions: date }));
        break;
    }
  };

  const setCurrentRange = (rangeValue: { from: Date | undefined; to: Date | undefined }) => {
    switch (activeTab) {
      case 'daily-orders':
        setRange(prev => ({ ...prev, dailyOrders: rangeValue }));
        break;
      case 'sales':
        setRange(prev => ({ ...prev, sales: rangeValue }));
        break;
      case 'transactions':
        setRange(prev => ({ ...prev, transactions: rangeValue }));
        break;
    }
  };

  // Check if filter is active for current tab
  const isCurrentFilterActive = () => {
    const currentField = getCurrentFilterField();
    const currentValue = getCurrentFilterValue();
    const currentDateMode = getCurrentDateMode();
    const currentSingleDate = getCurrentSingleDate();
    const currentRange = getCurrentRange();

    if (currentField === 'tanggal') {
      // For date filter, check if there's a specific date selected (not just default today)
      if (currentDateMode === 'single') {
        // Check if single date is set and not just default today
        if (currentSingleDate) {
          const today = new Date();
          const todayStr = today.toDateString();
          const selectedStr = currentSingleDate.toDateString();
          return todayStr !== selectedStr; // Active if not today
        }
      } else if (currentDateMode === 'range') {
        // Check if range is set
        return !!(currentRange.from && currentRange.to);
      }
      return false;
    } else {
      // For other fields, check if value is not empty
      return currentValue.trim() !== '';
    }
  };

  // Check if daily orders filter is active (including default filter)
  const isDailyOrdersFilterActive = () => {
    if (activeTab === 'daily-orders') {
      const currentField = getCurrentFilterField();
      if (currentField === 'tanggal') {
        const currentDateMode = getCurrentDateMode();
        const currentSingleDate = getCurrentSingleDate();
        const currentRange = getCurrentRange();
        return (currentDateMode === 'single' && currentSingleDate) ||
          (currentDateMode === 'range' && currentRange.from && currentRange.to);
      }
    }
    return false;
  };

  // Check if sales filter is active (including default filter)
  const isSalesFilterActive = () => {
    if (activeTab === 'sales') {
      const currentField = getCurrentFilterField();
      if (currentField === 'tanggal') {
        const currentDateMode = getCurrentDateMode();
        const currentSingleDate = getCurrentSingleDate();
        const currentRange = getCurrentRange();
        return (currentDateMode === 'single' && currentSingleDate) ||
          (currentDateMode === 'range' && currentRange.from && currentRange.to);
      } else if (currentField === 'product_name' || currentField === 'category') {
        return getCurrentFilterValue() !== '';
      }
    }
    return false;
  };

  // Check if transactions filter is active (including default filter)
  const isTransactionsFilterActive = () => {
    if (activeTab === 'transactions') {
      const currentField = getCurrentFilterField();
      if (currentField === 'tanggal') {
        const currentDateMode = getCurrentDateMode();
        const currentSingleDate = getCurrentSingleDate();
        const currentRange = getCurrentRange();
        return (currentDateMode === 'single' && currentSingleDate) ||
          (currentDateMode === 'range' && currentRange.from && currentRange.to);
      } else if (currentField === 'customer_name' || currentField === 'category') {
        return getCurrentFilterValue() !== '';
      }
    }
    return false;
  };

  // Dashboard filter helper - check if date matches dashboard filter
  const matchesDashboardFilter = (orderDate: string) => {
    if (!orderDate) return false;

    const today = new Date();
    const orderDateObj = new Date(orderDate);

    const normalizeDate = (date: Date) => {
      const normalized = new Date(date);
      normalized.setHours(0, 0, 0, 0);
      return normalized;
    };

    const normalizedToday = normalizeDate(today);
    const normalizedOrderDate = normalizeDate(orderDateObj);

    switch (dashboardDateFilter) {
      case 'today':
        return normalizedOrderDate.getTime() === normalizedToday.getTime();
      case 'yesterday': {
        const yesterday = new Date(normalizedToday);
        yesterday.setDate(normalizedToday.getDate() - 1);
        return normalizedOrderDate.getTime() === yesterday.getTime();
      }
      case '7days': {
        const weekAgo = new Date(normalizedToday);
        weekAgo.setDate(normalizedToday.getDate() - 6);
        return normalizedOrderDate >= weekAgo && normalizedOrderDate <= normalizedToday;
      }
      case 'thisMonth':
        return normalizedOrderDate.getMonth() === normalizedToday.getMonth() &&
          normalizedOrderDate.getFullYear() === normalizedToday.getFullYear();
      case 'lastMonth': {
        const lastMonth = new Date(normalizedToday);
        lastMonth.setMonth(normalizedToday.getMonth() - 1);
        return normalizedOrderDate.getMonth() === lastMonth.getMonth() &&
          normalizedOrderDate.getFullYear() === lastMonth.getFullYear();
      }
      case 'custom': {
        if (dashboardCustomDateRange.from) {
          const fromDate = normalizeDate(dashboardCustomDateRange.from);
          const toDate = dashboardCustomDateRange.to ? normalizeDate(dashboardCustomDateRange.to) : fromDate;
          return normalizedOrderDate >= fromDate && normalizedOrderDate <= toDate;
        }
        if (dashboardSingleDate) {
          const singleNormalized = normalizeDate(dashboardSingleDate);
          return normalizedOrderDate.getTime() === singleNormalized.getTime();
        }
        return true;
      }
      default:
        return true;
    }
  };

  const getOrderItemSubTotal = (item: any) => {
    const storedSubTotal = Number(item?.sub_total || item?.total_price || 0);
    if (storedSubTotal > 0) return storedSubTotal;
    const qty = Number(item?.quantity) || 0;
    const unitPrice = Number(item?.unit_price || item?.price || 0);
    return qty * unitPrice;
  };

  const getPaymentMethodName = (rawVal: any) => {
    if (!rawVal) return 'Cash';

    // 1. Coba cari di master data menggunakan ID atau string sebagai key
    if (paymentTypes) {
      const match = paymentTypes.find((pt: any) => 
        pt.id === rawVal || 
        pt.payment_method?.toLowerCase() === String(rawVal).toLowerCase().trim() ||
        pt.code?.toLowerCase() === String(rawVal).toLowerCase().trim()
      );
      if (match) return match.payment_method;
    }
    
    // 2. Normalisasi fallback dan standarisasi
    const valStr = String(rawVal).toLowerCase().trim();
    if (['tunai', 'cash', 'kas'].includes(valStr)) return 'Cash';
    if (['transfer', 'bca', 'mandiri', 'bri', 'bni', 'bank'].some(k => valStr.includes(k))) return 'Transfer';
    if (valStr.includes('qris')) return 'QRIS';
    
    return valStr.charAt(0).toUpperCase() + valStr.slice(1);
  };

  // Alias agar aman jika ada pemanggilan getMethod
  const getMethod = getPaymentMethodName;

  const getOrderPaidAmountInDashboardPeriod = (order: any) => {
    const downPayment = Number(order.down_payment || 0);
    const pelunasan = Number(order.pelunasan || 0);
    const totalAmount = Number(order.total_amount || 0);

    if (activeTab !== 'dashboard') {
      return (downPayment + pelunasan > 0) ? (downPayment + pelunasan) : totalAmount;
    }

    let paidInPeriod = 0;
    if (downPayment > 0) {
      const dpDate = order.dp_payment_date || order.created_at || order.tanggal || '';
      if (matchesDashboardDateFilter(dpDate)) paidInPeriod += downPayment;
    }
    if (pelunasan > 0) {
      const pelunasanDate = order.pelunasan_payment_date || order.payment_update || order.updated_at || order.created_at || '';
      if (matchesDashboardDateFilter(pelunasanDate)) paidInPeriod += pelunasan;
    }

    // Fallback: Jika tanggal order cocok dan belum terhitung lewat tanggal pembayaran spesifik:
    if (matchesDashboardDateFilter(order.created_at || order.tanggal || '') && paidInPeriod === 0) {
      if (downPayment + pelunasan > 0) {
        paidInPeriod = downPayment + pelunasan;
      } else if (totalAmount > 0 && Number(order.remaining_payment || 0) === 0) {
        paidInPeriod = totalAmount;
      }
    }

    return paidInPeriod;
  };

  // Get category from product using smart matching
  const getItemCategory = (itemName: string) => {
    if (!itemName || !products || !categories) return 'Lainnya';
    const name = String(itemName).trim();
    if (!name) return 'Lainnya';
    const nameLower = name.toLowerCase();

    // Orderan menyimpan nama produk, Kasir sering menyimpan kode — cocokkan keduanya
    let product = products.find(p => p.nama && p.nama.trim() === name);
    if (!product) {
      product = products.find(p => p.kode && p.kode === name);
    }
    if (!product) {
      product = products.find(p => p.nama && p.nama.toLowerCase() === nameLower);
    }
    if (!product) {
      product = products.find(p => p.kode && (p.kode.includes(name) || name.includes(p.kode)));
    }
    if (!product) {
      product = products.find(p => p.nama && p.nama.toLowerCase().includes(nameLower));
    }
    if (!product) {
      product = products.find(p => p.nama && nameLower.includes(p.nama.toLowerCase()));
    }
    
    if (product) {
      if (product.category_id && categories.length > 0) {
        const category = categories.find(c => c.id === product.category_id);
        if (category && category.category_name) return String(category.category_name).trim();
      }
      if (product.jenis && product.jenis.trim() !== '' && categories.length > 0) {
        let matchedCategory = categories.find(c =>
          c.category_name.toLowerCase().trim() === product.jenis.toLowerCase().trim()
        );
        if (!matchedCategory) {
          matchedCategory = categories.find(c =>
            c.category_name.toLowerCase().includes(product.jenis.toLowerCase().trim()) ||
            product.jenis.toLowerCase().includes(c.category_name.toLowerCase().trim())
          );
        }
        if (matchedCategory && matchedCategory.category_name) return String(matchedCategory.category_name).trim();
      }
      if (product.jenis && product.jenis.trim() !== '') return String(product.jenis).trim();
    }
    return 'Lainnya';
  };

  // Helper to resolve category for an order item
  const resolveOrderItemCategory = (item: any) => {
    if (item?.category && String(item.category).trim()) {
      return String(item.category).trim();
    }
    if (item?.category_name && String(item.category_name).trim()) {
      return String(item.category_name).trim();
    }
    if (item?.kategori && String(item.kategori).trim()) {
      return String(item.kategori).trim();
    }

    if (item?.product_id && products && categories) {
      const prod = products.find((p: any) => p.id === item.product_id);
      if (prod && prod.category_id) {
        const cat = categories.find((c: any) => c.id === prod.category_id);
        if (cat && cat.category_name) return String(cat.category_name).trim();
      }
    }

    const itemName = item?.item_name || item?.item || item?.name || item?.product_name || '';
    return getItemCategory(itemName);
  };

  // Normalize category to main groups: Percetakan, Fotocopy, ATK
  const normalizeCategoryGroup = (category: string) => {
    const cat = category.toLowerCase();
    if (cat.includes('cetak') || cat.includes('print') || cat.includes('percetakan') || cat.includes('desain') || cat.includes('banner') || cat.includes('spanduk') || cat.includes('stiker') || cat.includes('kartu')) {
      return 'Percetakan';
    }
    if (cat.includes('foto') || cat.includes('copy') || cat.includes('fotocopy') || cat.includes('fotokopi')) {
      return 'Fotocopy';
    }
    if (cat.includes('atk') || cat.includes('alat tulis') || cat.includes('kertas') || cat.includes('pulpen') || cat.includes('pensil') || cat.includes('buku') || cat.includes('map') || cat.includes('spidol') || cat.includes('penghapus') || cat.includes('penggaris')) {
      return 'ATK';
    }
    return 'Lainnya';
  };

  // Helper function to get product category with smart matching
  const getProductCategory = (itemName: string, products: any[], categories: any[]) => {
    // Strategy 1: Try exact match with kode
    let product = products.find(p => p.kode === itemName);

    // Strategy 2: Try partial match with kode
    if (!product) {
      product = products.find(p => p.kode.includes(itemName) || itemName.includes(p.kode));
    }

    // Strategy 3: Try match with nama
    if (!product) {
      product = products.find(p => p.nama && p.nama.toLowerCase().includes(itemName.toLowerCase()));
    }

    // Strategy 4: Try reverse match
    if (!product) {
      product = products.find(p => p.nama && itemName.toLowerCase().includes(p.nama.toLowerCase()));
    }

    if (product) {
      // Priority 1: Get category from categories table using category_id
      if (product.category_id && categories && categories.length > 0) {
        const category = categories.find(c => c.id === product.category_id);
        if (category && category.category_name) {
          return { name: product.nama || product.kode, category: category.category_name };
        }
      }

      // Priority 2: Try to match jenis with existing category names (case-insensitive)
      if (product.jenis && product.jenis.trim() !== '' && categories && categories.length > 0) {
        // Try exact match first
        let matchedCategory = categories.find(c =>
          c.category_name.toLowerCase() === product.jenis.toLowerCase()
        );

        // If no exact match, try partial match
        if (!matchedCategory) {
          matchedCategory = categories.find(c =>
            c.category_name.toLowerCase().includes(product.jenis.toLowerCase()) ||
            product.jenis.toLowerCase().includes(c.category_name.toLowerCase())
          );
        }

        if (matchedCategory && matchedCategory.category_name) {
          return { name: product.nama || product.kode, category: matchedCategory.category_name };
        }
      }

      // Priority 3: Use jenis as fallback (only if no category found)
      if (product.jenis && product.jenis.trim() !== '') {
        return { name: product.nama || product.kode, category: product.jenis };
      }

      // Return product with unknown category
      return { name: product.nama || product.kode, category: 'Kategori Tidak Diketahui' };
    }

    return { name: itemName, category: 'Kategori Tidak Diketahui' };
  };

  const calculateSalesData = () => {
    const filteredSalesOrders = getFilteredData.sales;

    if (!filteredSalesOrders || filteredSalesOrders.length === 0) {
      return [];
    }

    const productSales: { [key: string]: { quantity: number; revenue: number; category: string } } = {};

    filteredSalesOrders.forEach(order => {
      if (order.order_items) {
        order.order_items.forEach(item => {
          if (products && item.item_name) {
            const productInfo = getProductCategory(item.item_name, products, categories || []);

            if (!productSales[productInfo.name]) {
              productSales[productInfo.name] = { quantity: 0, revenue: 0, category: productInfo.category };
            }
            productSales[productInfo.name].quantity += Number(item.quantity) || 0;
            productSales[productInfo.name].revenue += Number(item.sub_total) || 0;
          }
        });
      }
    });



    let filteredProductSales = Object.entries(productSales);

    const currentSearchTerm = searchTerm.sales;
    const currentFilterField = filterField.sales;
    const currentFilterValue = filterValue.sales;


    if (currentSearchTerm && currentSearchTerm.trim() !== '') {
      const searchLower = currentSearchTerm.toLowerCase();
      filteredProductSales = filteredProductSales.filter(([product, data]) => {
        // Search in product name
        if (product.toLowerCase().includes(searchLower)) return true;
        // Search in category
        if (data.category.toLowerCase().includes(searchLower)) return true;
        return false;
      });

    }

    if (currentFilterValue && currentFilterValue.trim() !== '') {
      const filterLower = currentFilterValue.toLowerCase();

      filteredProductSales = filteredProductSales.filter(([product, data]) => {
        if (currentFilterField === 'product_name') {
          const matches = product.toLowerCase().includes(filterLower);
          return matches;
        } else if (currentFilterField === 'category') {
          const matches = data.category.toLowerCase().includes(filterLower);
          return matches;
        }
        return true;
      });

    }

    return filteredProductSales
      .map(([product, data]) => ({
        product,
        category: data.category,
        quantity: data.quantity,
        revenue: data.revenue.toLocaleString('id-ID'),
        growth: '+0%' // You can calculate this vs previous period
      }))
      .sort((a, b) => b.quantity - a.quantity) // Sort by quantity descending
      .slice(0, 10); // Top 10 products
  };

  const salesData = useMemo(() => calculateSalesData(), [
    getFilteredData.sales,
    products,
    categories,
    searchTerm.sales,
    filterField.sales,
    filterValue.sales
  ]);

  const calculateTotals = () => {
    // Optimization: Directly filter based on active tab and memoize
    let dailyOrdersData, salesData, transactionsData;
    
    if (activeTab === 'dashboard') {
      const allOrders = orders || [];
      const dashboardCashier = cashierData.filter(tx => matchesDashboardDateFilter(tx.created_at || tx.tanggal || ''));
      const cashierRevenue = dashboardCashier.reduce((sum, tx) => sum + (Number(tx.sub_total) || 0), 0);
      const cashierItems = dashboardCashier.reduce((sum, tx) => {
        return sum + (Array.isArray(tx.products) ? tx.products.reduce((pSum: number, p: any) => pSum + (Number(p.quantity) || 0), 0) : 0);
      }, 0);

      const ordersWithPaidAmount = allOrders.map(order => ({
        order,
        paidInPeriod: getOrderPaidAmountInDashboardPeriod(order)
      }));

      const filteredOrdersWithPayment = ordersWithPaidAmount.filter(x => x.paidInPeriod > 0);
      
      const ordersRevenueInPeriod = filteredOrdersWithPayment.reduce((sum, x) => sum + x.paidInPeriod, 0);
      const salesRevenue = ordersRevenueInPeriod + cashierRevenue;
      const transactionsRevenue = ordersRevenueInPeriod + cashierRevenue;

      const dailyOrdersRevenue = allOrders
        .filter(order => matchesDashboardDateFilter(order.created_at || order.tanggal || ''))
        .reduce((sum, order) => sum + (order.total_amount || 0), 0);
      const dailyOrdersTotal = allOrders.filter(order => matchesDashboardDateFilter(order.created_at || order.tanggal || '')).length;

      const salesTotal = filteredOrdersWithPayment.length + dashboardCashier.length;
      // Count DP and Pelunasan as separate transactions if both exist and fall in the period
      let calculatedTransactionsTotal = 0;
      filteredOrdersWithPayment.forEach(x => {
        const order = x.order;
        const dp = Number(order.down_payment || 0);
        const pel = Number(order.pelunasan || 0);
        
        if (dp > 0) {
          const dpDate = order.dp_payment_date || order.created_at || order.tanggal || '';
          if (matchesDashboardDateFilter(dpDate)) {
            calculatedTransactionsTotal += 1;
          }
        }
        if (pel > 0) {
          const pelDate = order.pelunasan_payment_date || order.payment_update || order.updated_at || order.created_at || '';
          if (matchesDashboardDateFilter(pelDate)) {
            calculatedTransactionsTotal += 1;
          }
        }
        // Fallback if neither date matched specifically but overall payment matched
        if (dp === 0 && pel === 0 && x.paidInPeriod > 0) {
          calculatedTransactionsTotal += 1;
        }
      });

      const transactionsTotal = calculatedTransactionsTotal + dashboardCashier.length;

      const salesQuantity = filteredOrdersWithPayment.reduce((sum, x) => {
        return sum + (x.order.order_items?.reduce((itemSum: number, item: any) => itemSum + (Number(item.quantity) || 0), 0) || 0);
      }, 0) + cashierItems;

      return {
        dailyOrders: {
          totalOrders: dailyOrdersTotal,
          totalRevenue: dailyOrdersRevenue,
          averagePerOrder: dailyOrdersTotal > 0 ? dailyOrdersRevenue / dailyOrdersTotal : 0
        },
        sales: {
          totalProducts: salesQuantity,
          totalItems: salesQuantity,
          totalRevenue: salesRevenue,
          averagePerProduct: salesQuantity > 0 ? salesRevenue / salesQuantity : 0
        },
        transactions: {
          totalTransactions: transactionsTotal,
          totalRevenue: transactionsRevenue,
          averagePerTransaction: transactionsTotal > 0 ? transactionsRevenue / transactionsTotal : 0
        },
        cashier: {
          totalTransactions: dashboardCashier.length,
          totalRevenue: cashierRevenue,
          averagePerTransaction: dashboardCashier.length > 0 ? cashierRevenue / dashboardCashier.length : 0
        }
      };
    } else {
      dailyOrdersData = getFilteredData.dailyOrders;
      salesData = getFilteredData.sales;
      transactionsData = getFilteredData.transactions;
    }

    const dailyOrdersTotal = dailyOrdersData.length;
    const salesTotal = salesData.length;
    const transactionsTotal = transactionsData.length;

    const dailyOrdersRevenue = dailyOrdersData.reduce((sum, order) => sum + (order.total_amount || 0), 0);
    const salesRevenue = salesData.reduce((sum, order) => sum + (order.total_amount || 0), 0);
    const transactionsRevenue = transactionsData.reduce((sum, order) => sum + (order.total_amount || 0), 0);

    // Calculate total items sold from order items
    const salesQuantity = salesData.reduce((sum, order) => {
      return sum + (order.order_items?.reduce((itemSum, item) => itemSum + (Number(item.quantity) || 0), 0) || 0);
    }, 0);

    // Calculate cashier transaction totals
    const cashierTotalRevenue = cashierData.reduce((sum, tx) => sum + (tx.sub_total || 0), 0);
    const cashierTotalTransactions = cashierData.length;
    const cashierAveragePerTransaction = cashierTotalTransactions > 0 ? cashierTotalRevenue / cashierTotalTransactions : 0;

    return {
      dailyOrders: {
        totalOrders: dailyOrdersTotal,
        totalRevenue: dailyOrdersRevenue,
        averagePerOrder: dailyOrdersTotal > 0 ? dailyOrdersRevenue / dailyOrdersTotal : 0
      },
      sales: {
        totalProducts: salesQuantity,
        totalItems: salesQuantity,
        totalRevenue: salesRevenue,
        averagePerProduct: salesQuantity > 0 ? salesRevenue / salesQuantity : 0
      },
      transactions: {
        totalTransactions: transactionsTotal,
        totalRevenue: transactionsRevenue,
        averagePerTransaction: transactionsTotal > 0 ? transactionsRevenue / transactionsTotal : 0
      },
      cashier: {
        totalTransactions: cashierTotalTransactions,
        totalRevenue: cashierTotalRevenue,
        averagePerTransaction: cashierAveragePerTransaction
      }
    };
  };

  const totals = calculateTotals();

  // ==================== DASHBOARD CALCULATIONS ====================
  // Get filtered orders for dashboard
  const dashboardFilteredOrders = useMemo(() => {
    if (!orders) return [];
    return orders.filter(order => {
      // Date filter
      if (!matchesDashboardFilter(order.created_at || '')) return false;
      
      // Search term
      if (dashboardSearchTerm.trim()) {
        const searchLower = dashboardSearchTerm.toLowerCase();
        const matchesOrderNumber = order.order_number?.toLowerCase().includes(searchLower);
        const matchesCustomer = order.customer_name?.toLowerCase().includes(searchLower);
        const matchesProduct = order.order_items?.some((item: any) => 
          item.item_name?.toLowerCase().includes(searchLower)
        );
        if (!matchesOrderNumber && !matchesCustomer && !matchesProduct) return false;
      }
      
      // Category filter
      if (dashboardCategoryFilter !== 'all') {
        const hasCategory = order.order_items?.some((item: any) => {
          const cat = getItemCategory(item.item_name);
          const group = normalizeCategoryGroup(cat);
          return group === dashboardCategoryFilter;
        });
        if (!hasCategory) return false;
      }
      
      // Payment status filter
      if (dashboardPaymentStatusFilter !== 'all') {
        const downPayment = Number(order.down_payment) || 0;
        const pelunasan = Number(order.pelunasan) || 0;
        const totalAmount = Number(order.total_amount) || 0;
        const totalPaid = downPayment + pelunasan;
        let paymentStatus = 'Belum Dibayar';
        if (totalPaid === 0) paymentStatus = 'Belum Dibayar';
        else if (totalPaid < totalAmount) paymentStatus = 'Belum Lunas';
        else paymentStatus = 'Lunas';
        if (paymentStatus !== dashboardPaymentStatusFilter) return false;
      }
      
      // Cashier filter
      if (dashboardCashierFilter !== 'all') {
        const cashierName = order.desainer?.nama || order.admin?.nama || '';
        if (cashierName !== dashboardCashierFilter) return false;
      }
      
      return true;
    });
  }, [orders, dashboardSearchTerm, dashboardCategoryFilter, dashboardPaymentStatusFilter, dashboardCashierFilter, dashboardDateFilter, dashboardCustomDateRange, dashboardSingleDate, products, categories]);

  // Dashboard summary calculations
  const dashboardSummary = useMemo(() => {
    const filtered = dashboardFilteredOrders;
    
    let omzet = 0;
    let jumlahTransaksi = 0;
    let itemTerjual = 0;
    let pembayaranMasuk = 0;
    let piutang = 0;
    
    // Payment method breakdown
    const paymentMethodBreakdown = {
      Cash: 0,
      QRIS: 0,
      Transfer: 0,
      Piutang: 0
    };
    
    // Category breakdown
    const categoryBreakdown = {
      'Percetakan': { quantity: 0, revenue: 0 },
      'Fotocopy': { quantity: 0, revenue: 0 },
      'ATK': { quantity: 0, revenue: 0 },
      'Lainnya': { quantity: 0, revenue: 0 }
    };
    
    // Product sales for top products
    const productSales: Record<string, { quantity: number; revenue: number }> = {};
    
    // Revenue trend data (by day)
    const revenueTrend: Record<string, number> = {};
    
    // Receivables
    const receivables: any[] = [];
    
    // Transaction details
    const transactions: any[] = [];
    
    filtered.forEach(order => {
      const totalAmount = Number(order.total_amount || 0);
      const downPayment = Number(order.down_payment) || 0;
      const pelunasan = Number(order.pelunasan) || 0;
      const totalPaid = downPayment + pelunasan;
      const remaining = totalAmount - totalPaid;
      
      omzet += totalAmount;
      jumlahTransaksi += 1;
      pembayaranMasuk += totalPaid;
      piutang += Math.max(0, remaining);
      
      // Payment method
      const paymentMethod = order.payment_types?.payment_method || order.payment_type || 'Cash';
      const normalizedPayment = paymentMethod.toLowerCase();
      if (normalizedPayment.includes('qris')) paymentMethodBreakdown.QRIS += totalPaid;
      else if (normalizedPayment.includes('transfer') || normalizedPayment.includes('bank')) paymentMethodBreakdown.Transfer += totalPaid;
      else if (remaining > 0 && totalPaid === 0) paymentMethodBreakdown.Piutang += totalAmount;
      else paymentMethodBreakdown.Cash += totalPaid;
      
      // Category breakdown and product sales
      order.order_items?.forEach((item: any) => {
        const qty = Number(item.quantity) || 0;
        const revenue = Number(item.sub_total || item.total_price || 0) || 0;
        itemTerjual += qty;
        
        const cat = getItemCategory(item.item_name);
        const group = normalizeCategoryGroup(cat);
        if (categoryBreakdown[group]) {
          categoryBreakdown[group].quantity += qty;
          categoryBreakdown[group].revenue += revenue;
        } else {
          categoryBreakdown['Lainnya'].quantity += qty;
          categoryBreakdown['Lainnya'].revenue += revenue;
        }
        
        // Product sales
        const productName = item.item_name || 'Unknown';
        if (!productSales[productName]) {
          productSales[productName] = { quantity: 0, revenue: 0 };
        }
        productSales[productName].quantity += qty;
        productSales[productName].revenue += revenue;
      });
      
      // Revenue trend by date
      const orderDate = order.created_at ? new Date(order.created_at).toLocaleDateString('id-ID') : 'Unknown';
      revenueTrend[orderDate] = (revenueTrend[orderDate] || 0) + totalAmount;
      
      // Receivables
      if (remaining > 0) {
        receivables.push({
          invoice: order.order_number,
          customer: order.customer_name,
          date: order.created_at ? new Date(order.created_at).toLocaleDateString('id-ID') : '-',
          total: totalAmount,
          paid: totalPaid,
          remaining: remaining,
          status: totalPaid === 0 ? 'Belum Dibayar' : 'Belum Lunas'
        });
      }
      
      // Transaction details
      const firstItem = order.order_items?.[0];
      const firstCat = firstItem ? normalizeCategoryGroup(getItemCategory(firstItem.item_name)) : '-';
      transactions.push({
        time: order.created_at ? new Date(order.created_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-',
        invoice: order.order_number,
        customer: order.customer_name,
        category: firstCat,
        total: totalAmount,
        payment: totalPaid,
        remaining: remaining,
        status: totalPaid === 0 ? 'Belum Dibayar' : (totalPaid < totalAmount ? 'Belum Lunas' : 'Lunas')
      });
    });
    
    // Top 5 products by quantity
    const topProductsByQty = Object.entries(productSales)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
    
    // Top 5 products by revenue
    const topProductsByRevenue = Object.entries(productSales)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
    
    // Revenue trend sorted by date
    const trendData = Object.entries(revenueTrend)
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => new Date(a.date.split('/').reverse().join('-')).getTime() - new Date(b.date.split('/').reverse().join('-')).getTime());
    
    // Category comparison for chart
    const categoryChartData = Object.entries(categoryBreakdown)
      .filter(([, data]) => data.quantity > 0 || data.revenue > 0)
      .map(([name, data]) => ({ name, ...data }));
    
    return {
      omzet,
      jumlahTransaksi,
      itemTerjual,
      pembayaranMasuk,
      piutang,
      paymentMethodBreakdown,
      categoryBreakdown,
      categoryChartData,
      topProductsByQty,
      topProductsByRevenue,
      trendData,
      receivables,
      transactions: transactions.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
    };
  }, [dashboardFilteredOrders]);
  const handlePrintSalesReport = async () => {
    const salesOrders = getFilteredData.sales;
    if (!salesOrders || salesOrders.length === 0) {
      toast({
        title: "Tidak Ada Data",
        description: "Tidak ada data penjualan untuk dicetak",
        variant: "destructive"
      });
      return;
    }

    // Get date range from filter for display
    const dateModeSales = dateMode.sales;
    const singleDateSales = singleDate.sales;
    const rangeSales = range.sales;
    
    let dateRangeLabel = '';
    if (dateModeSales === 'single' && singleDateSales) {
      dateRangeLabel = `Tanggal: ${new Date(singleDateSales).toLocaleDateString('id-ID')}`;
    } else if (dateModeSales === 'range' && rangeSales?.from && rangeSales?.to) {
      dateRangeLabel = `Periode: ${new Date(rangeSales.from).toLocaleDateString('id-ID')} - ${new Date(rangeSales.to).toLocaleDateString('id-ID')}`;
    } else {
      dateRangeLabel = 'Semua Periode';
    }

    // Calculate payment breakdown from filtered sales orders
    const paymentBreakdown: Record<string, number> = {};
    let totalTransactions = 0;
    let totalRevenue = 0;

    salesOrders.forEach(order => {
      const paymentType = order.payment_types?.payment_method || order.payment_type || 'Tunai';
      const amount = Number(order.total_amount || 0);
      paymentBreakdown[paymentType] = (paymentBreakdown[paymentType] || 0) + amount;
      totalRevenue += amount;
      totalTransactions++;
    });

    // Calculate category sales
    const categoryMap: Record<string, { quantity: number; revenue: number }> = {};
    
    salesOrders.forEach(order => {
      order.order_items?.forEach(item => {
        const categoryName = resolveOrderItemCategory(item);
        const itemQty = Number(item.quantity) || 0;
        const itemRevenue = Number(item.sub_total || item.total_price || 0) || 0;

        if (!categoryMap[categoryName]) {
          categoryMap[categoryName] = { quantity: 0, revenue: 0 };
        }
        categoryMap[categoryName].quantity += itemQty;
        categoryMap[categoryName].revenue += itemRevenue;
      });
    });

    const sortedCategories = Object.entries(categoryMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue);

    // Get struk settings for logo and header
    const strukSettings = getStrukSettings();
    const paperWidth = 80;
    const printableWidth = paperWidth - 4;
    const marginSide = 2;

    const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(Math.round(n));
    const fmtQty = (n: number) => n.toString();

    const html = `
<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>Laporan Penjualan</title>
<style>
  @page { margin: 0; size: ${paperWidth}mm auto; }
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
  .container { width: 100%; margin: 0 auto; }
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
  <div class="center bold" style="font-size:12px;">LAPORAN PENJUALAN</div>
  <div class="separator-solid"></div>

  <div class="row"><span>${dateRangeLabel}</span></div>
  <div class="row"><span>Dicetak:</span><span>${new Date().toLocaleString('id-ID')}</span></div>

  <div class="separator"></div>
  <div class="section-title">Pendapatan Per Metode Pembayaran</div>
  ${Object.entries(paymentBreakdown).length > 0
                    ? Object.entries(paymentBreakdown).map(([method, amount]) =>
                        `<div class="row"><span>${method}:</span><span>Rp ${fmt(amount)}</span></div>`
                    ).join('')
                    : `<div class="row"><span>Tunai:</span><span>Rp ${fmt(0)}</span></div>`}
  <div class="separator"></div>
  <div class="row-bold">
    <span>Total Pendapatan:</span>
    <span>Rp ${fmt(totalRevenue)}</span>
  </div>
  <div class="row"><span>Total Transaksi:</span><span>${totalTransactions} trx</span></div>

  <div class="separator"></div>
  <div class="section-title">Penjualan Per Kategori</div>
  <div class="product-row bold" style="border-bottom:1px solid #ccc;padding-bottom:2px;margin-bottom:4px;">
    <span class="product-name">Kategori</span>
    <span class="product-qty">Qty</span>
    <span class="product-rev">Pendapatan</span>
  </div>
  ${sortedCategories.length > 0
                    ? sortedCategories.map(c =>
                        `<div class="product-row">
          <span class="product-name">${c.name}</span>
          <span class="product-qty">${fmtQty(c.quantity)}</span>
          <span class="product-rev">Rp ${fmt(c.revenue)}</span>
        </div>`
                    ).join('')
                    : '<div class="row"><span style="color:#888;">Tidak ada data</span></div>'}

  <div class="separator-solid"></div>
  <div class="row-bold"><span>Total Qty:</span><span>${fmtQty(sortedCategories.reduce((s, c) => s + c.quantity, 0))}</span></div>
  <div class="row-bold"><span>Total Pendapatan:</span><span>Rp ${fmt(sortedCategories.reduce((s, c) => s + c.revenue, 0))}</span></div>

  <div class="footer">
    Dicetak: ${new Date().toLocaleString('id-ID')}<br/>
    Terima kasih
  </div>
  </div>
</body>
</html>`;

    // Try native electron print, fallback to window.open
    try {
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
      toast({
        title: "Berhasil",
        description: "Laporan penjualan dikirim ke printer",
      });
    } catch (err) {
      console.error('Print sales report error:', err);
      toast({
        title: "Gagal",
        description: "Gagal mencetak laporan penjualan",
        variant: "destructive"
      });
    }
  };

  // Calculate category sales data for dashboard
  const categorySalesData = useMemo(() => {
    const categoryMap: Record<string, { quantity: number; revenue: number; orderCount: number }> = {};

    const addToCategory = (categoryName: string, quantity: number, revenue: number) => {
      if (!categoryName || categoryName === 'undefined') return;
      const cleanName = categoryName.trim();
      if (!categoryMap[cleanName]) {
        categoryMap[cleanName] = { quantity: 0, revenue: 0, orderCount: 0 };
      }
      categoryMap[cleanName].quantity += quantity;
      categoryMap[cleanName].revenue += revenue;
      categoryMap[cleanName].orderCount += 1;
    };

    const resolveCashierCategory = (p: any) => {
      if (p?.category && String(p.category).trim()) {
        return String(p.category).trim();
      }
      const productName = p?.name || p?.nama || '';
      const productCode = p?.code || p?.kode || '';
      const product = products?.find(prod =>
        (productCode && (prod.kode === productCode || prod.nama === productCode)) ||
        (productName && (prod.nama === productName || prod.kode === productName)) ||
        (prod.nama && productName && prod.nama.toLowerCase() === String(productName).toLowerCase())
      );
      if (product && product.category_id && categories) {
        const cat = categories.find(c => c.id === product.category_id);
        if (cat && cat.category_name) return String(cat.category_name).trim();
      }
      return getItemCategory(productName || productCode);
    };

    // 1. Orderan: dashboard memakai tanggal pembayaran (DP/pelunasan), bukan hanya created_at
    const salesOrders = activeTab === 'dashboard'
      ? orders || []
      : getFilteredData.sales;

    salesOrders.forEach(order => {
      // Pastikan orderan yang diproses adalah yang sudah ada pembayaran atau sudah selesai (bukan sekadar orderan baru)
      // Logika di bawah sudah menghitung paidInPeriod, jadi ini aman.
      
      let paidInPeriod = 0;
      const dp = Number(order.down_payment || 0);
      const pelunasan = Number(order.pelunasan || 0);
      const totalAmount = Number(order.total_amount || 0);

      if (activeTab === 'dashboard') {
        const dpDate = order.dp_payment_date || order.created_at || order.tanggal || '';
        const pelunasanDate = order.pelunasan_payment_date || order.payment_update || order.updated_at || order.created_at || '';

        if (dp > 0 && matchesDashboardDateFilter(dpDate)) paidInPeriod += dp;
        if (pelunasan > 0 && matchesDashboardDateFilter(pelunasanDate)) paidInPeriod += pelunasan;

        // Fallback: Jika tanggal order cocok dan belum terhitung lewat tanggal pembayaran spesifik:
        if (paidInPeriod === 0 && matchesDashboardDateFilter(order.created_at || order.tanggal || '')) {
          if (dp + pelunasan > 0) {
            paidInPeriod = dp + pelunasan;
          } else if (totalAmount > 0 && Number(order.remaining_payment || 0) === 0) {
            paidInPeriod = totalAmount;
          }
        }
      } else {
        paidInPeriod = (dp + pelunasan > 0) ? (dp + pelunasan) : totalAmount;
      }

      if (paidInPeriod <= 0) return;

      const items = order.order_items || [];
      if (items.length === 0) {
        addToCategory('Lainnya', 1, paidInPeriod);
        return;
      }

      const itemsTotal = items.reduce((sum: number, item: any) => sum + getOrderItemSubTotal(item), 0);
      const allocationBase = itemsTotal > 0 ? itemsTotal : totalAmount;

      items.forEach((item: any) => {
        const categoryName = resolveOrderItemCategory(item);
        const itemSubTotal = getOrderItemSubTotal(item);
        const proportion = allocationBase > 0
          ? itemSubTotal / allocationBase
          : (1 / items.length);
        addToCategory(categoryName, Number(item.quantity) || 0, paidInPeriod * proportion);
      });
    });

    // 2. Kasir: Include cashier transactions for all tabs
    const filteredCashier = activeTab === 'dashboard'
      ? cashierData.filter(tx => matchesDashboardDateFilter(tx.created_at || tx.tanggal || ''))
      : cashierData.filter(tx => matchesDateFilter(tx.created_at || tx.tanggal || ''));

    filteredCashier.forEach(tx => {
      let productsList = tx.products;
      if (typeof productsList === 'string') {
        try { productsList = JSON.parse(productsList); } catch (e) { productsList = []; }
      }
      if (Array.isArray(productsList)) {
        productsList.forEach((p: any) => {
          const categoryName = resolveCashierCategory(p);
          addToCategory(categoryName, Number(p.quantity) || 0, Number(p.subtotal) || 0);
        });
      }
    });

    return Object.entries(categoryMap)
      .map(([name, data]) => ({
        name,
        quantity: data.quantity,
        revenue: data.revenue,
        orderCount: data.orderCount,
        averagePrice: data.quantity > 0 ? data.revenue / data.quantity : 0
      }))
      .filter(row => row.revenue > 0 || row.quantity > 0)
      .sort((a, b) => b.revenue - a.revenue);
  }, [orders, getFilteredData.sales, categories, products, cashierData, activeTab, dashboardDateFilter, dashboardCustomDateRange, dashboardSingleDate, dateFilter, customDateRange, singleDate]);

  // Calculate product sales data for dashboard
  const productSalesData = useMemo(() => {
    const salesOrders = getFilteredData.sales;
    const productMap: Record<string, { quantity: number; revenue: number; orderCount: number; category: string }> = {};

    salesOrders.forEach(order => {
      order.order_items?.forEach(item => {
        const productCode = item.item_name;
        const product = products?.find(p => p.kode === productCode);
        const productName = product?.nama || productCode || 'Unknown Product';
        const categoryName = product && product.category_id 
          ? categories?.find(c => c.id === product.category_id)?.category_name || 'Tanpa Kategori'
          : 'Tanpa Kategori';
        const itemQty = Number(item.quantity) || 0;
        const itemRevenue = Number(item.total_price || item.price || 0) || 0;

        if (!productMap[productName]) {
          productMap[productName] = { quantity: 0, revenue: 0, orderCount: 0, category: categoryName };
        }
        productMap[productName].quantity += itemQty;
        productMap[productName].revenue += itemRevenue;
        productMap[productName].orderCount += 1;
      });
    });

    return Object.entries(productMap)
      .map(([name, data]) => ({
        name,
        category: data.category,
        quantity: data.quantity,
        revenue: data.revenue,
        orderCount: data.orderCount,
        averagePrice: data.quantity > 0 ? data.revenue / data.quantity : 0
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [getFilteredData.sales, products, categories]);

  const formatDateRange = () => {
    if (dateFilter === 'custom' && customDateRange.from) {
      if (customDateRange.to) {
        return `${customDateRange.from.toLocaleDateString('id-ID')} - ${customDateRange.to.toLocaleDateString('id-ID')}`;
      }
      return customDateRange.from.toLocaleDateString('id-ID');
    }

    switch (dateFilter) {
      case 'all': return 'Semua Order';
      case 'today': return 'Hari Ini';
      case 'yesterday': return 'Kemarin';
      case 'week': return 'Minggu Ini';
      case 'month': return 'Bulan Ini';
      case 'quarter': return 'Kuartal Ini';
      case 'year': return 'Tahun Ini';
      default: return 'Semua Tanggal';
    }
  };

  // Handle calendar date selection
  const handleCalendarSelect = (range: { from: Date | undefined; to: Date | undefined } | undefined) => {
    if (range) {
      setCustomDateRange(range);
      setDateFilter('custom');
    }
  };

  // Handle date filter change
  const handleDateFilterChange = (value: string) => {
    setDateFilter(value);
  };

  // Use filtered transaction data
  const transactionData = getFilteredData.transactions
    .filter(order => {
      // Filter untuk hanya menampilkan orderan yang memenuhi kriteria tertentu
      const status = order.order_statuses?.name || '';
      const hasDownPayment = Number(order.down_payment) > 0;
      const hasPelunasan = Number(order.pelunasan) > 0;
      const notaPrinted = order.receipt_printed === true;

      // Kriteria: status Done/Selesai-Diambil, sudah DP, sudah pelunasan, atau nota sudah di print
      return (
        status.toLowerCase().includes('done') ||
        status.toLowerCase().includes('selesai') ||
        status.toLowerCase().includes('diambil') ||
        hasDownPayment ||
        hasPelunasan ||
        notaPrinted
      );
    })
    .map(order => ({
      id: order.order_number || 'N/A',
      customer: order.customer_name || 'N/A',
      // Gunakan payment_update untuk tanggal transaksi
      date: order.payment_update ? new Date(order.payment_update).toLocaleDateString('id-ID') :
        (order.created_at ? new Date(order.created_at).toLocaleDateString('id-ID') : 'N/A'),
      status: order.order_statuses?.name || 'Unknown',
      category: (() => {
        const firstItem = order.order_items?.[0];
        if (!firstItem) return 'N/A';

        // Get the actual product name from products database
        let itemName = 'N/A';

        if (products && firstItem.item_name) {
          const product = products.find(p => p.kode === firstItem.item_name);
          if (product) {
            itemName = product.nama || product.kode || 'N/A';
          } else {
            // Fallback to item_name if product not found in database
            itemName = firstItem.item_name;
          }
        }

        return itemName;
      })(),
      paymentStatus: (() => {
        // Use the same payment status logic as Transaction page
        const uangMuka = Number(order.down_payment) || 0;
        const pelunasan = Number(order.pelunasan) || 0;
        const totalOrder = Number(order.total_amount) || 0;

        if (totalOrder <= 0) return 'N/A';

        if (uangMuka === 0 && pelunasan === 0) return 'Belum Dibayar';
        else if (uangMuka + pelunasan < totalOrder) return 'Belum Lunas';
        else if (uangMuka + pelunasan >= totalOrder) return 'Lunas';
        else return 'Belum Dibayar';
      })(),
      downPayment: Number(order.down_payment) || 0,
      pelunasan: Number(order.pelunasan) || 0,
      total: Number(order.total_amount || 0),
      // Tambahkan informasi tanggal order asli vs tanggal pembayaran
      orderDate: order.created_at ? new Date(order.created_at).toLocaleDateString('id-ID') : 'N/A',
      paymentDate: order.payment_update ? new Date(order.payment_update).toLocaleDateString('id-ID') : 'N/A',
    }));

  // Total pendapatan khusus untuk laporan transaksi (hanya dari transactionData yang tampil)
  const transactionsReportTotalRevenue = useMemo(() => {
    try {
      return transactionData.reduce((sum, tx) => {
        // Handle both string and number types
        const totalValue = typeof tx.total === 'string'
          ? Number(tx.total.replace(/[^\d.-]/g, ''))
          : Number(tx.total);
        return sum + (isNaN(totalValue) ? 0 : totalValue);
      }, 0);
    } catch {
      return 0;
    }
  }, [transactionData]);

  const handleExport = (format: string) => {
    try {
      let dataToExport: any[] = [];
      let fileName = '';
      let headers: string[] = [];

      // Prepare data based on active tab
      switch (activeTab) {
        case 'daily-orders':
          dataToExport = getFilteredData.dailyOrders.map(order => ({
            'Nomor Order': order.order_number || 'N/A',
            'Customer': order.customer_name || 'N/A',
            'Tanggal Order': order.created_at ? new Date(order.created_at).toLocaleDateString('id-ID') : 'N/A',
            'Deadline': order.estimasi ? new Date(order.estimasi).toLocaleDateString('id-ID') : '-',
            'Status': order.order_statuses?.name || 'Unknown',
            'Designer': order.desainer?.nama || '-',
            'Total Amount': order.total_amount || 0
          }));
          fileName = `laporan-order-harian-${new Date().toISOString().split('T')[0]}`;
          headers = ['Nomor Order', 'Customer', 'Tanggal Order', 'Deadline', 'Status', 'Designer', 'Total Amount'];
          break;

        case 'sales':
          dataToExport = salesData.map(item => ({
            'Produk': item.product,
            'Kategori': item.category,
            'Jumlah Terjual': item.quantity,
            'Pendapatan': item.revenue,
            'Pertumbuhan': item.growth
          }));
          fileName = `laporan-penjualan-${new Date().toISOString().split('T')[0]}`;
          headers = ['Produk', 'Kategori', 'Jumlah Terjual', 'Pendapatan', 'Pertumbuhan'];
          break;

        case 'transactions':
          dataToExport = transactionData.map(transaction => ({
            'ID Order': transaction.id,
            'Customer': transaction.customer,
            'Tanggal Order': transaction.orderDate,
            'Tanggal Pembayaran': transaction.date,
            'Kategori': transaction.category,
            'Status': transaction.status,
            'Status Pembayaran': transaction.paymentStatus,
            'DP': transaction.downPayment,
            'Pelunasan': transaction.pelunasan,
            'Total': transaction.total
          }));
          fileName = `laporan-transaksi-${new Date().toISOString().split('T')[0]}`;
          headers = ['ID Order', 'Customer', 'Tanggal Order', 'Tanggal Pembayaran', 'Kategori', 'Status', 'Status Pembayaran', 'DP', 'Pelunasan', 'Total'];
          break;

        case 'cashier-transactions':
          // Add new case for cashier transactions
          dataToExport = formattedCashierData.map((tx: any) => ({
            'ID Transaksi': tx.id,
            'Kode Transaksi': tx.transaction_code,
            'Customer': tx.customerName,
            'Produk': tx.products?.map(p => `${p.name} (${p.quantity}x)`).join(', ') || '',
            'Jumlah Item': tx.products?.length || 0,
            'Subtotal': tx.sub_total,
            'Uang Diterima': tx.uang_diterima,
            'Uang Kembalian': tx.uang_kembalian,
            'PPN': tx.ppn,
            'Diskon': tx.discount,
            'Metode Pembayaran': tx.paymentMethod,
            'Nota Tercetak': tx.receipt_printed ? 'Ya' : 'Tidak',
            'Tanggal': tx.orderDate,
            'Shift ID': tx.shift_id || ''
          }));
          fileName = `laporan-transaksi-kasir-${new Date().toISOString().split('T')[0]}`;
          headers = [
            'ID Transaksi',
            'Kode Transaksi',
            'Customer',
            'Produk',
            'Jumlah Item',
            'Subtotal',
            'Uang Diterima',
            'Uang Kembalian',
            'PPN',
            'Diskon',
            'Metode Pembayaran',
            'Nota Tercetak',
            'Tanggal',
            'Shift ID'
          ];
          break;

        default:
          dataToExport = [];
          fileName = `laporan-${new Date().toISOString().split('T')[0]}`;
          headers = [];
      }

      if (dataToExport.length === 0) {
        toast({
          title: "Tidak Ada Data",
          description: "Tidak ada data untuk diekspor",
          variant: "destructive"
        });
        return;
      }

      // Export based on format
      switch (format.toLowerCase()) {
        case 'csv':
          exportToCSV(dataToExport, headers, fileName);
          break;
        case 'excel':
          exportToExcel(dataToExport, headers, fileName);
          break;
        case 'pdf':
          exportToPDF(dataToExport, headers, fileName, activeTab);
          break;
        case 'html':
          exportToHTML(dataToExport, headers, fileName, activeTab);
          break;
        default:
          toast({
            title: "Format Tidak Didukung",
            description: "Format ekspor tidak didukung",
            variant: "destructive"
          });
          return;
      }

      toast({
        title: "Ekspor Berhasil",
        description: `Data berhasil diekspor dalam format ${format.toUpperCase()}`,
      });

    } catch (error) {
      toast({
        title: "Error Ekspor",
        description: "Terjadi kesalahan saat mengekspor data",
        variant: "destructive"
      });
    }
  };

  // Helper function to export to CSV
  const exportToCSV = (data: any[], headers: string[], fileName: string) => {
    const csvContent = [
      headers.join(','),
      ...data.map(row =>
        headers.map(header => {
          const value = row[header];
          // Escape commas and quotes in CSV
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${fileName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper function to export to Excel (XLSX)
  const exportToExcel = (data: any[], headers: string[], fileName: string) => {
    try {
      // Create workbook and worksheet
      const workbook = XLSX.utils.book_new();

      // Convert data to worksheet format
      const worksheet = XLSX.utils.json_to_sheet(data);

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Laporan');

      // Write and download file
      XLSX.writeFile(workbook, `${fileName}.xlsx`);
    } catch (error) {
      console.error('Excel export error:', error);
      // Fallback to CSV
      exportToCSV(data, headers, fileName.replace('.xlsx', ''));
      toast({
        title: "Export Excel Gagal",
        description: "Menggunakan format CSV sebagai alternatif",
        variant: "destructive"
      });
    }
  };

  // Helper function to export to PDF
  const exportToPDF = (data: any[], headers: string[], fileName: string, tabName: string) => {
    try {
      // Create new PDF document
      const doc = new jsPDF();

      // Add logo if available from struk settings
      const strukSettings = getStrukSettings();
      if (strukSettings.struk.logo.url && strukSettings.struk.logo.url.trim() !== '') {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.src = strukSettings.struk.logo.url;
          if (img.complete) {
            const imgWidth = 20;
            const imgHeight = (img.height * imgWidth) / img.width;
            doc.addImage(strukSettings.struk.logo.url, 'PNG', 14, 10, imgWidth, imgHeight);
          }
        } catch (e) {
          console.log('Could not add logo to PDF:', e);
        }
      }

      // Add title
      doc.setFontSize(16);
      doc.text(`Laporan ${tabName}`, 14, 22);
      doc.setFontSize(12);
      doc.text(`Diekspor pada: ${new Date().toLocaleString('id-ID')}`, 14, 32);

      // Prepare table data
      const tableData = data.map(row =>
        headers.map(header => row[header] || '')
      );

      // Add table using autoTable plugin
      (doc as any).autoTable({
        head: [headers],
        body: tableData,
        startY: 40,
        styles: {
          fontSize: 10,
          cellPadding: 3,
        },
        headStyles: {
          fillColor: [0, 80, 200],
          textColor: 255,
          fontStyle: 'bold',
        },
        alternateRowStyles: {
          fillColor: [245, 245, 245],
        },
      });

      // Save PDF
      doc.save(`${fileName}.pdf`);
    } catch (error) {
      console.error('PDF export error:', error);
      // Fallback to CSV
      exportToCSV(data, headers, fileName.replace('.pdf', ''));
      toast({
        title: "Export PDF Gagal",
        description: "Menggunakan format CSV sebagai alternatif",
        variant: "destructive"
      });
    }
  };

  // Helper function to export to HTML with logo
  const exportToHTML = (data: any[], headers: string[], fileName: string, tabName: string) => {
    try {
      // Get struk settings for logo
      const strukSettings = getStrukSettings();
      const logoUrl = strukSettings.struk.logo.url || '';
      const businessInfo = strukSettings.struk.businessInfo;
      
      // Generate table rows
      const tableRows = data.map(row => `
        <tr>
          ${headers.map(header => `<td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${row[header] || ''}</td>`).join('')}
        </tr>
      `).join('');

      const htmlContent = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Laporan ${tabName}</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      font-family: Arial, sans-serif;
      padding: 20px;
      background-color: #fff;
      color: #333;
    }
    .report-header {
      text-align: center;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 2px solid #0050C8;
    }
    .logo-container {
      margin-bottom: 10px;
    }
    .logo-container img {
      max-width: 80px;
      max-height: 80px;
      object-fit: contain;
    }
    .business-name {
      font-size: 18px;
      font-weight: bold;
      color: #0050C8;
      margin-bottom: 5px;
    }
    .business-info {
      font-size: 12px;
      color: #666;
      margin-bottom: 5px;
    }
    .report-title {
      font-size: 16px;
      font-weight: bold;
      color: #333;
      margin-top: 10px;
    }
    .report-date {
      font-size: 12px;
      color: #666;
      margin-top: 5px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 15px;
      font-size: 13px;
    }
    th {
      background-color: #0050C8;
      color: white;
      padding: 10px 8px;
      text-align: left;
      font-weight: bold;
    }
    td {
      padding: 8px;
      border-bottom: 1px solid #e5e7eb;
    }
    tr:nth-child(even) {
      background-color: #f9fafb;
    }
    tr:hover {
      background-color: #f3f4f6;
    }
    .print-button {
      position: fixed;
      bottom: 20px;
      right: 20px;
      background-color: #0050C8;
      color: white;
      border: none;
      padding: 12px 24px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: bold;
      box-shadow: 0 2px 4px rgba(0,0,0,0.2);
      transition: background-color 0.2s;
    }
    .print-button:hover {
      background-color: #003a9b;
    }
    @media print {
      .print-button {
        display: none;
      }
      body {
        padding: 0;
      }
    }
  </style>
</head>
<body>
  <div class="report-header">
    ${logoUrl ? `<div class="logo-container"><img src="${logoUrl}" alt="Logo" /></div>` : ''}
    ${businessInfo?.name ? `<div class="business-name">${businessInfo.name}</div>` : ''}
    ${businessInfo?.address ? `<div class="business-info">${businessInfo.address}</div>` : ''}
    ${businessInfo?.phone ? `<div class="business-info">${businessInfo.phone}</div>` : ''}
    ${businessInfo?.website ? `<div class="business-info">${businessInfo.website}</div>` : ''}
    <div class="report-title">LAPORAN ${tabName.toUpperCase()}</div>
    <div class="report-date">Dicetak pada: ${new Date().toLocaleString('id-ID')}</div>
  </div>
  <table>
    <thead>
      <tr>
        ${headers.map(header => `<th>${header}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>
  <button class="print-button" onclick="window.print()">Cetak Laporan</button>
</body>
</html>`;

      // Open print window
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(htmlContent);
        printWindow.document.close();
        printWindow.focus();
      }
    } catch (error) {
      console.error('HTML export error:', error);
      toast({
        title: "Export HTML Gagal",
        description: "Gagal membuat laporan HTML",
        variant: "destructive"
      });
    }
  };

  const handleRefresh = () => {
    refetch();
    fetchCashierTransactions(99999, 0);
    toast({
      title: "Data Diperbarui",
      description: "Data order dan transaksi kasir telah diperbarui",
    });
  };

  const handlePrintDashboardReport = async () => {
    try {
      const allTx = await cashierTransactionElectronService.getCashierTransactions(99999, 0);
      const filteredTx = allTx.data.filter((tx: any) => matchesDashboardDateFilter(tx.created_at || tx.tanggal || ''));

      let filteredOrders: any[] = [];
      try {
        const ordersRes = await window.electronAPI.orders.getAll();
        filteredOrders = ordersRes.filter((o: any) => {
          const dpDate = o.dp_payment_date || o.created_at || o.tanggal || '';
          const pelunasanDate = o.pelunasan_payment_date || o.payment_update || o.updated_at || o.created_at || '';
          const dp = Number(o.down_payment) || 0;
          const pelunasan = Number(o.pelunasan) || 0;
          return (dp > 0 && matchesDashboardDateFilter(dpDate)) || (pelunasan > 0 && matchesDashboardDateFilter(pelunasanDate));
        });
      } catch (err) {
        console.error("Error fetching orders:", err);
      }

      let allProducts: { id: string; kode: string; nama: string; category_id?: string }[] = [];
      let allCategories: { id: string; code?: string; category_name: string }[] = [];
      try {
        allProducts = await databaseService.query('products');
        allCategories = await databaseService.query('categories');
      } catch (err) {
        console.error("Error fetching catalog:", err);
      }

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
        const catName = p.category_id ? (categoryLookup.get(p.category_id) || "Tanpa Kategori") : "Tanpa Kategori";
        productCategoryMap.set(p.nama, catName);
        if (p.kode) productCategoryMap.set(p.kode, catName);
      });

      const categoryMap = new Map<string, { qty: number; revenue: number }>();

      const txByCode = new Map<string, any>();
      allTx.data.forEach((tx: any) => txByCode.set(tx.transaction_code, tx));

      filteredTx.forEach((tx: any) => {
        const txTotal = Number(tx.sub_total) || 0;

        // Pelunasan DP kasir disimpan tanpa produk; bagi uangnya ke produk transaksi DP-nya (qty tidak dihitung lagi)
        const dpTx = tx.payment_stage === 'pelunasan' && !(tx.products || []).length && tx.ref_transaction_code
          ? txByCode.get(tx.ref_transaction_code)
          : undefined;
        const txProducts: any[] = dpTx ? (dpTx.products || []) : (tx.products || []);

        if (txProducts.length === 0) {
          if (txTotal > 0) {
            const existing = categoryMap.get("Pelunasan DP Kasir") || { qty: 0, revenue: 0 };
            categoryMap.set("Pelunasan DP Kasir", { qty: existing.qty, revenue: existing.revenue + txTotal });
          }
          return;
        }

        let rawProductsSum = 0;
        txProducts.forEach((p: any) => {
          rawProductsSum += Number(p.subtotal) || (Number(p.price) * (Number(p.quantity) || 0));
        });

        txProducts.forEach((p: any) => {
          const rawSubtotal = Number(p.subtotal) || (Number(p.price) * (Number(p.quantity) || 0));
          let proratedRevenue = 0;
          if (rawProductsSum > 0) {
            proratedRevenue = txTotal * (rawSubtotal / rawProductsSum);
          } else {
            proratedRevenue = txTotal / txProducts.length;
          }

          const categoryName = p.category || productCategoryMap.get(p.name) || productCategoryMap.get(p.id)
            || directCategoryMap.get(p.name) || directCategoryMap.get(p.id) || "Tanpa Kategori";
          const existing = categoryMap.get(categoryName) || { qty: 0, revenue: 0 };
          categoryMap.set(categoryName, {
            qty: existing.qty + (dpTx ? 0 : (p.quantity || 0)),
            revenue: existing.revenue + proratedRevenue,
          });
        });
      });

      filteredOrders.forEach((o: any) => {
        const dpDate = o.dp_payment_date || o.created_at || o.tanggal || '';
        const pelunasanDate = o.pelunasan_payment_date || o.payment_update || o.updated_at || o.created_at || '';
        const dp = Number(o.down_payment) || 0;
        const pelunasan = Number(o.pelunasan) || 0;
        
        let paymentInPeriod = 0;
        const isDpInPeriod = dp > 0 && matchesDashboardDateFilter(dpDate);
        const isPelunasanInPeriod = pelunasan > 0 && matchesDashboardDateFilter(pelunasanDate);

        if (isDpInPeriod && isPelunasanInPeriod) {
          paymentInPeriod = dp + pelunasan;
        } else if (isDpInPeriod) {
          paymentInPeriod = dp;
        } else if (isPelunasanInPeriod) {
          paymentInPeriod = pelunasan;
        }

        if (paymentInPeriod <= 0) return;

        let rawOrderItemsSum = 0;
        (o.order_items || []).forEach((item: any) => {
          rawOrderItemsSum += Number(item.sub_total) || 0;
        });

        (o.order_items || []).forEach((item: any) => {
          const rawSubtotal = Number(item.sub_total) || 0;
          const itemQty = Number(item.quantity) || 0;

          let proratedRevenue = 0;
          if (rawOrderItemsSum > 0) {
            proratedRevenue = paymentInPeriod * (rawSubtotal / rawOrderItemsSum);
          } else if (o.order_items?.length > 0) {
            proratedRevenue = paymentInPeriod / o.order_items.length;
          }

          const effectiveQty = isDpInPeriod ? itemQty : 0;
          const baseItemName = item.item_name || "";
          let categoryName = productCategoryMap.get(baseItemName) || "Pesanan SPK";

          const existing = categoryMap.get(categoryName) || { qty: 0, revenue: 0 };
          categoryMap.set(categoryName, {
            qty: existing.qty + effectiveQty,
            revenue: existing.revenue + proratedRevenue,
          });
        });

        if (!o.order_items || o.order_items.length === 0) {
          const existing = categoryMap.get("Pesanan SPK") || { qty: 0, revenue: 0 };
          categoryMap.set("Pesanan SPK", {
            qty: existing.qty,
            revenue: existing.revenue + paymentInPeriod,
          });
        }
      });

      const sortedCategories = Array.from(categoryMap.entries())
        .map(([name, d]) => ({ name, ...d }))
        .sort((a, b) => b.revenue - a.revenue);

      const totalRevenue = sortedCategories.reduce((s, c) => s + c.revenue, 0);
      const totalTransactions = filteredTx.length + filteredOrders.length;

      const dateLabel = dashboardDateFilter === 'custom' 
        ? (dashboardCustomDateRange.from ? `${dashboardCustomDateRange.from.toLocaleDateString('id-ID')} - ${dashboardCustomDateRange.to?.toLocaleDateString('id-ID') || ''}` : 'Custom')
        : dashboardDateFilter === 'today' ? 'Hari Ini'
        : dashboardDateFilter === 'yesterday' ? 'Kemarin'
        : dashboardDateFilter === '7days' ? '7 Hari Terakhir'
        : dashboardDateFilter === 'thisMonth' ? 'Bulan Ini'
        : dashboardDateFilter === 'lastMonth' ? 'Bulan Lalu'
        : 'Semua Periode';

      const strukSettings = getStrukSettings();
      const notaSettings = getNotaSettings();
      const paperWidth = notaSettings.printer?.paperWidth || 80;
      const printableWidth = paperWidth === 58 ? 48 : paperWidth === 76 ? 70 : 72;
      const marginSide = (paperWidth - printableWidth) / 2;

      const fmt = (n: number) => new Intl.NumberFormat('id-ID').format(Math.round(n));
      const fmtQty = (q: number) => {
        const num = Number(q) || 0;
        return Number.isInteger(num) ? num.toString() : parseFloat(num.toFixed(2)).toString();
      };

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
  <div class="center bold" style="font-size:12px;">LAPORAN DASHBOARD</div>
  <div class="separator-solid"></div>

  <div class="row"><span>Periode:</span><span class="bold">${dateLabel}</span></div>
  <div class="row"><span>Tanggal Cetak:</span><span>${new Date().toLocaleString('id-ID')}</span></div>

  <div class="separator"></div>
  <div class="section-title">Ringkasan Penjualan</div>
  <div class="row"><span>Total Transaksi:</span><span>${totalTransactions} trx</span></div>
  
  <div class="separator"></div>
  <div class="row-bold">
    <span>Total Pendapatan:</span>
    <span>Rp ${fmt(totalRevenue)}</span>
  </div>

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
  <div class="row-bold"><span>Total Omzet:</span><span>Rp ${fmt(totalRevenue)}</span></div>

  <div class="footer">
    Dicetak: ${new Date().toLocaleString('id-ID')}<br/>
    Terima kasih
  </div>
  </div>
</body>
</html>`;

      try {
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
        toast({
          title: "Berhasil",
          description: "Laporan dashboard dikirim ke printer",
        });
      } catch (err) {
        console.error('Print dashboard report error:', err);
        toast({
          title: "Gagal",
          description: "Gagal mencetak laporan dashboard",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error preparing dashboard report:', error);
      toast({
        title: "Gagal",
        description: "Gagal menyiapkan laporan dashboard",
        variant: "destructive"
      });
    }
  };



  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'in progress': return 'bg-blue-100 text-blue-800';
      case 'ready': return 'bg-yellow-100 text-yellow-800';
      case 'cek file': return 'bg-orange-100 text-orange-800';
      case 'desain': return 'bg-purple-100 text-purple-800';
      case 'konfirmasi': return 'bg-cyan-100 text-cyan-800';
      case 'revisi': return 'bg-orange-100 text-orange-800';
      case 'pending': return 'bg-gray-100 text-gray-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'done': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Helper function to get payment status color (same as Transaction page)
  const getPaymentStatusColor = (paymentStatus: string) => {
    switch (paymentStatus.toLowerCase()) {
      case 'lunas':
        return 'bg-green-100 text-green-800';
      case 'belum lunas':
        return 'bg-yellow-100 text-yellow-800';
      case 'belum dibayar':
        return 'bg-red-100 text-red-800';
      case 'n/a':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Note: getStatusText function removed - now using actual status from database via order_statuses join

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="bg-white rounded-xl border shadow-sm p-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">Report</h1>
              <p className="text-gray-600">Laporan Performa Dari Bisnis</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Calendar className="w-4 h-4" />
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
                { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
                { id: 'daily-orders', label: 'Order Harian', icon: Calendar },
                { id: 'transactions', label: 'Transaksi', icon: Receipt },
                { id: 'cashier-transactions', label: 'Transaksi Kasir', icon: Printer },
                { id: 'shifts', label: 'Riwayat Shift', icon: FileText }
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${activeTab === tab.id
                        ? 'text-[#0050C8] border-b-2 border-[#0050C8] bg-[#0050C8]/5'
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
          <div className="flex items-center gap-3 mt-4">
            <Button
              variant="outline"
              className="gap-2"
              onClick={handleRefresh}
              disabled={isFetching}
            >
              {isFetching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Segarkan
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button className="gap-2 bg-[#0050C8] hover:bg-[#003a9b]">
                  <Download className="h-4 w-4" />
                  Ekspor
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => handleExport('csv')} className="gap-2">
                  <FileText className="h-4 w-4" />
                  Ekspor sebagai CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('excel')} className="gap-2">
                  <FileSpreadsheet className="h-4 w-4" />
                  Ekspor sebagai Excel
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('pdf')} className="gap-2">
                  <FileDown className="h-4 w-4" />
                  Ekspor sebagai PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleExport('html')} className="gap-2">
                  <Printer className="h-4 w-4" />
                  Cetak Laporan
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>



        {/* Content */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Date Filter untuk Dashboard */}
            <Card className="border-[#0050C8]/20">
              <CardContent className="p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-[#0050C8]" />
                    <span className="text-sm font-semibold text-gray-700">Filter Periode:</span>
                  </div>
                  <Select value={dashboardDateFilter} onValueChange={(value: any) => setDashboardDateFilter(value)}>
                    <SelectTrigger className="w-[180px]">
                      <SelectValue placeholder="Pilih periode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="today">Hari Ini</SelectItem>
                      <SelectItem value="yesterday">Kemarin</SelectItem>
                      <SelectItem value="7days">7 Hari Terakhir</SelectItem>
                      <SelectItem value="thisMonth">Bulan Ini</SelectItem>
                      <SelectItem value="lastMonth">Bulan Lalu</SelectItem>
                      <SelectItem value="all">Sepanjang Masa</SelectItem>
                      <SelectItem value="custom">Custom</SelectItem>
                    </SelectContent>
                  </Select>

                  {dashboardDateFilter === 'custom' && (
                    <div className="flex items-center gap-2">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm" className="gap-2">
                            <Calendar className="h-4 w-4" />
                            {dashboardDateMode === 'single' && dashboardSingleDate ? (
                              dashboardSingleDate.toLocaleDateString('id-ID')
                            ) : dashboardCustomDateRange.from ? (
                              dashboardCustomDateRange.to ? (
                                <>
                                  {dashboardCustomDateRange.from.toLocaleDateString('id-ID')} - {dashboardCustomDateRange.to.toLocaleDateString('id-ID')}
                                </>
                              ) : (
                                dashboardCustomDateRange.from.toLocaleDateString('id-ID')
                              )
                            ) : (
                              'Pilih tanggal'
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-4" align="start">
                          <div className="mb-3 font-semibold text-sm">
                            Pilih Mode Tanggal
                          </div>
                          <Select value={dashboardDateMode} onValueChange={(v: 'single' | 'range') => setDashboardDateMode(v)}>
                            <SelectTrigger className="w-full mb-2">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="single">Per Tanggal</SelectItem>
                              <SelectItem value="range">Rentang Tanggal</SelectItem>
                            </SelectContent>
                          </Select>
                          
                          {dashboardDateMode === 'single' ? (
                            <CalendarComponent
                              mode="single"
                              selected={dashboardSingleDate}
                              onSelect={(date) => setDashboardSingleDate(date)}
                              className="w-full"
                              classNames={{
                                day_selected: "bg-[#0050C8] text-white hover:bg-[#003a8c]",
                                day_today: "border border-[#0050C8]",
                              }}
                            />
                          ) : (
                            <CalendarComponent
                              mode="range"
                              selected={{
                                from: dashboardCustomDateRange.from,
                                to: dashboardCustomDateRange.to
                              }}
                              onSelect={(range: any) => {
                                setDashboardCustomDateRange({
                                  from: range?.from,
                                  to: range?.to
                                });
                              }}
                              className="w-full"
                              classNames={{
                                day_selected: "bg-[#0050C8] text-white hover:bg-[#003a8c]",
                                day_today: "border border-[#0050C8]",
                                day_range_end: "bg-[#0050C8] text-white",
                              }}
                            />
                          )}
                        </PopoverContent>
                      </Popover>
                    </div>
                  )}

                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2"
                    onClick={handlePrintDashboardReport}
                  >
                    <Printer className="h-4 w-4" />
                    Print Laporan
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Dashboard Summary Cards */}
            {!isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card className="border-l-4 border-l-blue-500 hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Total Order</p>
                        <p className="text-3xl font-bold text-gray-900">{totals.dailyOrders.totalOrders}</p>
                        <p className="text-xs text-gray-500 mt-2">Order masuk</p>
                      </div>
                      <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center">
                        <Calendar className="h-6 w-6 text-blue-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-green-500 hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Total Transaksi</p>
                        <p className="text-3xl font-bold text-gray-900">{totals.transactions.totalTransactions}</p>
                        <p className="text-xs text-gray-500 mt-2">Transaksi selesai</p>
                      </div>
                      <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                        <Receipt className="h-6 w-6 text-green-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-orange-500 hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Total Pendapatan</p>
                        <p className="text-2xl font-bold text-gray-900">{formatCurrency(totals.transactions.totalRevenue)}</p>
                        <p className="text-xs text-gray-500 mt-2">Revenue periode ini</p>
                      </div>
                      <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                        <DollarSign className="h-6 w-6 text-orange-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-l-4 border-l-purple-500 hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-600 mb-1">Produk Terjual</p>
                        <p className="text-3xl font-bold text-gray-900">{totals.sales.totalItems}</p>
                        <p className="text-xs text-gray-500 mt-2">Total item</p>
                      </div>
                      <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                        <Package className="h-6 w-6 text-purple-600" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Charts Section */}
            <div className="grid grid-cols-1 gap-6 mt-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-[#0050C8]" />
                    Grafik Pendapatan
                  </CardTitle>
                  <CardDescription>
                    {dashboardDateFilter === 'today' || dashboardDateFilter === 'yesterday' || (dashboardDateFilter === 'custom' && dashboardDateMode === 'single') 
                      ? 'Trend pendapatan per jam' 
                      : 'Trend pendapatan harian'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={(() => {
                      const isHourly = dashboardDateFilter === 'today' || dashboardDateFilter === 'yesterday' || (dashboardDateFilter === 'custom' && dashboardDateMode === 'single');
                      const revenueData: Record<string, number> = {};
                      const salesOrders = activeTab === 'dashboard' 
                        ? orders?.filter(order => matchesDashboardDateFilter(order.created_at || '')) || []
                        : getFilteredData.sales;

                      salesOrders.forEach(order => {
                        const dateObj = new Date(order.created_at || '');
                        const key = isHourly 
                          ? `${dateObj.getHours().toString().padStart(2, '0')}:00`
                          : dateObj.toLocaleDateString('id-ID');
                        const paid = Number(order.down_payment || 0) + Number(order.pelunasan || 0);
                        revenueData[key] = (revenueData[key] || 0) + paid;
                      });

                      cashierData.filter(tx => matchesDashboardDateFilter(tx.created_at || '')).forEach(tx => {
                        const dateObj = new Date(tx.created_at || '');
                        const key = isHourly 
                          ? `${dateObj.getHours().toString().padStart(2, '0')}:00`
                          : dateObj.toLocaleDateString('id-ID');
                        revenueData[key] = (revenueData[key] || 0) + Number(tx.sub_total || 0);
                      });

                      if (isHourly) {
                        const hourlyData: Record<string, number> = {};
                        for (let i = 0; i < 24; i++) {
                          const hour = `${i.toString().padStart(2, '0')}:00`;
                          hourlyData[hour] = revenueData[hour] || 0;
                        }
                        return Object.entries(hourlyData).map(([time, revenue]) => ({ date: time, revenue }));
                      } else {
                        return Object.entries(revenueData)
                          .sort((a, b) => {
                            const dateA = a[0].split('/').reverse().join('-');
                            const dateB = b[0].split('/').reverse().join('-');
                            return new Date(dateA).getTime() - new Date(dateB).getTime();
                          })
                          .map(([date, revenue]) => ({ date, revenue }));
                      }
                    })()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis 
                        dataKey="date" 
                        angle={-45}
                        textAnchor="end"
                        height={80}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip 
                        formatter={(value: any) => [formatCurrency(value), 'Pendapatan']}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '8px' }}
                      />
                      <Line type="monotone" dataKey="revenue" stroke="#0050C8" strokeWidth={2} dot={{ fill: '#0050C8' }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-[#0050C8]" />
                      Penjualan Per Kategori
                    </CardTitle>
                    <CardDescription>Total uang yang dibayarkan berdasarkan kategori</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={categorySalesData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis 
                          dataKey="name" 
                          angle={-45}
                          textAnchor="end"
                          height={100}
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip 
                          formatter={(value: any) => [formatCurrency(value), 'Total Pembayaran']}
                          contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '8px' }}
                        />
                        <Bar dataKey="revenue" fill="#0050C8" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card className="h-[500px] flex flex-col">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="h-5 w-5 text-[#0050C8]" />
                      {showAllProductsInChart ? 'Semua Produk Terlaris' : 'Top 10 Produk Terlaris'}
                    </CardTitle>
                    <CardDescription>{showAllProductsInChart ? 'Seluruh produk berdasarkan penjualan' : 'Produk dengan penjualan tertinggi'}</CardDescription>
                  </CardHeader>
                  <CardContent className="flex-1 overflow-hidden flex flex-col">
                    <div className="flex-1 w-full min-h-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={(() => {
                          const productMap: Record<string, { quantity: number; revenue: number }> = {};
                          const salesOrders = orders?.filter(order => matchesDashboardDateFilter(order.created_at || '')) || [];
                          salesOrders.forEach(order => {
                            order.order_items?.forEach(item => {
                              const productName = products?.find(p => p.kode === item.item_name)?.nama || item.item_name || 'Unknown';
                              const existing = productMap[productName] || { quantity: 0, revenue: 0 };
                              productMap[productName] = {
                                quantity: existing.quantity + (Number(item.quantity) || 0),
                                revenue: existing.revenue + (Number(item.sub_total) || 0)
                              };
                            });
                          });
                          cashierData.filter(tx => matchesDashboardDateFilter(tx.created_at || '')).forEach(tx => {
                            if (tx.products && Array.isArray(tx.products)) {
                              tx.products.forEach((p: any) => {
                                const productName = p.name || 'Produk';
                                const existing = productMap[productName] || { quantity: 0, revenue: 0 };
                                productMap[productName] = {
                                  quantity: existing.quantity + (Number(p.quantity) || 0),
                                  revenue: existing.revenue + (Number(p.subtotal) || 0)
                                };
                              });
                            }
                          });
                          const sortedData = Object.entries(productMap)
                            .map(([name, data]) => ({ name, revenue: data.revenue, quantity: data.quantity }))
                            .sort((a, b) => b.revenue - a.revenue);
                          return showAllProductsInChart ? sortedData : sortedData.slice(0, 10);
                        })()}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis 
                            dataKey="name" 
                            angle={-45}
                            textAnchor="end"
                            height={100}
                            interval={0}
                            tick={{ fontSize: 10 }}
                          />
                          <YAxis tick={{ fontSize: 12 }} />
                          <Tooltip 
                            formatter={(value: any) => [formatCurrency(value), 'Pendapatan']}
                            contentStyle={{ backgroundColor: '#fff', border: '1px solid #ccc', borderRadius: '8px' }}
                          />
                          <Bar dataKey="revenue" fill="#10B981" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <button 
                      onClick={() => setShowAllProductsInChart(!showAllProductsInChart)}
                      className="w-full text-center text-sm text-blue-600 hover:text-blue-800 py-3 font-medium mt-2 border-t border-gray-100 shrink-0"
                    >
                      {showAllProductsInChart ? 'Tampilkan 10 Terbesar' : 'Lihat Lainnya'}
                    </button>
                  </CardContent>
                </Card>
              </div>

              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-[#0050C8]" />
                    Distribusi Pembagian Orderan
                  </CardTitle>
                  <CardDescription>Jumlah order berdasarkan desainer</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={(() => {
                          const designerCount: Record<string, number> = {};
                          getFilteredData.dailyOrders.forEach(order => {
                            if (!order.desainer?.nama) return;
                            const designer = order.desainer.nama;
                            designerCount[designer] = (designerCount[designer] || 0) + 1;
                          });
                          return Object.entries(designerCount).map(([name, value]) => ({ name, value }));
                        })()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {(() => {
                          const colors = ['#0050C8', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];
                          const designerCount: Record<string, number> = {};
                          getFilteredData.dailyOrders.forEach(order => {
                            if (!order.desainer?.nama) return;
                            const designer = order.desainer.nama;
                            designerCount[designer] = (designerCount[designer] || 0) + 1;
                          });
                          return Object.entries(designerCount).map((_, index) => (
                            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                          ));
                        })()}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Card Baru: Tabel Penjualan Terbesar (Gabungan Produk & Omzet) */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-[#0050C8]" />
                  Tabel Penjualan Terbesar Produk
                </CardTitle>
                <CardDescription>Ringkasan produk, harga satuan, jumlah, total penjualan, dan kontribusi</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="max-h-[400px] overflow-y-auto pr-1">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-50 border-b z-10">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold text-gray-700 bg-gray-50">Produk</th>
                        <th className="py-3 px-4 text-right font-semibold text-gray-700 bg-gray-50">Harga Satuan/Meter</th>
                        <th className="py-3 px-4 text-center font-semibold text-gray-700 bg-gray-50">Jumlah</th>
                        <th className="py-3 px-4 text-right font-semibold text-gray-700 bg-gray-50">Total Penjualan</th>
                        <th className="py-3 px-4 text-center font-semibold text-gray-700 bg-gray-50">Kontribusi (%)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        // Map produk dengan struktur yang sama seperti Produk Terlaris
                        const productMap: Record<string, { quantity: number; revenue: number }> = {};
                        
                        const salesOrders = activeTab === 'dashboard' 
                          ? orders?.filter(order => matchesDashboardDateFilter(order.created_at || '')) || []
                          : getFilteredData.sales;

                        // Proses order items - gunakan subtotal langsung seperti produk terlaris
                        salesOrders.forEach(order => {
                          order.order_items?.forEach(item => {
                            const productName = products?.find(p => p.kode === item.item_name)?.nama || item.item_name || 'Unknown';
                            const existing = productMap[productName] || { quantity: 0, revenue: 0 };
                            productMap[productName] = {
                              quantity: existing.quantity + (Number(item.quantity) || 0),
                              revenue: existing.revenue + (Number(item.subtotal || item.sub_total || 0))
                            };
                          });
                        });

                        // Proses cashier transactions - sama seperti di useDashboardUnifiedData
                        const dashboardCashierTransactions = cashierData.filter(tx => 
                          matchesDashboardDateFilter(tx.created_at || '')
                        );

                        dashboardCashierTransactions.forEach(tx => {
                          if (tx.products && Array.isArray(tx.products)) {
                            tx.products.forEach((p: any) => {
                              const productName = p.name || 'Produk';
                              const existing = productMap[productName] || { quantity: 0, revenue: 0 };
                              productMap[productName] = {
                                quantity: existing.quantity + (Number(p.quantity) || 0),
                                revenue: existing.revenue + (Number(p.subtotal) || 0)
                              };
                            });
                          }
                        });

                        const sortedList = Object.entries(productMap)
                          .map(([name, data]) => {
                            const productData = products?.find(p => p.nama === name);
                            return {
                              name,
                              quantity: data.quantity,
                              revenue: data.revenue,
                              unitPrice: productData ? Number(productData.harga_jual || 0) : (data.quantity > 0 ? (data.revenue / data.quantity) : 0)
                            };
                          })
                          .sort((a, b) => b.revenue - a.revenue);

                        const totalOverallRevenue = sortedList.reduce((sum, item) => sum + item.revenue, 0);

                        if (sortedList.length === 0) {
                          return (
                            <tr>
                              <td colSpan={5} className="py-8 text-center text-gray-500">Tidak ada data penjualan produk</td>
                            </tr>
                          );
                        }

                        const slicedList = sortedList.slice(0, salesTableLimit);

                        return slicedList.map((item, index) => {
                          const contribution = totalOverallRevenue > 0 ? (item.revenue / totalOverallRevenue) * 100 : 0;
                          return (
                            <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-3 px-4 font-medium text-gray-900">{item.name}</td>
                              <td className="py-3 px-4 text-right text-gray-600">{formatCurrency(item.unitPrice)}</td>
                              <td className="py-3 px-4 text-center">
                                <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                  {item.quantity}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-semibold text-gray-900">{formatCurrency(item.revenue)}</td>
                              <td className="py-3 px-4 text-center">
                                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded">
                                  {contribution.toFixed(1)}%
                                </span>
                              </td>
                            </tr>
                          );
                        });
                      })() }
                    </tbody>
                  </table>
                </div>
                {(() => {
                  const productSales: Record<string, any> = {};
                  const salesOrders = activeTab === 'dashboard' ? orders?.filter(order => matchesDashboardDateFilter(order.created_at || '')) || [] : getFilteredData.sales;
                  salesOrders.forEach(order => {
                    if (Number(order.down_payment || 0) + Number(order.pelunasan || 0) === 0) return;
                    order.order_items?.forEach(item => {
                      const productName = products?.find(p => p.kode === item.item_name)?.nama || item.item_name || 'Unknown';
                      productSales[productName] = true;
                    });
                  });
                  cashierData.filter(tx => matchesDashboardDateFilter(tx.created_at || '')).forEach(tx => {
                    if (tx.products && Array.isArray(tx.products)) {
                      tx.products.forEach((p: any) => { productSales[p.name || 'Produk'] = true; });
                    }
                  });
                  const totalCount = Object.keys(productSales).length;

                  if (totalCount > 10) {
                    return (
                      <button 
                        onClick={() => {
                          if (salesTableLimit >= totalCount) {
                            setSalesTableLimit(10);
                          } else {
                            setSalesTableLimit(prev => prev + 100);
                          }
                        }}
                        className="w-full text-center text-sm text-blue-600 hover:text-blue-800 py-3 font-medium mt-2 border-t border-gray-100"
                      >
                        {salesTableLimit >= totalCount ? 'Sembunyikan' : 'Lihat lainnya'}
                      </button>
                    );
                  }
                  return null;
                })()}
              </CardContent>
            </Card>

            {/* Transaction History Section */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-blue-600" />
                  Riwayat Transaksi Terakhir
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="max-h-[450px] overflow-y-auto pr-1">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-gray-50 border-b z-10">
                      <tr>
                        <th className="py-3 px-4 text-left font-semibold text-gray-700 bg-gray-50">Kode</th>
                        <th className="py-3 px-4 text-left font-semibold text-gray-700 bg-gray-50">Pelanggan</th>
                        <th className="py-3 px-4 text-left font-semibold text-gray-700 bg-gray-50">Tanggal</th>
                        <th className="py-3 px-4 text-left font-semibold text-gray-700 bg-gray-50">Metode</th>
                        <th className="py-3 px-4 text-right font-semibold text-gray-700 bg-gray-50">Jumlah</th>
                        <th className="py-3 px-4 text-center font-semibold text-gray-700 bg-gray-50">Tipe</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        const transactions: any[] = [];
                        
                        (orders || []).forEach(o => {
                          const dp = Number(o.down_payment || 0);
                          const pel = Number(o.pelunasan || 0);
                          
                          if (dp > 0) {
                            const dpDate = o.dp_payment_date || o.created_at || o.tanggal || '';
                            if (matchesDashboardDateFilter(dpDate)) {
                              transactions.push({
                                id: `${o.id}-dp`,
                                source: 'order',
                                display_code: o.order_number,
                                customer_name: o.customer_name || '-',
                                date: new Date(dpDate),
                                amount: dp,
                                label: 'DP',
                                method: getPaymentMethodName(o.dp_payment_type || o.payment_type)
                              });
                            }
                          }
                          
                          if (pel > 0) {
                            const pelDate = o.pelunasan_payment_date || o.payment_update || o.updated_at || o.created_at || '';
                            if (matchesDashboardDateFilter(pelDate)) {
                              transactions.push({
                                id: `${o.id}-pelunasan`,
                                source: 'order',
                                display_code: o.order_number,
                                customer_name: o.customer_name || '-',
                                date: new Date(pelDate),
                                amount: pel,
                                label: 'Pelunasan',
                                method: getPaymentMethodName(o.payment_type)
                              });
                            }
                          }

                          if (dp === 0 && pel === 0 && matchesDashboardDateFilter(o.created_at || o.tanggal || '')) {
                            transactions.push({
                              id: `${o.id}-order`,
                              source: 'order',
                              display_code: o.order_number,
                              customer_name: o.customer_name || '-',
                              date: new Date(o.created_at || ''),
                              amount: Number(o.total_amount || 0),
                              label: 'Order',
                              method: getPaymentMethodName(o.payment_type)
                            });
                          }
                        });

                        cashierData
                          .filter(tx => matchesDashboardDateFilter(tx.created_at || tx.tanggal || ''))
                          .forEach(tx => {
                            transactions.push({
                              id: tx.id,
                              source: 'cashier',
                              display_code: tx.transaction_code || '-',
                              // Kasir menyimpan 'Guest' bila nama customer dikosongkan
                              customer_name: tx.customer_name && tx.customer_name.trim() && tx.customer_name !== 'Guest'
                                ? tx.customer_name
                                : 'Customer Umum',
                              date: new Date(tx.created_at || ''),
                              amount: Number(tx.sub_total || 0),
                              label: 'Kasir',
                              method: getPaymentMethodName(tx.payment_method || 'Tunai')
                            });
                          });

                        const combined = transactions.sort((a, b) => b.date.getTime() - a.date.getTime());
                        const slicedTransactions = combined.slice(0, transactionLimit);

                        return slicedTransactions.map((item) => {
                          const getMethodColor = (m: string) => {
                            const mLower = m.toLowerCase();
                            if (mLower.includes('cash') || mLower.includes('tunai')) return 'bg-blue-100 text-blue-700 border-blue-200';
                            if (mLower.includes('qris')) return 'bg-emerald-100 text-emerald-700 border-emerald-200';
                            if (mLower.includes('transfer') || mLower.includes('bank')) return 'bg-purple-100 text-purple-700 border-purple-200';
                            return 'bg-gray-100 text-gray-700 border-gray-200';
                          };

                          return (
                            <tr key={`${item.source}-${item.id}`} className="border-b border-gray-100 hover:bg-gray-50">
                              <td className="py-3 px-4 font-mono text-xs text-gray-600">{item.display_code}</td>
                              <td className="py-3 px-4 text-gray-700">{item.customer_name || '-'}</td>
                              <td className="py-3 px-4 text-gray-600">{item.date.toLocaleDateString('id-ID')}</td>
                              <td className="py-3 px-4">
                                <Badge variant="outline" className={`${getMethodColor(item.method)}`}>
                                  {item.method}
                                </Badge>
                              </td>
                              <td className="py-3 px-4 text-right font-semibold text-gray-900">{formatCurrency(item.amount)}</td>
                              <td className="py-3 px-4 text-center">
                                <Badge variant="outline" className={item.source === 'order' ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-orange-50 text-orange-700 border-orange-200"}>
                                  {item.label}
                                </Badge>
                              </td>
                            </tr>
                          );
                        });
                      })()}
                    </tbody>
                  </table>
                </div>
                  {(() => {
                    const totalCount = dashboardFilteredOrders.length + cashierData.filter(tx => matchesDashboardDateFilter(tx.created_at || tx.tanggal || '')).length;
                    if (totalCount > 10) {
                      return (
                        <button 
                          onClick={() => {
                            if (transactionLimit >= totalCount) {
                              setTransactionLimit(10);
                            } else {
                              setTransactionLimit(prev => prev + 100);
                            }
                          }}
                          className="w-full text-center text-sm text-blue-600 hover:text-blue-800 py-3 font-medium mt-2 border-t border-gray-100"
                        >
                          {transactionLimit >= totalCount ? 'Sembunyikan' : 'Lihat lainnya'}
                        </button>
                      );
                    }
                    return null;
                  })()}
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === 'daily-orders' && (
          <div className="space-y-4">
            {/* Summary Cards for Daily Orders */}
            {!isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900 mb-2">Total Order Masuk</p>
                        <p className="text-2xl font-bold text-gray-900">{totals.dailyOrders.totalOrders}</p>
                      </div>
                      <Calendar className="h-5 w-5 text-blue-600 mt-1" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900 mb-2">Total Pendapatan</p>
                        <p className="text-2xl font-bold text-gray-900">{formatCurrency(totals.dailyOrders.totalRevenue)}</p>
                      </div>
                      <Receipt className="h-5 w-5 text-blue-600 mt-1" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900 mb-2">Rata-rata per Order</p>
                        <p className="text-2xl font-bold text-gray-900">
                          {totals.dailyOrders.totalOrders > 0 ? formatCurrency(totals.dailyOrders.averagePerOrder) : 'Rp 0'}
                        </p>
                      </div>
                      <BarChart3 className="h-5 w-5 text-blue-600 mt-1" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Search and Filter for Daily Orders */}
            <div className="bg-white p-4 rounded-lg border">
              <div className="flex items-center justify-between">
                {/* Search Bar */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Cari order..."
                    className="pl-10"
                    value={getCurrentSearchTerm()}
                    onChange={(e) => setCurrentSearchTerm(e.target.value)}
                  />
                </div>

                {/* Filter Button */}
                <Popover open={filterOpen.dailyOrders} onOpenChange={(open) => setFilterOpen(prev => ({ ...prev, dailyOrders: open }))}>
                  <PopoverTrigger asChild>
                    <Button
                      variant={isDailyOrdersFilterActive() ? 'default' : 'outline'}
                      className={`gap-2 ${isDailyOrdersFilterActive() ? 'bg-[#0050C8] text-white' : ''}`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      Filter
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px]" side="left" align="center" sideOffset={8}>
                    <div className="mb-3 font-semibold text-sm">
                      Filter Order Harian
                    </div>

                    {/* Field Filter */}
                    <div className="mb-3">
                      <label className="block text-xs font-semibold mb-1">Field</label>
                      <Select value={getCurrentFilterField()} onValueChange={setCurrentFilterField}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {currentFilterFields.map((field) => (
                            <SelectItem key={field.value} value={field.value}>
                              {field.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Date or Value Filter */}
                    {getCurrentFilterField() === 'tanggal' ? (
                      <>
                        <Select value={getCurrentDateMode()} onValueChange={setCurrentDateMode}>
                          <SelectTrigger className="w-full mb-2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="single">Per Tanggal</SelectItem>
                            <SelectItem value="range">Rentang Tanggal</SelectItem>
                          </SelectContent>
                        </Select>
                        {getCurrentDateMode() === 'single' ? (
                          <CalendarComponent
                            mode="single"
                            selected={getCurrentSingleDate()}
                            onSelect={(date) => setCurrentSingleDate(date)}
                            className="w-full"
                            classNames={{
                              day_selected: "bg-[#0050C8] text-white hover:bg-[#003a8c]",
                              day_today: "border border-[#0050C8]",
                              day_range_end: "bg-[#0050C8] text-white",
                            }}
                          />
                        ) : (
                          <CalendarComponent
                            mode="range"
                            selected={getCurrentRange()}
                            onSelect={(value) => setCurrentRange(value as any)}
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
                          value={getCurrentFilterValue()}
                          onChange={e => setCurrentFilterValue(e.target.value)}
                          placeholder="Ketik kata kunci..."
                        />
                      </div>
                    )}

                    <div className="flex justify-end gap-2 mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCurrentSingleDate(undefined);
                          setCurrentRange({ from: undefined, to: undefined });
                          setCurrentFilterField('customer_name');
                          setCurrentFilterValue('');
                          setCurrentSearchTerm('');
                          setFilterOpen(prev => ({ ...prev, dailyOrders: false }));
                        }}
                      >
                        Reset
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#0050C8] text-white hover:bg-[#003a8c]"
                        onClick={() => setFilterOpen(prev => ({ ...prev, dailyOrders: false }))}
                      >
                        Terapkan
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-[#0050C8]" />
                  Laporan Order Harian
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                </CardTitle>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Total Order: {getFilteredData.dailyOrders.length}</span>
                  {isFetching && <span className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Memperbarui...</span>}
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-[#0050C8]" />
                    <span className="ml-2">Memuat order...</span>
                  </div>
                ) : getFilteredData.dailyOrders.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Calendar className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p>Tidak ada order ditemukan</p>
                    <p className="text-sm">Coba sesuaikan pencarian atau filter Anda</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID Order</th>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deadline</th>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Designer</th>
                          <th className="px-6 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {getFilteredData.dailyOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-gray-50">
                            <td className="px-6 py-2 whitespace-nowrap text-sm font-medium text-gray-900">
                              {order.order_number}
                            </td>
                            <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-900">
                              {order.customer_name}
                            </td>
                            <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-900">
                              {order.created_at ? new Date(order.created_at).toLocaleDateString('id-ID') : 'N/A'}
                            </td>
                            <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-900">
                              {order.estimasi ? new Date(order.estimasi).toLocaleDateString('id-ID') : '-'}
                            </td>
                            <td className="px-6 py-2 whitespace-nowrap">
                              <Badge className={`${getStatusColor(order.order_statuses?.name || 'Unknown')}`}>
                                {order.order_statuses?.name || 'Unknown'}
                              </Badge>
                            </td>
                            <td className="px-6 py-2 whitespace-nowrap text-sm text-gray-900">
                              {order.desainer?.nama || '-'}
                            </td>
                            <td className="px-6 py-2 whitespace-nowrap text-sm text-center">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleViewOrderItems(order)}
                                className="hover:bg-blue-50 hover:text-[#0050C8] transition-colors duration-200"
                                title={`Lihat Item Order ${order.order_number}`}
                                disabled={isLoading || isFetching}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Transactions Report */}
        {activeTab === 'transactions' && (
          <div className="space-y-4">
            {/* Summary Cards for Transactions */}
            {!isLoading && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900 mb-2">Total Belum Dibayar</p>
                        <p className="text-2xl font-bold text-gray-900">{formatCurrency(transactionData.reduce((sum, transaction) => {
                          const totalOrder = typeof transaction.total === 'string'
                            ? Number(transaction.total.replace(/[^\d.-]/g, '')) || 0
                            : Number(transaction.total ?? 0) || 0;
                          const downPayment = transaction.downPayment || 0;
                          const pelunasan = transaction.pelunasan || 0;
                          const totalPaid = downPayment + pelunasan;
                          return sum + Math.max(0, totalOrder - totalPaid);
                        }, 0))}</p>
                      </div>
                      <Receipt className="h-5 w-5 text-red-600 mt-1" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900 mb-2">Total DP</p>
                        <p className="text-2xl font-bold text-gray-900">{formatCurrency(transactionData.reduce((sum, transaction) => sum + (transaction.downPayment || 0), 0))}</p>
                      </div>
                      <Receipt className="h-5 w-5 text-blue-600 mt-1" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900 mb-2">Total Pelunasan</p>
                        <p className="text-2xl font-bold text-gray-900">{formatCurrency(transactionData.reduce((sum, transaction) => sum + (transaction.pelunasan || 0), 0))}</p>
                      </div>
                      <Receipt className="h-5 w-5 text-green-600 mt-1" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-gray-900 mb-2">Total Pendapatan</p>
                        <p className="text-2xl font-bold text-gray-900">{formatCurrency(transactionsReportTotalRevenue)}</p>
                      </div>
                      <BarChart3 className="h-5 w-5 text-blue-600 mt-1" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Search and Filters for Transactions */}
            <div className="bg-white p-4 rounded-lg border">
              <div className="flex items-center justify-between gap-4">
                {/* Search Bar - Left */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Cari transaksi..."
                    className="pl-10"
                    value={getCurrentSearchTerm()}
                    onChange={(e) => setCurrentSearchTerm(e.target.value)}
                  />
                </div>

                {/* Filters - Right */}
                <div className="flex items-center gap-2">
                  {/* Filter Button */}
                  <Popover open={filterOpen.transactions} onOpenChange={(open) => setFilterOpen(prev => ({ ...prev, transactions: open }))}>
                    <PopoverTrigger asChild>
                      <Button
                        variant={isTransactionsFilterActive() ? 'default' : 'outline'}
                        className={`gap-2 ${isTransactionsFilterActive() ? 'bg-[#0050C8] text-white' : ''}`}
                      >
                        <SlidersHorizontal className="h-4 w-4" />
                        Filter
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[300px]" side="left" align="center" sideOffset={8}>
                      <div className="mb-3 font-semibold text-sm">
                        Filter Transaksi
                      </div>

                      {/* Field Filter */}
                      <div className="mb-3">
                        <label className="block text-xs font-semibold mb-1">Field</label>
                        <Select value={getCurrentFilterField()} onValueChange={setCurrentFilterField}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {currentFilterFields.map((field) => (
                              <SelectItem key={field.value} value={field.value}>
                                {field.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Date or Value Filter */}
                      {getCurrentFilterField() === 'tanggal' ? (
                        <>
                          <Select value={getCurrentDateMode()} onValueChange={setCurrentDateMode}>
                            <SelectTrigger className="w-full mb-2">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="single">Per Tanggal</SelectItem>
                              <SelectItem value="range">Rentang Tanggal</SelectItem>
                            </SelectContent>
                          </Select>
                          {getCurrentDateMode() === 'single' ? (
                            <CalendarComponent
                              mode="single"
                              selected={getCurrentSingleDate()}
                              onSelect={(date) => setCurrentSingleDate(date)}
                              className="w-full"
                              classNames={{
                                day_selected: "bg-[#0050C8] text-white hover:bg-[#003a8c]",
                                day_today: "border border-[#0050C8]",
                                day_range_end: "bg-[#0050C8] text-white",
                              }}
                            />
                          ) : (
                            <CalendarComponent
                              mode="range"
                              selected={getCurrentRange()}
                              onSelect={(value) => setCurrentRange(value as any)}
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
                            value={getCurrentFilterValue()}
                            onChange={e => setCurrentFilterValue(e.target.value)}
                            placeholder="Ketik kata kunci..."
                          />
                        </div>
                      )}

                      <div className="flex justify-end gap-2 mt-3">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCurrentSingleDate(undefined);
                            setCurrentRange({ from: undefined, to: undefined });
                            setCurrentFilterField('customer_name');
                            setCurrentFilterValue('');
                            setCurrentSearchTerm('');
                            setFilterOpen(prev => ({ ...prev, transactions: false }));
                          }}
                        >
                          Reset
                        </Button>
                        <Button
                          size="sm"
                          className="bg-[#0050C8] text-white hover:bg-[#003a8c]"
                          onClick={() => setFilterOpen(prev => ({ ...prev, transactions: false }))}
                        >
                          Terapkan
                        </Button>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-[#0050C8]" />
                  Laporan Transaksi
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                </CardTitle>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Total Transaksi: {transactionData.length}</span>
                  {isFetching && <span className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" /> Memperbarui...</span>}
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-[#0050C8]" />
                    <span className="ml-2">Memuat transaksi...</span>
                  </div>
                ) : transactionData.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Receipt className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                    <p>Tidak ada transaksi ditemukan</p>
                    <p className="text-sm">Coba sesuaikan pencarian atau filter Anda</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID Order</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal Order</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal Pembayaran</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status Pembayaran</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Total</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {transactionData.map((transaction) => (
                          <tr key={transaction.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{transaction.id}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.customer}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.orderDate}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.date}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{transaction.category}</td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(transaction.status)}`}>
                                {transaction.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              <div className="flex flex-col gap-1">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full w-fit ${getPaymentStatusColor(transaction.paymentStatus)}`}>
                                  {transaction.paymentStatus || 'Belum Dibayar'}
                                </span>
                                {transaction.paymentStatus === 'Belum Lunas' && (
                                  <span className="text-xs text-gray-500">
                                    DP: {formatCurrency(transaction.downPayment || 0)}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-[#0050C8]">{formatCurrency(transaction.total || 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Cashier Transactions Tab */}
        {activeTab === 'cashier-transactions' && (
          <div className="space-y-4">
            {/* Summary Cards - matching Transaction.tsx Penjualan tab */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 mb-2">Total Penjualan</p>
                      <p className="text-2xl font-bold text-green-600">
                        {formatCurrency(formattedCashierData.reduce((sum, t) => sum + (Number(t.sub_total) || 0), 0))}
                      </p>
                    </div>
                    <Receipt className="h-5 w-5 text-green-600 mt-1" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 mb-2">Total Transaksi</p>
                      <p className="text-2xl font-bold text-blue-600">{formattedCashierData.length}</p>
                    </div>
                    <BarChart3 className="h-5 w-5 text-blue-600 mt-1" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 mb-2">Total Diskon</p>
                      <p className="text-2xl font-bold text-orange-600">
                        {formatCurrency(formattedCashierData.reduce((sum, t) => sum + (Number(t.discount) || 0), 0))}
                      </p>
                    </div>
                    <Receipt className="h-5 w-5 text-orange-600 mt-1" />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-gray-900 mb-2">Total Pajak</p>
                      <p className="text-2xl font-bold text-purple-600">
                        {formatCurrency(formattedCashierData.reduce((sum, t) => sum + (Number(t.ppn) || 0), 0))}
                      </p>
                    </div>
                    <Receipt className="h-5 w-5 text-purple-600 mt-1" />
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Search and Filter - matching daily-orders tab filter */}
            <div className="bg-white p-4 rounded-lg border">
              <div className="flex items-center justify-between">
                {/* Search Bar */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Cari transaksi kasir..."
                    className="pl-10"
                    value={searchTerm.cashier}
                    onChange={(e) => setSearchTerm(prev => ({ ...prev, cashier: e.target.value }))}
                  />
                </div>

                {/* Filter Button + Popover */}
                <Popover open={filterOpen.cashier} onOpenChange={(open) => setFilterOpen(prev => ({ ...prev, cashier: open }))}>
                  <PopoverTrigger asChild>
                    <Button
                      variant={cashierFilterField !== 'transaction_code' || cashierFilterValue || cashierFilter !== 'all' ? 'default' : 'outline'}
                      className={`gap-2 ${cashierFilterField !== 'transaction_code' || cashierFilterValue || cashierFilter !== 'all' ? 'bg-[#0050C8] text-white' : ''}`}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      Filter
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px]" side="left" align="center" sideOffset={8}>
                    <div className="mb-3 font-semibold text-sm">
                      Filter Transaksi Kasir
                    </div>

                    {/* Status Filter */}
                    <div className="mb-3">
                      <label className="block text-xs font-semibold mb-1">Status Struk</label>
                      <Select value={cashierFilter} onValueChange={setCashierFilter}>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Semua Status</SelectItem>
                          <SelectItem value="printed">Tercetak</SelectItem>
                          <SelectItem value="not_printed">Belum Dicetak</SelectItem>
                          <SelectItem value="cash">Tunai</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Field Filter */}
                    <div className="mb-3">
                      <label className="block text-xs font-semibold mb-1">Field</label>
                      <Select
                        value={cashierFilterField}
                        onValueChange={(v) => {
                          setCashierFilterField(v);
                          setCashierFilterValue('');
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="transaction_code">Kode Transaksi</SelectItem>
                          <SelectItem value="tanggal">Tanggal</SelectItem>
                          <SelectItem value="payment_method">Metode Bayar</SelectItem>
                          <SelectItem value="product_name">Nama Produk</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Date or Value Filter */}
                    {cashierFilterField === 'tanggal' ? (
                      <>
                        <Select value={dateMode.cashier} onValueChange={(v) => setDateMode(prev => ({ ...prev, cashier: v as any }))}>
                          <SelectTrigger className="w-full mb-2">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="single">Per Tanggal</SelectItem>
                            <SelectItem value="range">Rentang Tanggal</SelectItem>
                          </SelectContent>
                        </Select>
                        {dateMode.cashier === 'single' ? (
                          <CalendarComponent
                            mode="single"
                            selected={singleDate.cashier}
                            onSelect={(date) => setSingleDate(prev => ({ ...prev, cashier: date }))}
                            className="w-full"
                            classNames={{
                              day_selected: "bg-[#0050C8] text-white hover:bg-[#003a8c]",
                              day_today: "border border-[#0050C8]",
                              day_range_end: "bg-[#0050C8] text-white",
                            }}
                          />
                        ) : (
                          <CalendarComponent
                            mode="range"
                            selected={range.cashier}
                            onSelect={(value) => setRange(prev => ({ ...prev, cashier: value as any }))}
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
                          value={cashierFilterValue}
                          onChange={(e) => setCashierFilterValue(e.target.value)}
                          placeholder={
                            cashierFilterField === 'transaction_code' ? 'Ketik kode transaksi...' :
                            cashierFilterField === 'payment_method' ? 'Ketik metode bayar...' :
                            'Ketik nama produk...'
                          }
                        />
                      </div>
                    )}

                    <div className="flex justify-end gap-2 mt-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCashierFilter('all');
                          setCashierFilterField('transaction_code');
                          setCashierFilterValue('');
                          setSearchTerm(prev => ({ ...prev, cashier: '' }));
                          setDateMode(prev => ({ ...prev, cashier: 'single' }));
                          setSingleDate(prev => ({ ...prev, cashier: undefined }));
                          setRange(prev => ({ ...prev, cashier: { from: undefined, to: undefined } }));
                          setFilterOpen(prev => ({ ...prev, cashier: false }));
                        }}
                      >
                        Reset
                      </Button>
                      <Button
                        size="sm"
                        className="bg-[#0050C8] text-white hover:bg-[#003a8c]"
                        onClick={() => setFilterOpen(prev => ({ ...prev, cashier: false }))}
                      >
                        Terapkan
                      </Button>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {/* Riwayat Produk Terjual */}
            {cashierSalesData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-[#0050C8]" />
                    Riwayat Produk Terjual ({cashierSalesData.length} produk)
                  </CardTitle>
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <span>Total: {cashierSalesData.reduce((sum, item) => sum + item.quantity, 0)} item</span>
                    <span>|</span>
                    <span>Pendapatan: {formatCurrency(cashierSalesData.reduce((sum, item) => sum + item.revenue, 0))}</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No</th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Produk</th>
                          <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Jumlah Terjual</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Total Pendapatan</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Rata-rata/Harga</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {cashierSalesData.map((item, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-6 py-3 text-sm text-gray-500">{index + 1}</td>
                            <td className="px-6 py-3 text-sm font-medium text-gray-900">{item.product}</td>
                            <td className="px-6 py-3 text-sm text-center">
                              <span className="inline-flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                                {item.quantity}
                              </span>
                            </td>
                            <td className="px-6 py-3 text-sm text-right font-semibold text-[#0050C8]">
                              {formatCurrency(item.revenue)}
                            </td>
                            <td className="px-6 py-3 text-sm text-right text-gray-600">
                              {item.quantity > 0 ? formatCurrency(item.revenue / item.quantity) : '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}


        {/* Edit Order Modal */}
        {isEditModalOpen && selectedOrderForEdit && (
          <RequestOrderModal
            open={isEditModalOpen}
            onClose={handleCloseEditModal}
            onSubmit={(orderData) => {
              try {
                // Handle order update

                toast({
                  title: "Order Diperbarui",
                  description: "Data order berhasil diperbarui",
                });

                handleCloseEditModal();
                refetch(); // Refresh data
              } catch (error) {
                toast({
                  title: "Error",
                  description: "Gagal memperbarui order",
                  variant: "destructive"
                });
              }
            }}
            editingOrder={selectedOrderForEdit}
          />
        )}

        {/* View Order Items Modal */}
        {isViewItemsModalOpen && selectedOrderForItems && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Daftar Item Order #{selectedOrderForItems.order_number}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCloseViewItemsModal}
                  className="hover:bg-gray-100"
                >
                  <XCircle className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Customer:</span>
                      <p className="text-gray-900">{selectedOrderForItems.customer_name}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Tanggal Order:</span>
                      <p className="text-gray-900">
                        {selectedOrderForItems.created_at ? new Date(selectedOrderForItems.created_at).toLocaleDateString('id-ID') : 'N/A'}
                      </p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Status:</span>
                      <p className="text-gray-900">{selectedOrderForItems.order_statuses?.name || 'Unknown'}</p>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Total Amount:</span>
                      <p className="text-gray-900 font-semibold">
                        {formatCurrency(selectedOrderForItems.total_amount || 0)}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Item yang Dipesan:</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nama Item</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deskripsi</th>
                          <th className="px-4 py-2 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Qty</th>
                          <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {selectedOrderForItems.order_items && selectedOrderForItems.order_items.length > 0 ? (
                          selectedOrderForItems.order_items.map((item: any, index: number) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm font-medium text-gray-900">
                                {item.item_name}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {item.description || '-'}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-900 text-center">
                                {item.quantity}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                                {formatCurrency(item.sub_total || 0)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                              Tidak ada item yang ditemukan
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <Button
                  variant="outline"
                  onClick={handleCloseViewItemsModal}
                  className="mr-2"
                >
                  Tutup
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'shifts' && (
          <ShiftHistoryTab />
        )}
      </div>
    </div>
  );
};

export default Report;
