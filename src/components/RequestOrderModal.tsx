import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency } from '@/services/productPricing';
import { useToast } from '@/hooks/use-toast';
import { generateOrderNumber, fetchNextOrderNumber, commitOrderNumber } from '@/services/orderService';
import { useOrders } from '@/hooks/useOrders';
import { useProducts, Product } from '@/hooks/useProducts';
import { useShift } from '@/hooks/useShift';
import { calculateProductPrice } from '@/services/productPricing';
import CustomerInfoSection from './order/CustomerInfoSection';
import ItemFormSection from './order/ItemFormSection';
import OrderListSection from './order/OrderListSection';
import ServiceCostSection from './order/ServiceCostSection';
import PriceSummarySection from './order/PriceSummarySection';
import OrderActionButtons from './order/OrderActionButtons';
import { Order } from '@/types';
import { useOrderStatus, OrderStatus as DBOrderStatus } from '@/hooks/useOrderStatus';
import { databaseService } from '@/services/databaseService';
import { Employee } from '@/types';
import { usePrintOverlay } from '@/hooks/usePrintOverlay';
import { PrintOverlay } from '@/components/PrintOverlay';
import { mapOrderItemsWithNames } from '@/utils/productMapping';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { generateCustomerCode } from '@/hooks/useCustomers';
import AddStockModal from '@/components/AddStockModal';
import { X, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useOrderTemplates } from '@/hooks/useOrderTemplates';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';


type PaymentType = string;

// Helper function to get today's date in local timezone as YYYY-MM-DD
const getLocalDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Helper function to get current time in local timezone as HH:MM
const getLocalTimeString = () => {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

const formatItemCode = (value: number | string): string => {
  const numericValue = Number(value);
  if (Number.isNaN(numericValue)) {
    return String(value);
  }
  return numericValue.toString().padStart(3, '0');
};

const initialFormData = {
  orderNumber: '',
  customer: '',
  customerId: '',
  tanggal: getLocalDateString(),
  waktu: getLocalTimeString(),
  estimasi: '',
  estimasiWaktu: '',
  outdoor: false,
  laserPrinting: false,
  mugNota: false,
  jasaDesain: '',
  biayaLain: '',
  subTotal: '',
  discount: 0,
  discount_type: 'percent' as 'percent' | 'nominal',
  ppn: 10,
  paymentType: '' as PaymentType | '',
  bank: '',
  admin: '',
  desainer: '',
  komputer: '',
  notes: '',
  status_id: null as number | null,
  downPayment: '',
  pelunasan: '',
  taxChecked: false,
  createdAt: undefined as string | undefined,
};

type FormData = typeof initialFormData;

interface OrderItem {
  id: string;
  bahan: string;
  item: string;
  ukuran: { panjang: string; lebar: string };
  quantity: string;
  finishing: string;
  subTotal: number;
  notes?: string;
}

type SubmittedOrderData = FormData & {
  items: OrderItem[];
  totalPrice: string;
}

interface RequestOrderModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (orderData: SubmittedOrderData) => void;
  editingOrder?: Order | null;
  onReopen?: (editingOrder?: Order | null) => void;
}

// Helper to safely parse and format a date string in local timezone, defaulting to today if missing/invalid
function safeDateString(dateValue: unknown): string {
  if (!dateValue) return getLocalDateString();

  const d = new Date(dateValue as string);
  if (isNaN(d.getTime())) return getLocalDateString();

  // Convert to local date string in YYYY-MM-DD format
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const RequestOrderModal = ({ open, onClose, onSubmit, editingOrder, onReopen }: RequestOrderModalProps) => {
  const { toast } = useToast();
  const { createOrder, isCreatingOrder, updateOrder, isUpdatingOrder } = useOrders();
  const { activeShift, fetchActiveShift } = useShift();

  // activeShift bisa masih null saat halaman baru di-mount (fetch belum selesai),
  // jadi ambil ulang langsung dari DB agar shift_id tidak tersimpan kosong.
  const resolveShiftId = async (): Promise<string | null> => {
    if (activeShift?.id) return activeShift.id;
    const shift = await fetchActiveShift();
    return shift?.id || null;
  };

  const queryClient = useQueryClient();

  // Nama customer yang diketik manual (tidak dipilih dari daftar) otomatis disimpan
  // ke daftar customer. Jika nama sudah ada, pakai customer tersebut agar tidak dobel.
  const resolveCustomerId = async (): Promise<string | null> => {
    if (formData.customerId) return formData.customerId;

    const customerName = formData.customer.trim();
    if (!customerName) return null;

    try {
      const existingCustomers = await databaseService.query<{ id: string; nama: string }>('customers', {
        select: 'id, nama'
      });
      const existing = existingCustomers?.find(
        c => c.nama?.trim().toLowerCase() === customerName.toLowerCase()
      );

      let customerId: string;
      if (existing) {
        customerId = existing.id;
      } else {
        const newCustomer = await databaseService.create<{ id: string; kode: string; nama: string }>('customers', {
          kode: await generateCustomerCode(),
          nama: customerName,
        });
        customerId = newCustomer.id;
        queryClient.invalidateQueries({ queryKey: ['customers'] });
        toast({
          title: "Customer Baru Disimpan",
          description: `"${customerName}" ditambahkan ke daftar customer.`,
        });
      }

      // Simpan id ke form agar simpan berikutnya (mis. konfirmasi lalu cetak) tidak membuat customer lagi
      setFormData(prev => ({ ...prev, customerId }));
      return customerId;
    } catch (error) {
      // Gagal menyimpan customer tidak boleh menggagalkan penyimpanan order
      console.error('Gagal menyimpan customer baru otomatis:', error);
      return null;
    }
  };
  const { data: products } = useProducts();
  // Tambahkan query untuk materials
  const { data: materials = [], refetch: refetchMaterials } = useQuery({
    queryKey: ['materials'],
    queryFn: async () => {
      try {
        const { databaseService } = await import('@/services/databaseService');
        await databaseService.initialize();
        const data = await databaseService.query('materials', {
          select: 'id, kode, nama, satuan, lebar_maksimum'
        });
        return data || [];
      } catch (error) {
        console.error('Error fetching materials:', error);
        throw error;
      }
    },
  });
  const { data: statuses, isLoading: statusesLoading } = useOrderStatus();
  const {
    isOpen: isPrintOverlayOpen,
    printType,
    printData,
    closePrintOverlay,
    handlePrint,
    printReceipt,
    openPrintOverlay,
  } = usePrintOverlay();

  const [formData, setFormData] = useState<FormData>({
    ...initialFormData,
    orderNumber: '',
  });
  const [orderNumberLoading, setOrderNumberLoading] = useState(false);
  const [orderNumberGenerated, setOrderNumberGenerated] = useState(false); // Track if order number already generated
  const isSavingRef = useRef(false);
  const customerInputRef = useRef<HTMLInputElement>(null);

  // Order baru: langsung fokus ke field customer (setelah dialog selesai dirender)
  const focusCustomerInput = () => {
    setTimeout(() => customerInputRef.current?.focus(), 0);
  };
  const loadedOrderIdRef = useRef<string | null>(null);

  const [currentItem, setCurrentItem] = useState({
    id: '',
    bahan: '',
    item: '',
    ukuran: { panjang: '', lebar: '' },
    quantity: '',
    finishing: 'Lembaran',
    notes: ''
  });

  const [orderList, setOrderList] = useState<OrderItem[]>([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [admins, setAdmins] = useState<Employee[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [hasEditChanges, setHasEditChanges] = useState(false);
  const [initialFormDataSnapshot, setInitialFormDataSnapshot] = useState<FormData | null>(null);
  const [initialOrderListSnapshot, setInitialOrderListSnapshot] = useState<OrderItem[]>([]);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [hasFormDataChanges, setHasFormDataChanges] = useState(false);
  const [hasItemsAdded, setHasItemsAdded] = useState(false);
  const [hasItemsDeleted, setHasItemsDeleted] = useState(false);
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isModalPaused, setIsModalPaused] = useState(false);
  const [hasItemFormChanges, setHasItemFormChanges] = useState(false);
  const [hasPostConfirmationChanges, setHasPostConfirmationChanges] = useState(false);
  const [wasConfirmedBeforePrint, setWasConfirmedBeforePrint] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null); // Track order created by handleConfirm

  // Order Templates logic
  const { templates, saveTemplate, deleteTemplate } = useOrderTemplates();
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState('');

  const handleLoadTemplate = (templateId: string) => {
    const template = templates.find((t) => t.id === templateId);
    if (!template) return;

    // 1. Update form data (customer, etc)
    setFormData((prev) => ({
      ...prev,
      ...template.formData,
    }));

    // 2. Load the first item into the entry form instead of the list
    if (template.orderList && template.orderList.length > 0) {
      const templateItem = template.orderList[0];
      setCurrentItem({
        id: '', // Will be generated when added to list
        bahan: templateItem.bahan || '',
        item: templateItem.item || '',
        ukuran: templateItem.ukuran || { panjang: '', lebar: '' },
        quantity: templateItem.quantity?.toString() || '',
        finishing: templateItem.finishing || 'Lembaran',
        notes: templateItem.notes || ''
      });

      setHasItemFormChanges(true);
    }

    // Reset order list if it was a template-wide replace (optional, but requested behavior implies list starts empty)
    // We'll leave existing items alone just in case the user wants to mix, 
    // but the template items won't be auto-added.

    setHasUnsavedChanges(true);
  };

  const hasCurrentItemData = !!(
    currentItem.item ||
    currentItem.bahan ||
    currentItem.notes ||
    currentItem.quantity ||
    currentItem.ukuran.panjang ||
    currentItem.ukuran.lebar
  );

  const handleSaveTemplate = () => {
    if (!templateName.trim()) {
      toast({
        title: "Gagal",
        description: "Nama template tidak boleh kosong",
        variant: "destructive",
      });
      return;
    }

    // Isi form item di kiri (belum diklik Tambah) disimpan sebagai item pertama,
    // karena item pertama yang dimuat kembali ke form saat template dipilih.
    // Form tidak di-reset, jadi data yang sedang diisi tetap ada setelah disimpan.
    const templateItems: OrderItem[] = hasCurrentItemData
      ? [{ ...currentItem, subTotal: calculateItemSubTotal(currentItem) }, ...orderList]
      : orderList;

    saveTemplate(templateName, formData, templateItems);
    setTemplateName('');
    setShowSaveTemplate(false);

    toast({
      title: "Template Disimpan",
      description: `Template "${templateName}" berhasil disimpan.`,
    });
  };

  const generateNextItemId = () => {
    const nextNumber = orderList.length + 1;
    return formatItemCode(nextNumber);
  };

  useEffect(() => {
    const total = orderList.reduce((sum, item) => sum + Number(item.subTotal || 0), 0);
    setTotalPrice(total);

    // Set hasItemsAdded berdasarkan apakah ada item di orderList
    if (orderList.length > 0 && !isEditMode) {
      setHasItemsAdded(true);
    }
  }, [orderList, isEditMode]);

  useEffect(() => {
    setHasUnsavedChanges(true);
  }, [formData]);

  useEffect(() => {
    if (editingItemId) {
      setHasUnsavedChanges(true);
    }
  }, [currentItem, editingItemId]);

  // Reset isConfirmed when there are changes
  useEffect(() => {
    if (hasUnsavedChanges || hasEditChanges || hasFormDataChanges || hasItemsAdded || hasItemsDeleted || hasItemFormChanges) {
      setIsConfirmed(false);
    }
  }, [hasUnsavedChanges, hasEditChanges, hasFormDataChanges, hasItemsAdded, hasItemsDeleted, hasItemFormChanges]);

  // Track changes after confirmation for specific fields
  useEffect(() => {
    if (isConfirmed) {
      const hasJasaDesainChanged = formData.jasaDesain !== initialFormDataSnapshot?.jasaDesain;
      const hasBiayaLainChanged = formData.biayaLain !== initialFormDataSnapshot?.biayaLain;
      const hasSubTotalChanged = totalPrice !== (initialFormDataSnapshot ?
        calculateOrderTotal(
          orderList,
          initialFormDataSnapshot.jasaDesain ? parseFloat(initialFormDataSnapshot.jasaDesain) || 0 : 0,
          initialFormDataSnapshot.biayaLain ? parseFloat(initialFormDataSnapshot.biayaLain) || 0 : 0,
          initialFormDataSnapshot.discount || 0,
          initialFormDataSnapshot.ppn || 10,
          initialFormDataSnapshot.taxChecked
        ).total : 0);
      const hasAdminChanged = formData.admin !== initialFormDataSnapshot?.admin;
      const hasDesainerChanged = formData.desainer !== initialFormDataSnapshot?.desainer;
      const hasKomputerChanged = formData.komputer !== initialFormDataSnapshot?.komputer;

      const hasRelevantChanges = hasJasaDesainChanged || hasBiayaLainChanged || hasSubTotalChanged ||
        hasAdminChanged || hasDesainerChanged || hasKomputerChanged;

      setHasPostConfirmationChanges(hasRelevantChanges);
    } else {
      setHasPostConfirmationChanges(false);
    }
  }, [
    isConfirmed,
    formData.jasaDesain,
    formData.biayaLain,
    formData.admin,
    formData.desainer,
    formData.komputer,
    totalPrice,
    orderList,
    initialFormDataSnapshot
  ]);

  // Detect changes in item form
  useEffect(() => {
    const hasChanges = currentItem.item || currentItem.bahan || currentItem.quantity || currentItem.finishing ||
      currentItem.ukuran.panjang || currentItem.ukuran.lebar;
    setHasItemFormChanges(!!hasChanges);
  }, [currentItem]);

  // Deteksi perubahan pada customer, date, service costs, dan order action
  useEffect(() => {
    if (isEditMode && initialFormDataSnapshot) {
      const hasCustomerChanged = formData.customer !== initialFormDataSnapshot.customer;
      const hasDateChanged = formData.tanggal !== initialFormDataSnapshot.tanggal;
      const hasAdminChanged = formData.admin !== initialFormDataSnapshot.admin;
      const hasDesainerChanged = formData.desainer !== initialFormDataSnapshot.desainer;
      const hasStatusChanged = formData.status_id !== initialFormDataSnapshot.status_id;
      const hasJasaDesainChanged = formData.jasaDesain !== initialFormDataSnapshot.jasaDesain;
      const hasBiayaLainChanged = formData.biayaLain !== initialFormDataSnapshot.biayaLain;
      const hasDiscountChanged = formData.discount !== initialFormDataSnapshot.discount;
      const hasPpnChanged = formData.ppn !== initialFormDataSnapshot.ppn;
      const hasPaymentTypeChanged = formData.paymentType !== initialFormDataSnapshot.paymentType;
      const hasBankChanged = formData.bank !== initialFormDataSnapshot.bank;
      const hasKomputerChanged = formData.komputer !== initialFormDataSnapshot.komputer;
      const hasNotesChanged = formData.notes !== initialFormDataSnapshot.notes;
      const hasOutdoorChanged = formData.outdoor !== initialFormDataSnapshot.outdoor;
      const hasLaserPrintingChanged = formData.laserPrinting !== initialFormDataSnapshot.laserPrinting;
      const hasMugNotaChanged = formData.mugNota !== initialFormDataSnapshot.mugNota;
      const hasEstimasiChanged = formData.estimasi !== initialFormDataSnapshot.estimasi;
      const hasEstimasiWaktuChanged = formData.estimasiWaktu !== initialFormDataSnapshot.estimasiWaktu;
      const hasDownPaymentChanged = formData.downPayment !== initialFormDataSnapshot.downPayment;
      const hasPelunasanChanged = formData.pelunasan !== initialFormDataSnapshot.pelunasan;
      const hasTaxCheckedChanged = formData.taxChecked !== initialFormDataSnapshot.taxChecked;
      setHasFormDataChanges(
        hasCustomerChanged || hasDateChanged || hasAdminChanged || hasDesainerChanged ||
        hasStatusChanged || hasJasaDesainChanged || hasBiayaLainChanged || hasDiscountChanged ||
        hasPpnChanged || hasPaymentTypeChanged || hasBankChanged || hasKomputerChanged ||
        hasNotesChanged || hasOutdoorChanged || hasLaserPrintingChanged || hasMugNotaChanged ||
        hasEstimasiChanged || hasEstimasiWaktuChanged || hasDownPaymentChanged || hasPelunasanChanged || hasTaxCheckedChanged
      );
    } else {
      setHasFormDataChanges(false);
    }
  }, [
    formData.customer, formData.tanggal, formData.admin, formData.desainer, formData.status_id,
    formData.jasaDesain, formData.biayaLain, formData.discount, formData.ppn, formData.paymentType,
    formData.bank, formData.komputer, formData.notes, formData.outdoor, formData.laserPrinting,
    formData.mugNota, formData.estimasi, formData.estimasiWaktu, formData.downPayment, formData.pelunasan, formData.taxChecked,
    isEditMode, initialFormDataSnapshot
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const handleFormDataChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateCurrentItem = (field: keyof typeof currentItem, value: any) => {
    setCurrentItem(prev => ({ ...prev, [field]: value }));
  };

  const resetCurrentItem = () => {
    setCurrentItem({
      id: '',
      bahan: '',
      item: '',
      ukuran: { panjang: '', lebar: '' },
      quantity: '',
      finishing: 'Lembaran',
      notes: ''
    });
    setEditingItemId(null);
    setHasItemFormChanges(false);
    // This will automatically re-enable the fields in ServiceCostSection
  };

  const calculateItemSubTotal = (item: typeof currentItem): number => {
    console.log('🔍 Calculating subtotal for item:', {
      itemCode: item.item,
      bahan: item.bahan,
      quantity: item.quantity,
      ukuran: item.ukuran
    });

    if (!products || !item.item || !item.quantity) {
      console.log('❌ Missing required data for subtotal calculation');
      return 0;
    }

    // Cari produk berdasarkan kode item, bukan bahan
    const product = products.find(p => p.kode === item.item);
    console.log('🔍 Product found:', product);

    if (!product) {
      console.log('❌ Product not found for code:', item.item);
      return 0;
    }

    const panjang = (item.ukuran.panjang && item.ukuran.panjang !== '' && item.ukuran.panjang !== 'null') ? parseFloat(item.ukuran.panjang as string) || 0 : 0;
    const lebar = (item.ukuran.lebar && item.ukuran.lebar !== '' && item.ukuran.lebar !== 'null') ? parseFloat(item.ukuran.lebar as string) || 0 : 0;
    const quantity = item.quantity ? parseInt(item.quantity) || 0 : 0;

    console.log('📏 Parsed values:', { panjang, lebar, quantity });

    // Ambil data material dari tabel materials (lebar_maksimum)
    const material = materials.find((m: any) => m.kode === item.bahan) as any;
    const lebarMaksimum = material?.lebar_maksimum;
    const materialForPricing = lebarMaksimum ? { lebar_maksimum: lebarMaksimum } : undefined;

    console.log('🧱 Material info:', { materialCode: item.bahan, material, lebarMaksimum });

    let subtotal = calculateProductPrice(product, quantity, panjang, lebar, materialForPricing);
    console.log('💰 Price from calculateProductPrice:', subtotal);

    // Add finishing cost if selected
    if (item.finishing && item.finishing !== 'none') {
      const finishingService = products.find(p => p.kode === item.finishing);
      if (finishingService) {
        const finishingCost = (finishingService.harga_jual || 0) * quantity;
        console.log('✨ Adding finishing cost:', { finishing: item.finishing, cost: finishingCost });
        subtotal += finishingCost;
      }
    }

    console.log(' Final subtotal:', subtotal);
    return subtotal;
  };

  const addToOrderList = () => {
    if (!currentItem.item || !currentItem.quantity || !currentItem.bahan) {
      toast({
        title: "Gagal",
        description: "Mohon lengkapi semua field yang diperlukan",
        variant: "destructive",
      });
      return;
    }

    const subTotal = calculateItemSubTotal(currentItem);
    const itemId = generateNextItemId();

    // Pastikan ukuran tetap string (preserve decimal values as typed by user)
    const panjangStr = currentItem.ukuran.panjang ? String(currentItem.ukuran.panjang) : '';
    const lebarStr = currentItem.ukuran.lebar ? String(currentItem.ukuran.lebar) : '';
    const newOrderItem: OrderItem = {
      ...currentItem,
      id: itemId,
      ukuran: {
        panjang: panjangStr,
        lebar: lebarStr,
      },
      subTotal
    };

    setOrderList(prev => [...prev, newOrderItem]);
    setHasItemsAdded(true);
    resetCurrentItem();
    setHasItemFormChanges(false);
  };

  const deleteFromOrderList = (itemId: string) => {
    setOrderList(prev => {
      const newList = prev.filter(item => item.id !== itemId);
      return newList.map((item, index) => ({
        ...item,
        id: (index + 1).toString().padStart(3, '0')
      }));
    });
    // Set flag untuk tracking penghapusan item
    setHasItemsDeleted(true);
  };

  // Helper function to clean decimal values (remove trailing zeros)
  const cleanDecimal = (value: string | number): string => {
    if (!value) return '';
    const num = parseFloat(String(value));
    if (isNaN(num)) return '';
    // Convert to string and remove trailing zeros
    return String(num);
  };

  const editOrderItem = (item: OrderItem) => {
    // Pastikan ukuran tetap string (clean decimal values)
    setCurrentItem({
      ...item, id: item.id, notes: item.notes || '', ukuran: {
        panjang: cleanDecimal(item.ukuran.panjang),
        lebar: cleanDecimal(item.ukuran.lebar)
      }
    });
    setEditingItemId(item.id);
    // Tidak menghapus item dari order list, biarkan tetap ada untuk visual feedback
  };

  const calculateOrderTotal = (
    items: OrderItem[],
    jasaDesain?: number,
    biayaLain?: number,
    discount?: number,
    ppn?: number,
    taxChecked?: boolean,
    discountType?: 'percent' | 'nominal'
  ) => {
    const itemsTotal = items.reduce((sum, item) => sum + Number(item.subTotal || 0), 0);
    let total = itemsTotal;

    if (typeof jasaDesain !== 'undefined' && Number(jasaDesain) > 0) {
      total += Number(jasaDesain);
    }
    if (typeof biayaLain !== 'undefined' && Number(biayaLain) > 0) {
      total += Number(biayaLain);
    }

    let discountAmount = 0;
    if (typeof discount !== 'undefined' && Number(discount) > 0) {
      if (discountType === 'nominal') {
        discountAmount = Number(discount);
      } else {
        discountAmount = total * (Number(discount) / 100);
      }
      total -= discountAmount;
    }

    let taxAmount = 0;
    const isTaxChecked = typeof taxChecked === 'string' ? taxChecked === 'true' : Boolean(taxChecked);
    if (isTaxChecked && typeof ppn !== 'undefined' && Number(ppn) > 0) {
      taxAmount = total * (Number(ppn) / 100);
      total += taxAmount;
    }

    return {
      subtotal: itemsTotal,
      discountAmount,
      taxAmount,
      total
    };
  };

  const handleSave = async (shouldReset = true) => {
    if (isSavingRef.current) return;
    try {
      isSavingRef.current = true;
      
      // Validasi: admin wajib dipilih
      if (!formData.admin) {
        toast({
          title: "Admin Wajib Dipilih",
          description: "Pilih admin terlebih dahulu sebelum menyimpan orderan.",
          variant: "destructive",
        });
        isSavingRef.current = false;
        return;
      }
      
      // Validasi: metode pembayaran wajib dipilih jika ada uang muka atau pelunasan
      const hasDownPayment = parseFloat(formData.downPayment) > 0;
      const hasPelunasan = parseFloat(formData.pelunasan) > 0;
      if ((hasDownPayment || hasPelunasan) && !formData.paymentType) {
        toast({
          title: "Metode Pembayaran Wajib",
          description: "Pilih metode pembayaran terlebih dahulu sebelum menyimpan.",
          variant: "destructive",
        });
        isSavingRef.current = false;
        return;
      }

      let updatedOrderList = orderList;
      if (editingItemId && currentItem.item && currentItem.quantity && currentItem.bahan) {
        const subTotal = calculateItemSubTotal(currentItem);

        const updatedItem: OrderItem = {
          ...currentItem,
          id: editingItemId,
          subTotal
        };

        // Update item yang ada secara langsung tanpa mengubah urutan
        updatedOrderList = orderList.map(item => item.id === editingItemId ? updatedItem : item);
        setOrderList(updatedOrderList);
        resetCurrentItem();
      }

      const totals = calculateOrderTotal(
        updatedOrderList,
        parseFloat(formData.jasaDesain) || 0,
        parseFloat(formData.biayaLain) || 0,
        formData.discount || 0,
        formData.ppn || 10,
        formData.taxChecked,
        formData.discount_type
      );

      const dpAmount = parseFloat(formData.downPayment) || 0;
      const pelunasanAmount = parseFloat(formData.pelunasan) || 0;

      const originalOrder = editingOrder as any;
      const oldDp = originalOrder ? (parseFloat(originalOrder.down_payment) || 0) : 0;
      const oldPelunasan = originalOrder ? (parseFloat(originalOrder.pelunasan) || 0) : 0;
      const shiftId = await resolveShiftId();
      const customerId = await resolveCustomerId();

      const orderData = {
        customer_id: customerId,
        customer_name: formData.customer,
        tanggal: formData.tanggal,
        waktu: formData.waktu || null,
        estimasi: formData.estimasi || null,
        estimasi_waktu: formData.estimasiWaktu || null,
        outdoor: formData.outdoor || false,
        laser_printing: formData.laserPrinting || false,
        mug_nota: formData.mugNota || false,
        jasa_desain: parseFloat(formData.jasaDesain) || 0,
        biaya_lain: parseFloat(formData.biayaLain) || 0,
        sub_total: totals.subtotal,
        discount: formData.discount || 0,
        discount_type: formData.discount_type || 'percent',
        ppn: formData.taxChecked ? (formData.ppn || 10) : null,
        total_amount: totals.total,
        payment_type: formData.paymentType || null,

        // Separate DP payment method tracking (fixes dashboard showing wrong payment method)
        // Only update these if the amount actually changed or it's a new order
        dp_payment_type: !editingOrder
          ? (dpAmount > 0 ? (formData.paymentType || null) : null)
          : (dpAmount !== oldDp ? (formData.paymentType || null) : (originalOrder.dp_payment_type || null)),
        dp_payment_date: !editingOrder
          ? (dpAmount > 0 ? new Date().toISOString() : null)
          : (dpAmount !== oldDp ? new Date().toISOString() : (originalOrder.dp_payment_date || null)),
        dp_shift_id: !editingOrder
          ? (dpAmount > 0 ? shiftId : null)
          : (dpAmount !== oldDp ? shiftId : (originalOrder.dp_shift_id || null)),

        // Track pelunasan date separately
        pelunasan_payment_date: !editingOrder
          ? (pelunasanAmount > 0 ? new Date().toISOString() : null)
          : (pelunasanAmount !== oldPelunasan ? new Date().toISOString() : (originalOrder.pelunasan_payment_date || null)),
        pelunasan_shift_id: !editingOrder
          ? (pelunasanAmount > 0 ? shiftId : null)
          : (pelunasanAmount !== oldPelunasan ? shiftId : (originalOrder.pelunasan_shift_id || null)),

        bank: formData.bank || null,
        komputer: formData.komputer || null,
        notes: (editingOrder && 'notes' in editingOrder && editingOrder.notes) ? String(editingOrder.notes) : '',
        status_id: formData.status_id,
        admin_id: formData.admin || null,
        desainer_id: formData.desainer || null,
        down_payment: dpAmount || null,
        pelunasan: pelunasanAmount || null,
        tax_checked: formData.taxChecked || false,
      } as any; // Use type assertion to bypass strict typing for now

      // Saat mapping orderItems untuk insert/update ke supabase
      const items = updatedOrderList.map((item) => {
        // Convert product code to product name
        const product = products?.find(p => p.kode === item.item);
        const productName = product?.nama || item.item; // Fallback to code if name not found

        return {
          item_name: productName, // Save product name instead of code
          bahan: item.bahan || null,
          panjang: item.ukuran?.panjang && item.ukuran.panjang !== '' && item.ukuran.panjang !== 'null' ? parseFloat(item.ukuran.panjang) : null,
          lebar: item.ukuran?.lebar && item.ukuran.lebar !== '' && item.ukuran.lebar !== 'null' ? parseFloat(item.ukuran.lebar) : null,
          quantity: parseInt(item.quantity) || 0,
          finishing: item.finishing || null,
          sub_total: item.subTotal || 0,
          description: item.notes || null
        };
      });

      if (editingOrder) {
        await updateOrder({ orderId: editingOrder.id, orderData, items: items as any });
      } else if (createdOrderId) {
        // Order was already created via handleConfirm, update it instead of creating again
        await updateOrder({ orderId: createdOrderId, orderData, items: items as any });
      } else {
        await createOrder({ orderData: { ...orderData, order_number: formData.orderNumber }, items: items as any });
        // Commit the sequence number ONLY on successful save (prevents cancelled orders from consuming numbers)
        commitOrderNumber(formData.orderNumber);
      }

      onSubmit({
        ...formData,
        items: updatedOrderList,
        totalPrice: formatCurrency(totals.total)
      });

      setHasUnsavedChanges(false);
      setHasEditChanges(false);
      setHasFormDataChanges(false);
      setHasItemsAdded(false);
      setHasItemsDeleted(false);
      setInitialFormDataSnapshot(null);
      setInitialOrderListSnapshot([]);

      if (shouldReset) {
        loadedOrderIdRef.current = null;
        resetForm();
        onClose();
      } else {
        setInitialFormDataSnapshot({ ...formData });
        setInitialOrderListSnapshot([...updatedOrderList]);
      }

      return updatedOrderList; // Return the latest list for printing logic

      console.log('Order saved and submitted successfully');
    } catch (error) {
      console.error('Error saving order:', error);
    } finally {
      isSavingRef.current = false;
    }
  };

  const handleConfirm = async () => {
    if (isSavingRef.current) return;
    try {
      isSavingRef.current = true;
      // Validasi: metode pembayaran wajib dipilih jika ada uang muka atau pelunasan
      const hasDownPayment = parseFloat(formData.downPayment) > 0;
      const hasPelunasan = parseFloat(formData.pelunasan) > 0;
      if ((hasDownPayment || hasPelunasan) && !formData.paymentType) {
        toast({
          title: "Metode Pembayaran Wajib",
          description: "Pilih metode pembayaran terlebih dahulu sebelum mengkonfirmasi.",
          variant: "destructive",
        });
        isSavingRef.current = false;
        return;
      }

      let updatedOrderList = orderList;

      if (editingItemId && currentItem.item && currentItem.quantity && currentItem.bahan) {
        const subTotal = calculateItemSubTotal(currentItem);

        const updatedItem: OrderItem = {
          ...currentItem,
          id: editingItemId,
          subTotal
        };

        // Update item yang ada secara langsung tanpa mengubah urutan
        updatedOrderList = orderList.map(item => item.id === editingItemId ? updatedItem : item);
        setOrderList(updatedOrderList);
        resetCurrentItem();
      }

      const totals = calculateOrderTotal(
        updatedOrderList,
        parseFloat(formData.jasaDesain) || 0,
        parseFloat(formData.biayaLain) || 0,
        formData.discount || 0,
        formData.ppn || 10,
        formData.taxChecked
      );

      const dpAmount2 = parseFloat(formData.downPayment) || 0;
      const pelunasanAmount2 = parseFloat(formData.pelunasan) || 0;

      const originalOrderConfirm = editingOrder as any;
      const oldDpConfirm = originalOrderConfirm ? (parseFloat(originalOrderConfirm.down_payment) || 0) : 0;
      const oldPelunasanConfirm = originalOrderConfirm ? (parseFloat(originalOrderConfirm.pelunasan) || 0) : 0;
      const shiftId = await resolveShiftId();
      const customerId = await resolveCustomerId();

      const orderData = {
        customer_id: customerId,
        customer_name: formData.customer,
        tanggal: formData.tanggal,
        waktu: formData.waktu || null,
        estimasi: formData.estimasi || null,
        estimasi_waktu: formData.estimasiWaktu || null,
        outdoor: formData.outdoor || false,
        laser_printing: formData.laserPrinting || false,
        mug_nota: formData.mugNota || false,
        jasa_desain: parseFloat(formData.jasaDesain) || 0,
        biaya_lain: parseFloat(formData.biayaLain) || 0,
        sub_total: totals.subtotal,
        discount: formData.discount || 0,
        discount_type: formData.discount_type || 'percent',
        ppn: formData.taxChecked ? (formData.ppn || 10) : null,
        total_amount: totals.total,
        payment_type: formData.paymentType || null,
        dp_payment_type: !editingOrder
          ? (dpAmount2 > 0 ? (formData.paymentType || null) : null)
          : (dpAmount2 !== oldDpConfirm ? (formData.paymentType || null) : (originalOrderConfirm.dp_payment_type || null)),
        dp_payment_date: !editingOrder
          ? (dpAmount2 > 0 ? new Date().toISOString() : null)
          : (dpAmount2 !== oldDpConfirm ? new Date().toISOString() : (originalOrderConfirm.dp_payment_date || null)),
        dp_shift_id: !editingOrder
          ? (dpAmount2 > 0 ? shiftId : null)
          : (dpAmount2 !== oldDpConfirm && dpAmount2 > 0 ? shiftId : (originalOrderConfirm.dp_shift_id || null)),

        pelunasan_payment_date: !editingOrder
          ? (pelunasanAmount2 > 0 ? new Date().toISOString() : null)
          : (pelunasanAmount2 !== oldPelunasanConfirm ? new Date().toISOString() : (originalOrderConfirm.pelunasan_payment_date || null)),
        pelunasan_shift_id: !editingOrder
          ? (pelunasanAmount2 > 0 ? shiftId : null)
          : (pelunasanAmount2 !== oldPelunasanConfirm && pelunasanAmount2 > 0 ? shiftId : (originalOrderConfirm.pelunasan_shift_id || null)),

        bank: formData.bank || null,
        komputer: formData.komputer || null,
        notes: (editingOrder && 'notes' in editingOrder && editingOrder.notes) ? String(editingOrder.notes) : '',
        status_id: formData.status_id,
        admin_id: formData.admin || null,
        desainer_id: formData.desainer || null,
        down_payment: dpAmount2 || null,
        pelunasan: pelunasanAmount2 || null,
        tax_checked: formData.taxChecked || false,
      } as any; // Use type assertion to bypass strict typing for now

      // Saat mapping orderItems untuk insert/update ke supabase
      const items = updatedOrderList.map((item) => ({
        item_name: item.item,
        bahan: item.bahan || null,
        panjang: item.ukuran?.panjang && item.ukuran.panjang !== '' && item.ukuran.panjang !== 'null' ? parseFloat(item.ukuran.panjang) : null,
        lebar: item.ukuran?.lebar && item.ukuran.lebar !== '' && item.ukuran.lebar !== 'null' ? parseFloat(item.ukuran.lebar) : null,
        quantity: parseInt(item.quantity) || 0,
        finishing: item.finishing || null,
        sub_total: item.subTotal || 0,
        description: item.notes || null
      }));

      if (editingOrder) {
        await updateOrder({ orderId: editingOrder.id, orderData, items: items as any });
      } else if (createdOrderId) {
        // Order was already created via a previous confirm, update it
        await updateOrder({ orderId: createdOrderId, orderData, items: items as any });
      } else {
        // First time creating - store the returned order ID
        const newOrder = await createOrder({ orderData: { ...orderData, order_number: formData.orderNumber }, items: items as any }) as any;
        if (newOrder?.id) {
          setCreatedOrderId(String(newOrder.id));
        }
      }

      onSubmit({
        ...formData,
        items: updatedOrderList,
        totalPrice: formatCurrency(totals.total)
      });

      setHasUnsavedChanges(false);
      setHasEditChanges(false);
      setHasFormDataChanges(false);
      setHasItemsAdded(false);
      setHasItemsDeleted(false);
      setIsConfirmed(true); // Set confirmed state
      // Save snapshot after confirmation for tracking post-confirmation changes
      setInitialFormDataSnapshot({ ...formData });
      setInitialOrderListSnapshot([...updatedOrderList]);
      setHasPostConfirmationChanges(false);
      // Don't close modal after confirmation

      console.log('Order confirmed successfully');
    } catch (error) {
      console.error('Error confirming order:', error);
    } finally {
      isSavingRef.current = false;
    }
  };

  const handlePrintReceipt = async () => {
    // Map order items to include product names
    const mappedOrderList = mapOrderItemsWithNames(orderList, products || []);

    // Untuk printOrderList dan mapping lain yang butuh string:
    const printOrderList = mappedOrderList.map(item => ({
      id: item.id,
      item: item.itemName || item.item, // Use name instead of code
      quantity: parseInt(item.quantity) || 0,
      subTotal: item.subTotal,
      ukuran: {
        panjang: item.ukuran?.panjang ? String(item.ukuran.panjang) : '',
        lebar: item.ukuran?.lebar ? String(item.ukuran.lebar) : '',
      },
    }));

    const orderData = {
      orderNumber: formData.orderNumber,
      customerName: formData.customer,
      totalAmount: totalPrice,
      outdoor: formData.outdoor,
      laserPrinting: formData.laserPrinting,
      mugNota: formData.mugNota,
    };

    // Open print overlay
    printReceipt({ orderList: printOrderList, orderData });
  };

  const handlePrintSPK = async () => {
    try {
      // Auto-save data before opening print overlay (don't reset form)
      const latestOrderList = await handleSave(false);

      // Wait a moment for save to complete
      await new Promise(resolve => setTimeout(resolve, 300));

      // Use a fresh state read to ensure we get the latest orderList
      const currentOrderList = latestOrderList || orderList;

      // Map order items to include product names
      const mappedOrderList = mapOrderItemsWithNames(currentOrderList, products || []);

      // Untuk printOrderList dan mapping lain yang butuh string:
      const printOrderList = mappedOrderList.map(item => ({
        id: item.id,
        item: item.itemName || item.item, // Use name instead of code
        quantity: parseInt(item.quantity) || 0,
        subTotal: item.subTotal,
        description: item.notes || '', // Add description from notes
        finishing: item.finishing || '', // Add finishing data
        ukuran: {
          panjang: item.ukuran?.panjang ? String(item.ukuran.panjang) : '',
          lebar: item.ukuran?.lebar ? String(item.ukuran.lebar) : '',
        },
      }));

      // Get designer name from ID
      const designer = employees.find(emp => emp.id === formData.desainer);
      const designerName = designer?.nama || 'Belum ditugaskan';

      const currentTotalPrice = currentOrderList.reduce((sum, item) => sum + Number(item.subTotal || 0), 0);

      const orderData = {
        orderNumber: formData.orderNumber,
        customerName: formData.customer,
        totalAmount: currentTotalPrice,
        outdoor: formData.outdoor,
        laserPrinting: formData.laserPrinting,
        mugNota: formData.mugNota,
        estimasi: formData.estimasi,
        estimasiWaktu: formData.estimasiWaktu,
        komputer: formData.komputer || '-',
        desainer: designerName,
      };

      // Pause modal instead of closing it
      setIsModalPaused(true);
      openPrintOverlay('spk', { orderList: printOrderList, orderData });
    } catch (error) {
      console.error('Error saving before print spk:', error);
      toast({
        title: 'Error',
        description: 'Gagal menyimpan data sebelum print. Silakan coba lagi.',
        variant: 'destructive',
      });
    }
  };

  const handleReopenRequestOrderModal = () => {
    // Reopen the Request Order modal
    onClose(); // This will trigger the parent to reopen the modal
  };

  const handlePrintNota = async () => {
    try {
      // Auto-save data before opening print overlay (don't reset form)
      const latestOrderList = await handleSave(false);

      // Wait a moment for save to complete
      await new Promise(resolve => setTimeout(resolve, 300));

      // Create order data for print overlay using returned latestOrderList
      const currentListToPrint = latestOrderList || orderList;
      const totalCalculation = calculateOrderTotal(currentListToPrint, parseFloat(formData.jasaDesain || '0'), parseFloat(formData.biayaLain || '0'), formData.discount, formData.ppn, formData.taxChecked, formData.discount_type);

      // Get designer name from ID
      const designer = employees.find(emp => emp.id === formData.desainer);
      const designerName = designer?.nama || 'Belum ditugaskan';

      const orderData = {
        orderNumber: formData.orderNumber,
        customerName: formData.customer,
        totalAmount: totalCalculation.total,
        desain: parseFloat(formData.jasaDesain || '0'),
        biayaLainnya: parseFloat(formData.biayaLain || '0'),
        downPayment: parseFloat(formData.downPayment || '0'),
        pelunasan: parseFloat(formData.pelunasan || '0'),
        ppn: formData.ppn || 0,
        discount: formData.discount || 0,
        taxChecked: formData.taxChecked || false,
        paymentType: formData.paymentType || '-',
        estimasi: formData.estimasi,
        estimasiWaktu: formData.estimasiWaktu,
        komputer: formData.komputer || '-',
        desainer: designerName,
      };

      const orderListForPrint = currentListToPrint.map(item => {
        // Convert product code to product name
        const product = products?.find(p => p.kode === item.item);
        const productName = product?.nama || item.item; // Fallback to code if name not found

        return {
          id: item.id,
          item: productName, // Use product name instead of code
          quantity: Number(item.quantity) || 0,
          subTotal: Number(item.subTotal) || 0,
          ukuran: item.ukuran,
          description: item.notes || '',
          finishing: item.finishing,
        };
      });

      // Pause modal instead of closing it
      setIsModalPaused(true);
      openPrintOverlay('nota', { orderList: orderListForPrint, orderData });
    } catch (error) {
      console.error('Error saving before print nota:', error);
      toast({
        title: 'Error',
        description: 'Gagal menyimpan data sebelum print. Silakan coba lagi.',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    let defaultStatusId = null;
    const designStatus = statuses?.find(s => s.name.toLowerCase() === 'design');
    if (designStatus) defaultStatusId = designStatus.id;
    
    console.log('🔄 Resetting form to initial state...');
    setFormData({
      ...initialFormData,
      orderNumber: '', // Will be fetched asynchronously when opening a new order modal
      status_id: defaultStatusId,
    });
    setOrderList([]);
    resetCurrentItem();
    setTotalPrice(0);
    setHasUnsavedChanges(false);
    setHasEditChanges(false);
    setHasFormDataChanges(false);
    setHasItemsAdded(false);
    setHasItemsDeleted(false);
    setHasItemFormChanges(false);
    setInitialFormDataSnapshot(null);
    setInitialOrderListSnapshot([]);
    setIsConfirmed(false); // Reset confirmed state
    setIsModalPaused(false); // Reset modal pause state
    setCreatedOrderId(null); // Reset created order tracking
    setOrderNumberGenerated(false); // Reset flag so next open will generate new number
    setOrderNumberLoading(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handlePrintReceipt();
  };

  // Pre-fill form with editing order data
  useEffect(() => {
    // Reset modal pause state when modal opens, but only if it's not from a print operation
    if (open && !isModalPaused) {
      setIsModalPaused(false);
    }

    if (open) {
      if (editingOrder) {
        if (loadedOrderIdRef.current !== editingOrder.id) {
          console.log('📝 Loading editingOrder into form:', editingOrder.id);
          loadedOrderIdRef.current = editingOrder.id;

          setIsEditMode(true);
          setHasEditChanges(false);
          const dpPaymentType = (editingOrder as any).dp_payment_type || '';
          const mainPaymentType = dpPaymentType || (editingOrder as any).payment_type || '';

          const newFormData = {
            orderNumber: (editingOrder as any).order_number || editingOrder.orderNumber || '',
            customer: editingOrder.customer_name || editingOrder.customer || '',
            customerId: (editingOrder as Order & { customer_id?: string }).customer_id || '',
            tanggal: safeDateString(editingOrder.date),
            waktu: (editingOrder as any).waktu || new Date().toTimeString().slice(0, 5),
            estimasi: editingOrder.estimatedDate || (editingOrder as any).estimasi || '',
            estimasiWaktu: (editingOrder as any).estimasi_waktu || '',
            outdoor: (editingOrder as any).outdoor || false,
            laserPrinting: (editingOrder as any).laser_printing || false,
            mugNota: (editingOrder as any).mug_nota || false,
            jasaDesain: (editingOrder as any).jasa_desain?.toString() || '0',
            biayaLain: (editingOrder as any).biaya_lain?.toString() || '0',
            subTotal: '',
            discount: (editingOrder as any).discount || 0,
            discount_type: (editingOrder as any).discount_type || 'percent',
            ppn: (editingOrder as any).ppn || 10,
            paymentType: mainPaymentType,
            bank: (editingOrder as any).bank || '',
            admin: (editingOrder as any).admin_id || '',
            desainer: (editingOrder as any).desainer_id || '',
            komputer: (editingOrder as any).komputer || '',
            notes: (editingOrder as any).notes || '',
            status_id: (editingOrder as any).status_id || (editingOrder as any).order_statuses?.id || null,
            // Nilai 0 / "0.00" dianggap kosong agar checkbox Uang Muka / Pelunasan tidak ikut tercentang
            downPayment: Number((editingOrder as any).down_payment) > 0 ? String(Number((editingOrder as any).down_payment)) : '',
            pelunasan: Number((editingOrder as any).pelunasan) > 0 ? String(Number((editingOrder as any).pelunasan)) : '',
            taxChecked: (editingOrder as any).tax_checked || false,
            createdAt: (editingOrder as any).created_at || (editingOrder as any).createdAt || undefined,
          };

          setFormData(newFormData);
          // Simpan snapshot data awal untuk perbandingan
          setInitialFormDataSnapshot(newFormData);

          setTotalPrice(Number((editingOrder as any).total_amount) || 0);
          setHasUnsavedChanges(false);
          setHasFormDataChanges(false);
          setHasItemsAdded(false);
          setHasItemsDeleted(false);
          setHasItemFormChanges(false);
          setIsConfirmed(false);
          setIsModalPaused(false);
          setCreatedOrderId(null);

          // Set order items if available
          if ('order_items' in editingOrder && editingOrder.order_items) {
            const realItems = (editingOrder.order_items as any[]).map((item, index) => {
              const product = products?.find(p => p.nama === item.item_name || p.kode === item.item_name);
              const itemCode = product ? product.kode : item.item_name;

              return {
                id: (index + 1).toString().padStart(3, '0'),
                bahan: item.bahan,
                item: itemCode,
                ukuran: {
                  panjang: cleanDecimal(item.panjang),
                  lebar: cleanDecimal(item.lebar)
                },
                quantity: item.quantity?.toString() || '',
                finishing: item.finishing,
                subTotal: Number(item.sub_total) || 0,
                notes: item.description || ''
              };
            });
            setOrderList(realItems);
            setInitialOrderListSnapshot(realItems);
          } else {
            setInitialOrderListSnapshot([]);
          }

          // Reset item form tanpa mereset order list
          resetCurrentItem();
        }
      } else {
        // Create Mode (new order)
        // Only run resetForm if we haven't generated/initialized for this new order session yet
        if (!orderNumberGenerated && loadedOrderIdRef.current !== 'new') {
          console.log('🌱 Setting up form for new order...');
          loadedOrderIdRef.current = 'new';
          setIsEditMode(false);
          setHasEditChanges(false);
          setHasItemsAdded(false);
          setHasItemsDeleted(false);
          setHasItemFormChanges(false);
          setInitialFormDataSnapshot(null);
          setIsConfirmed(false); // Reset confirmed state for new order
          setCreatedOrderId(null); // Reset created order tracking for new order
          resetForm();
          focusCustomerInput();
        }
      }
    } else {
      // Modal is closed, reset the loaded order tracking ref
      loadedOrderIdRef.current = null;
    }
  }, [editingOrder, open, loadingEmployees, loadingAdmins, products, orderNumberGenerated, isModalPaused]);

  // Set default status_id to 'Design' when statuses are loaded and not editing
  useEffect(() => {
    if (!editingOrder && statuses && statuses.length > 0 && open) {
      const designStatus = statuses?.find(s => s.name.toLowerCase() === 'design');
      // Only set default if no status is currently selected (null)
      if (designStatus && !formData.status_id) {
        console.log('Setting default status to Design:', designStatus.id);
        setFormData(prev => ({ ...prev, status_id: designStatus.id }));
      }
    }
  }, [statuses, editingOrder, open, formData.status_id]);

  // Fetch a new order number when opening the modal for a new order
  useEffect(() => {
    let active = true;
    const fetchOrderNumber = async () => {
      // Only generate order number once when modal opens for new order
      if (orderNumberGenerated) {
        console.log('⏭️ Order number already generated, skipping...');
        return;
      }

      setOrderNumberLoading(true);
      console.log('🔢 Generating new order number...');
      const num = await fetchNextOrderNumber();
      console.log('✅ Order number generated:', num);
      if (active) {
        setFormData(prev => ({ ...prev, orderNumber: num }));
        setOrderNumberGenerated(true); // Mark as generated
        setOrderNumberLoading(false);
      }
    };
    if (open && !editingOrder) {
      fetchOrderNumber();
    }
    return () => {
      active = false;
    };
  }, [open, editingOrder, orderNumberGenerated]);

  // Fungsi untuk update item saja, tanpa menutup modal utama
  const handleUpdateItem = () => {
    if (editingItemId && currentItem.item && currentItem.quantity && currentItem.bahan) {
      const subTotal = calculateItemSubTotal(currentItem);

      const updatedItem: OrderItem = {
        ...currentItem,
        id: editingItemId,
        subTotal
      };

      // Update item yang ada secara langsung tanpa mengubah urutan
      setOrderList(prev =>
        prev.map(item => item.id === editingItemId ? updatedItem : item)
      );
      resetCurrentItem();
      setHasEditChanges(true);
      // Tidak menutup modal utama
    }
  };

  useEffect(() => {
    if (!open) return;

    const fetchEmployees = async () => {
      try {
        setLoadingEmployees(true);
        setLoadingAdmins(true);
        const { databaseService } = await import('@/services/databaseService');
        await databaseService.initialize();

        // Fetch all active employees
        const allEmployees = await databaseService.query<Employee>('employees', {
          where: { status: 'Aktif' },
          orderBy: { column: 'nama', direction: 'asc' }
        });

        console.log('All employees fetched:', allEmployees);

        // Filter designers and admins from all employees
        const designers = allEmployees.filter(emp =>
          emp.posisi?.toLowerCase().includes('desain') ||
          emp.posisi?.toLowerCase().includes('design')
        );
        const admins = allEmployees.filter(emp =>
          emp.posisi?.toLowerCase().includes('admin')
        );

        console.log('Designers:', designers);
        console.log('Admins:', admins);

        setEmployees(designers);
        setAdmins(admins);

        setLoadingEmployees(false);
        setLoadingAdmins(false);
      } catch (error) {
        console.error('Error fetching employees:', error);
        setLoadingEmployees(false);
        setLoadingAdmins(false);
      }
    };

    fetchEmployees();
  }, [open]);

  // Function to check if there are any unsaved changes
  const checkIfHasChanges = () => {
    // If modal is not open, there are no changes to preserve
    if (!open) return false;

    // Check if there are any changes in the item form being filled (user typed something but didn't add it)
    const hasItemFormChanges = !!(
      currentItem.item ||
      currentItem.bahan ||
      currentItem.quantity ||
      currentItem.ukuran.panjang ||
      currentItem.ukuran.lebar ||
      currentItem.finishing !== 'Lembaran'
    );
    if (hasItemFormChanges) return true;

    if (isEditMode) {
      // In Edit Mode: compare current states with initial snapshots
      if (!initialFormDataSnapshot) return false;

      const hasCustomerChanged = formData.customer !== initialFormDataSnapshot.customer;
      const hasDateChanged = formData.tanggal !== initialFormDataSnapshot.tanggal;
      const hasWaktuChanged = formData.waktu !== initialFormDataSnapshot.waktu;
      const hasAdminChanged = formData.admin !== initialFormDataSnapshot.admin;
      const hasDesainerChanged = formData.desainer !== initialFormDataSnapshot.desainer;
      const hasStatusChanged = formData.status_id !== initialFormDataSnapshot.status_id;
      const hasJasaDesainChanged = (formData.jasaDesain || '0') !== (initialFormDataSnapshot.jasaDesain || '0');
      const hasBiayaLainChanged = (formData.biayaLain || '0') !== (initialFormDataSnapshot.biayaLain || '0');
      const hasDiscountChanged = formData.discount !== initialFormDataSnapshot.discount;
      const hasPpnChanged = formData.ppn !== initialFormDataSnapshot.ppn;
      const hasPaymentTypeChanged = formData.paymentType !== initialFormDataSnapshot.paymentType;
      const hasBankChanged = formData.bank !== initialFormDataSnapshot.bank;
      const hasKomputerChanged = formData.komputer !== initialFormDataSnapshot.komputer;
      const hasNotesChanged = formData.notes !== initialFormDataSnapshot.notes;
      const hasOutdoorChanged = formData.outdoor !== initialFormDataSnapshot.outdoor;
      const hasLaserPrintingChanged = formData.laserPrinting !== initialFormDataSnapshot.laserPrinting;
      const hasMugNotaChanged = formData.mugNota !== initialFormDataSnapshot.mugNota;
      const hasEstimasiChanged = formData.estimasi !== initialFormDataSnapshot.estimasi;
      const hasEstimasiWaktuChanged = formData.estimasiWaktu !== initialFormDataSnapshot.estimasiWaktu;
      const hasDownPaymentChanged = (formData.downPayment || '0') !== (initialFormDataSnapshot.downPayment || '0');
      const hasPelunasanChanged = (formData.pelunasan || '0') !== (initialFormDataSnapshot.pelunasan || '0');
      const hasTaxCheckedChanged = formData.taxChecked !== initialFormDataSnapshot.taxChecked;

      if (
        hasCustomerChanged || hasDateChanged || hasWaktuChanged || hasAdminChanged ||
        hasDesainerChanged || hasStatusChanged || hasJasaDesainChanged || hasBiayaLainChanged ||
        hasDiscountChanged || hasPpnChanged || hasPaymentTypeChanged || hasBankChanged ||
        hasKomputerChanged || hasNotesChanged || hasOutdoorChanged || hasLaserPrintingChanged ||
        hasMugNotaChanged || hasEstimasiChanged || hasEstimasiWaktuChanged || hasDownPaymentChanged ||
        hasPelunasanChanged || hasTaxCheckedChanged
      ) {
        return true;
      }

      // Compare order lists
      if (orderList.length !== initialOrderListSnapshot.length) return true;
      for (let i = 0; i < orderList.length; i++) {
        const item = orderList[i];
        const initItem = initialOrderListSnapshot[i];
        if (!initItem) return true;
        if (
          item.bahan !== initItem.bahan ||
          item.item !== initItem.item ||
          item.ukuran.panjang !== initItem.ukuran.panjang ||
          item.ukuran.lebar !== initItem.ukuran.lebar ||
          item.quantity !== initItem.quantity ||
          item.finishing !== initItem.finishing ||
          item.notes !== initItem.notes ||
          item.subTotal !== initItem.subTotal
        ) {
          return true;
        }
      }
    } else {
      // In Create Mode (New Order): check if any customizable field is customized
      const hasCustomer = formData.customer !== '';
      const hasEstimasi = formData.estimasi !== '';
      const hasEstimasiWaktu = formData.estimasiWaktu !== '';
      const hasOutdoor = formData.outdoor !== false;
      const hasLaserPrinting = formData.laserPrinting !== false;
      const hasMugNota = formData.mugNota !== false;
      const hasJasaDesain = formData.jasaDesain !== '' && formData.jasaDesain !== '0';
      const hasBiayaLain = formData.biayaLain !== '' && formData.biayaLain !== '0';
      const hasDiscount = formData.discount !== 0;
      const hasPaymentType = formData.paymentType !== '';
      const hasBank = formData.bank !== '';
      const hasAdmin = formData.admin !== '';
      const hasDesainer = formData.desainer !== '';
      const hasKomputer = formData.komputer !== '';
      const hasNotes = formData.notes !== '';
      const hasDownPayment = formData.downPayment !== '' && formData.downPayment !== '0';
      const hasPelunasan = formData.pelunasan !== '' && formData.pelunasan !== '0';
      const hasTaxChecked = formData.taxChecked !== false;
      const hasItems = orderList.length > 0;

      if (
        hasCustomer || hasEstimasi || hasEstimasiWaktu || hasOutdoor ||
        hasLaserPrinting || hasMugNota || hasJasaDesain || hasBiayaLain ||
        hasDiscount || hasPaymentType || hasBank || hasAdmin || hasDesainer ||
        hasKomputer || hasNotes || hasDownPayment || hasPelunasan || hasTaxChecked || hasItems
      ) {
        return true;
      }
    }

    return false;
  };

  const closeAndReset = () => {
    console.log('🚪 Modal closing, resetting order number flag...');
    loadedOrderIdRef.current = null;
    setOrderNumberGenerated(false); // Reset flag so next open will generate new number
    resetForm();
    onClose();
  };

  // Function to handle modal close with unsaved changes check
  const handleModalClose = (newOpen: boolean) => {
    if (!newOpen) {
      if (!open) {
        // Modal is already closed, ignore this event to prevent resetting a newly opened modal!
        console.log('⚠️ Ignoring late close event because modal is already closed.');
        return;
      }
      // Always allow closing if not paused (user explicitly wants to close)
      if (!isModalPaused) {
        if (checkIfHasChanges()) {
          setShowConfirmClose(true);
        } else {
          closeAndReset();
        }
      }
    } else {
      // Reset modal pause state when modal is opened
      setIsModalPaused(false);
    }
  };

  // Monitor isModalPaused changes to ensure modal visibility
  useEffect(() => {
    if (!isModalPaused && open) {
      // Modal should be visible when not paused and open prop is true
      console.log('Modal should be visible - isModalPaused:', isModalPaused, 'open:', open);
    }
  }, [isModalPaused, open]);

  return (
    <>
      <Dialog open={open && !isModalPaused} onOpenChange={handleModalClose}>
        <DialogContent
          className="max-w-7xl h-[95vh] max-h-[95vh] p-0 flex flex-col animate-in fade-in-0 zoom-in-95 duration-300"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => {
            // Prevent closing when clicking outside
            e.preventDefault();
          }}
          onEscapeKeyDown={(e) => {
            // Prevent closing when pressing Escape key
            e.preventDefault();
          }}
        >
          <DialogHeader className="px-4 py-3 border-b flex-shrink-0 flex-row items-center justify-between">
            <DialogTitle className="text-lg font-bold text-left">
              {editingOrder
                ? `Edit Order${formData.orderNumber ? ` ${formData.orderNumber}` : ''}`
                : `Request Order${formData.orderNumber ? ` ${formData.orderNumber}` : ''}`}
            </DialogTitle>
            <div className="flex items-center gap-2">
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-hidden">
            <form onSubmit={handleSubmit} className="h-full flex flex-col">
              <div className="flex-1 flex overflow-hidden">
                <div className="w-1/2 border-r flex flex-col">
                  <ScrollArea className="flex-1">
                    <div className="p-4">
                      <CustomerInfoSection
                        formData={formData}
                        onFormDataChange={handleFormDataChange}
                        isEditMode={isEditMode}
                        inputRef={customerInputRef}
                        rightHeaderExtra={
                          <div className="flex items-center gap-2">
                            {templates.length > 0 && (
                              <Select onValueChange={handleLoadTemplate}>
                                <SelectTrigger className="w-[120px] h-7 text-[12px] font-semibold border-gray-300">
                                  <SelectValue placeholder="Pilih Template" />
                                </SelectTrigger>
                                <SelectContent>
                                  {templates.map((t) => (
                                    <div key={t.id} className="flex flex-row items-center justify-between group px-1">
                                      <SelectItem value={t.id} className="flex-1 text-xs">
                                        {t.name}
                                      </SelectItem>
                                      <button
                                        type="button"
                                        className="mr-1 p-1 text-red-500 opacity-0 group-hover:opacity-100 hover:bg-red-50 rounded transition-opacity cursor-pointer"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          if (window.confirm('Hapus template ini?')) {
                                            deleteTemplate(t.id);
                                          }
                                        }}
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </div>
                        }
                        rightActionExtra={
                          <div className="mb-0.5">
                            {!showSaveTemplate ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 w-8 p-0 border-[#0050C8] text-[#0050C8] hover:bg-[#0050C8] hover:text-white"
                                onClick={() => setShowSaveTemplate(true)}
                                disabled={orderList.length === 0 && !hasCurrentItemData}
                                title="Simpan sebagai template"
                              >
                                <Save className="w-8 h-4" />
                              </Button>
                            ) : (
                              <div className="flex items-center gap-1 animate-in fade-in zoom-in-95 absolute right-12 bottom-0 mb-1 z-10 bg-white p-1 border rounded shadow-sm">
                                <Input
                                  autoFocus
                                  placeholder="Nama..."
                                  className="h-7 text-[10px] w-[100px]"
                                  value={templateName}
                                  onChange={(e) => setTemplateName(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleSaveTemplate();
                                    } else if (e.key === 'Escape') {
                                      setShowSaveTemplate(false);
                                    }
                                  }}
                                />
                                <Button type="button" size="sm" className="h-7 px-2 text-[10px]" onClick={handleSaveTemplate}>
                                  OK
                                </Button>
                              </div>
                            )}
                          </div>
                        }
                      />
                      <ItemFormSection
                        currentItem={currentItem}
                        updateCurrentItem={updateCurrentItem}
                        resetCurrentItem={resetCurrentItem}
                        editingItemId={editingItemId}
                        onSave={handleSave}
                        onAddItem={addToOrderList}
                        onUpdateItem={handleUpdateItem}
                        isSaving={isCreatingOrder || isUpdatingOrder}
                        nextItemId={generateNextItemId()}
                        onOpenAddStockModal={() => setShowAddStockModal(true)}
                        onEditingStateChange={(isEditing) => {
                          // This will be handled by the existing editingItemId state
                        }}
                      />
                    </div>
                  </ScrollArea>
                </div>

                <div className="w-1/2 flex flex-col">
                  <ScrollArea className="flex-1">
                    <div className="p-4">
                      <OrderListSection
                        orderList={orderList}
                        onEditItem={editOrderItem}
                        onDeleteItem={deleteFromOrderList}
                        editingItemId={editingItemId}
                      />
                      <ServiceCostSection
                        formData={formData}
                        totalPrice={totalPrice}
                        onFormDataChange={handleFormDataChange}
                        designers={employees}
                        loadingDesigners={loadingEmployees}
                        admins={admins}
                        loadingAdmins={loadingAdmins}
                        isEditingItem={!!editingItemId}
                      />
                    </div>
                  </ScrollArea>

                  <PriceSummarySection
                    formData={{
                      ...formData,
                      payment_method: formData.paymentType,
                      downPayment: formData.downPayment,
                      pelunasan: formData.pelunasan,
                      taxChecked: formData.taxChecked,
                    }}
                    totalPrice={totalPrice}
                    subtotal={orderList.reduce((sum, item) => sum + Number(item.subTotal || 0), 0)}
                    onFormDataChange={handleFormDataChange}
                  />
                </div>
              </div>

              <OrderActionButtons
                onNew={() => {
                  resetForm();
                  focusCustomerInput();
                }}
                onSave={handleSave}
                onConfirm={handleConfirm}
                onSubmit={handlePrintReceipt}
                onPrintSPK={handlePrintSPK}
                onPrintNota={handlePrintNota}
                isSaving={isCreatingOrder || isUpdatingOrder}
                hasUnsavedChanges={hasUnsavedChanges}
                disabledPrintSPK={!formData.admin || !formData.desainer}
                disabledSaveOrder={orderList.length === 0}
                isEditingItem={!!editingItemId}
                isEditMode={isEditMode}
                hasEditChanges={hasEditChanges || hasFormDataChanges || hasItemsAdded || hasItemsDeleted}
                isConfirmed={isConfirmed}
                hasPostConfirmationChanges={hasPostConfirmationChanges}
              >
                <div className="flex items-center gap-2 mr-2">
                  {statusesLoading ? (
                    <span className="text-sm text-gray-500">Loading statuses...</span>
                  ) : (
                    <Select
                      value={formData.status_id?.toString() || ''}
                      onValueChange={(value) => handleFormDataChange('status_id', value ? Number(value) : null)}
                    >
                      <SelectTrigger className="w-[140px] font-semibold">
                        <SelectValue placeholder="Pilih Status" />
                      </SelectTrigger>
                      <SelectContent>
                        {statuses?.map(status => (
                          <SelectItem key={status.id} value={status.id.toString()}>
                            {status.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </OrderActionButtons>
            </form>
          </div>
        </DialogContent>
      </Dialog>

      {/* Print Overlay */}
      <PrintOverlay
        isOpen={isPrintOverlayOpen}
        onClose={closePrintOverlay}
        onPrint={handlePrint}
        title={`Print ${printType.toUpperCase()}`}
        orderList={printData.orderList}
        orderData={printData.orderData}
        printType={printType}
        showPayButton={false}
        preventCloseOnOutsideClick={true}
        onCloseAndReopenRequestOrder={(printType === 'spk' || printType === 'nota') ? () => {
          // Resume modal when PrintOverlay is closed
          console.log('PrintOverlay closed, resuming RequestOrderModal for type:', printType);
          console.log('Current isModalPaused state:', isModalPaused);

          // Force modal to be visible by setting isModalPaused to false
          setIsModalPaused(false);

          // Ensure modal is fully visible by forcing a re-render
          setTimeout(() => {
            console.log('Modal resume completed, isModalPaused:', isModalPaused);
            // Force another update to ensure modal is visible
            setIsModalPaused(false);
          }, 50);
        } : undefined}
      />

      {/* Add Stock Modal */}
      <AddStockModal
        isOpen={showAddStockModal}
        onClose={() => setShowAddStockModal(false)}
        onSuccess={() => {
          // Refresh materials data
          refetchMaterials();
        }}
      />

      {/* Confirm Close Alert Dialog */}
      <AlertDialog open={showConfirmClose} onOpenChange={setShowConfirmClose}>
        <AlertDialogContent className="z-[100] max-w-md bg-white border border-gray-100 rounded-2xl p-6 shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200">
          <AlertDialogHeader className="space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 p-3 text-amber-600 sm:mx-0">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-6 w-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            <AlertDialogTitle className="text-xl font-semibold text-gray-900 font-sans tracking-tight">
              Tutup Tanpa Menyimpan?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-gray-500 font-sans leading-relaxed">
              Anda memiliki perubahan yang belum disimpan di orderan ini. Jika Anda menutup orderan sekarang, semua perubahan tersebut akan hilang secara permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <AlertDialogCancel
              className="mt-0 w-full sm:w-auto px-4 py-2 border border-gray-200 text-gray-700 font-semibold text-sm rounded-xl hover:bg-gray-50 transition-colors focus:ring-0 focus:ring-offset-0"
              onClick={() => setShowConfirmClose(false)}
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              className="w-full sm:w-auto px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-xl transition-colors focus:ring-0 focus:ring-offset-0"
              onClick={() => {
                setShowConfirmClose(false);
                closeAndReset();
              }}
            >
              Yakin, Tutup
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>

  );
};

export default RequestOrderModal;