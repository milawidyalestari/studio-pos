import React, { useState, useRef } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Users,
  Package,
  Truck
} from 'lucide-react';
import { MasterDataOverlay, TableColumn, MasterDataItem } from '@/components/MasterDataOverlay';
import { useCategories, useCreateCategory, useUpdateCategory, useDeleteCategory } from '@/hooks/useCategories';
import { useGroups, useCreateGroup, useUpdateGroup, useDeleteGroup } from '@/hooks/useGroups';
import { useUnits, useCreateUnit, useUpdateUnit, useDeleteUnit } from '@/hooks/useUnits';
import { usePaymentTypes, useCreatePaymentType, useUpdatePaymentType, useDeletePaymentType } from '@/hooks/usePaymentTypes';
import { useProducts, useCreateProduct, useUpdateProduct, useDeleteProduct, Product } from '@/hooks/useProducts';
import { useCustomers } from '@/hooks/useCustomers';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useAccounting } from '@/hooks/useAccounting';
import { ProductForm } from '@/components/ProductForm';
import CustomerModal from '@/components/CustomerModal';
import { useToast } from '@/hooks/use-toast';
import { useMasterDataState } from '@/hooks/useMasterDataState';
import { databaseService } from '@/services/databaseService';
import SupplierModal from '@/components/SupplierModal';
import type { Supplier } from '@/types';
import { useHasAccess } from '@/context/RoleAccessContext';
import { supabase } from '@/integrations/supabase/client';

// Import refactored components
import { MasterDataHeader } from '@/components/master-data/MasterDataHeader';
import { ProductsTab, ProductsTabRef } from '@/components/master-data/ProductsTab';
import { SuppliersTab } from '@/components/master-data/SuppliersTab';
import { CustomersTab } from '@/components/master-data/CustomersTab';
import { EmployeesTab } from '@/components/master-data/EmployeesTab';
import { ProductOverlayCards } from '@/components/master-data/ProductOverlayCards';

const MasterData = () => {
  const hasAccess = useHasAccess();
  
  // Determine first accessible tab
  const getFirstAccessibleTab = () => {
    if (hasAccess('Master Data', 'view_products')) return 'products';
    if (hasAccess('Master Data', 'view_suppliers')) return 'suppliers';
    if (hasAccess('Master Data', 'view_customers')) return 'customers';
    if (hasAccess('Master Data', 'view_employees')) return 'employees';
    return 'products'; // fallback
  };
  
  const [activeTab, setActiveTab] = useState(getFirstAccessibleTab());
  const [searchTerm, setSearchTerm] = useState('');
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [isCustomerModalOpen, setIsCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<any>(null);
  const [deleteCustomerId, setDeleteCustomerId] = useState<string | null>(null);
  const [deleteSupplierId, setDeleteSupplierId] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingProductMaterials, setEditingProductMaterials] = useState<string[]>([]);
  const [editingProductMaterialData, setEditingProductMaterialData] = useState<Array<{material_id: string, quantity_per_unit: number}>>([]);
  const [deleteProductId, setDeleteProductId] = useState<string | null>(null);
  const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const { toast } = useToast();
  
  // Product hooks
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const createProductMutation = useCreateProduct();
  const updateProductMutation = useUpdateProduct();
  const deleteProductMutation = useDeleteProduct();
  
  // Database Categories hooks
  const { data: dbCategories = [], isLoading: dbCategoriesLoading, refetch: refetchCategories } = useCategories();
  const createDbCategoryMutation = useCreateCategory();
  const updateDbCategoryMutation = useUpdateCategory();
  const deleteDbCategoryMutation = useDeleteCategory();
  
  // Groups hooks
  const { data: groups = [], isLoading: groupsLoading, refetch: refetchGroups } = useGroups();
  const createGroupMutation = useCreateGroup();
  const updateGroupMutation = useUpdateGroup();
  const deleteGroupMutation = useDeleteGroup();
  
  // Units hooks
  const { data: units = [], isLoading: unitsLoading, refetch: refetchUnits } = useUnits();
  const createUnitMutation = useCreateUnit();
  const updateUnitMutation = useUpdateUnit();
  const deleteUnitMutation = useDeleteUnit();
  
  // Payment Types hooks
  const { data: paymentTypes = [], isLoading: paymentTypesLoading, refetch: refetchPaymentTypes } = usePaymentTypes();
  const createPaymentTypeMutation = useCreatePaymentType();
  const updatePaymentTypeMutation = useUpdatePaymentType();
  const deletePaymentTypeMutation = useDeletePaymentType();
  
  // Accounting hooks
  const { chartOfAccounts } = useAccounting();
  
  // Customers hooks
  const { customers = [], isLoading: customersLoading, createCustomer, updateCustomer, deleteCustomer } = useCustomers();
  
  // Suppliers hooks
  const { suppliers = [], isLoading: suppliersLoading, createSupplier, updateSupplier, deleteSupplier } = useSuppliers();
  
  // Master data state
  const {
    sampleGroups,
    setSampleGroups,
    sampleUnits,
    setSampleUnits,
    samplePaymentTypes,
    setSamplePaymentTypes,
  } = useMasterDataState();
  
  const [overlayConfig, setOverlayConfig] = useState<{
    isOpen: boolean;
    type: string;
    title: string;
    columns: TableColumn[];
    data: MasterDataItem[];
    formFields: Array<{
      key: string;
      label: string;
      type: 'text' | 'select';
      options?: Array<{ value: string; label: string }>;
      required?: boolean;
    }>;
  }>({
    isOpen: false,
    type: '',
    title: '',
    columns: [],
    data: [],
    formFields: []
  });

  const [positions, setPositions] = useState<{ id: number, name: string }[]>([]);
  // Fetch positions
  const fetchPositions = async () => {
    try {
      const data = await databaseService.query<{ id: number, name: string }>('positions', {
        orderBy: { column: 'name', direction: 'asc' }
      });
      setPositions(data || []);
    } catch (error) {
      console.error('Error fetching positions:', error);
    }
  };
  React.useEffect(() => { fetchPositions(); }, []);

  const productsTabRef = useRef<ProductsTabRef>(null);

  // Function to get tab grid columns based on available tabs
  const getTabGridCols = () => {
    let count = 0;
    if (hasAccess('Master Data', 'view_products')) count++;
    if (hasAccess('Master Data', 'view_suppliers')) count++;
    if (hasAccess('Master Data', 'view_customers')) count++;
    if (hasAccess('Master Data', 'view_employees')) count++;
    
    switch (count) {
      case 1: return 'grid-cols-1';
      case 2: return 'grid-cols-2';
      case 3: return 'grid-cols-3';
      case 4: return 'grid-cols-4';
      default: return 'grid-cols-1';
    }
  };

  const handleAddProduct = () => {
    if (!hasAccess('Master Data', 'create')) return;
    console.log('Opening product form for new product');
    setEditingProduct(null);
    setEditingProductMaterials([]); // Clear materials when adding new product
    setEditingProductMaterialData([]); // Clear material data when adding new product
    setIsProductFormOpen(true);
  };

  const handleEditProduct = async (product: Product) => {
    // Fetch bahan terkait produk dari tabel relasi beserta quantity_per_unit
    const { data: relMaterials } = await supabase
      .from('product_materials')
      .select('material_id, quantity_per_unit')
      .eq('product_id', product.id);
    
    const materialIds = relMaterials?.map(r => r.material_id) || [];
    const materialData = relMaterials?.map(r => ({
      material_id: r.material_id,
      quantity_per_unit: r.quantity_per_unit || 1
    })) || [];
    
    setEditingProduct(product);
    setEditingProductMaterials(materialIds);
    setEditingProductMaterialData(materialData);
    setIsProductFormOpen(true);
  };

  const handleDeleteProduct = (id: string) => {
    console.log('Requesting product deletion:', id);
    setDeleteProductId(id);
  };

  const handleProductFormSubmit = async (data: any) => {
    console.log('Received data from ProductForm:', data);
    const { materialData, ...productData } = data;
    console.log('Extracted materialData:', materialData);
    console.log('Product data:', productData);
    try {
      let productId = editingProduct?.id;
      if (editingProduct) {
        await updateProductMutation.mutateAsync({
          id: editingProduct.id,
          ...productData
        });
      } else {
        const created = await createProductMutation.mutateAsync(productData);
        productId = created.id;
      }
      console.log('Product saved with ID:', productId);
      // Update relasi product_materials dengan quantity_per_unit
      if (productId && Array.isArray(materialData)) {
        console.log('Processing materialData:', materialData);
        // Delete old relations using native PostgreSQL through Electron IPC
        try {
          if (window.electronAPI?.database?.deleteWhere) {
            const result = await window.electronAPI.database.deleteWhere(
              'product_materials',
              { product_id: productId }
            );
            console.log('Deleted old product_materials relations:', result);
          }
        } catch (err) {
          console.error('Error in delete operation:', err);
          throw err; // Stop if delete fails
        }
        
        // Insert new relations only if there's material data
        if (materialData.length > 0) {
          const inserts = materialData.map((item: any) => ({
            product_id: productId,
            material_id: item.material_id,
            quantity_per_unit: item.quantity_per_unit > 0 ? item.quantity_per_unit : 1
          }));
          console.log('Inserting new product_materials relations:', inserts);
          
          // Insert one by one with error handling
          for (const insert of inserts) {
            try {
              await databaseService.create('product_materials', insert as any);
            } catch (insertErr: any) {
              // If duplicate key error, try to update instead
              if (insertErr.message?.includes('duplicate key')) {
                console.log('Duplicate found, attempting upsert for:', insert);
                // Delete specific relation and retry
                if (window.electronAPI?.database?.deleteWhere) {
                  await window.electronAPI.database.deleteWhere(
                    'product_materials',
                    { 
                      product_id: insert.product_id,
                      material_id: insert.material_id
                    }
                  );
                  // Retry insert
                  await databaseService.create('product_materials', insert as any);
                } else {
                  // Fallback: Find and delete the duplicate
                  const duplicates = await databaseService.query('product_materials', {
                    where: { 
                      product_id: insert.product_id,
                      material_id: insert.material_id
                    }
                  });
                  if (duplicates.length > 0) {
                    await databaseService.delete('product_materials', (duplicates[0] as any).id);
                    // Retry insert
                    await databaseService.create('product_materials', insert as any);
                  }
                }
              } else {
                throw insertErr;
              }
            }
          }
          console.log('Successfully inserted product_materials relations');
        }
      } else {
        console.log('No materialData to process or productId not found');
      }
      toast({
        title: 'Berhasil',
        description: editingProduct ? 'Produk berhasil diperbarui' : 'Produk berhasil dibuat',
      });
      setIsProductFormOpen(false);
      setEditingProduct(null);
    } catch (error) {
      console.error('Error saving product:', error);
      toast({
        title: 'Gagal',
        description: 'Failed to save product',
        variant: 'destructive',
      });
    }
  };

  const confirmDeleteProduct = async () => {
    if (deleteProductId) {
      try {
        console.log('Confirming product deletion:', deleteProductId);
        await deleteProductMutation.mutateAsync(deleteProductId);
        toast({
          title: "Berhasil",
          description: "Produk berhasil dihapus",
        });
        setDeleteProductId(null);
      } catch (error) {
        console.error('Error deleting product:', error);
        toast({
          title: "Gagal",
          description: "Gagal menghapus produk",
          variant: "destructive",
        });
      }
    }
  };

  const handleOverlayOpen = (type: string) => {
    let config;
    
    switch (type) {
      case 'categories':
        console.log('Opening Database Categories with data:', dbCategories);
        config = {
          isOpen: true,
          type: 'categories',
          title: 'Manajemen Data Kategori',
          columns: [
            { key: 'code', label: 'Code' },
            { key: 'group_name', label: 'Group' },
            { key: 'category_name', label: 'Category' }
          ],
          data: dbCategories.map(cat => ({
            id: cat.id,
            kode: cat.code,
            code: cat.code,
            group_name: cat.group_name,
            category_name: cat.category_name
          })),
          formFields: [
            { key: 'code', label: 'Code', type: 'text' as const, required: true },
            { key: 'group_name', label: 'Group', type: 'select' as const, required: true, options: groups.map(g => ({ value: g.name, label: g.name })) },
            { key: 'category_name', label: 'Category', type: 'text' as const, required: true }
          ]
        };
        break;
      case 'groups':
        config = {
          isOpen: true,
          type: 'groups',
          title: 'Manajemen Data Kelompok',
          columns: [
            { key: 'code', label: 'Code' },
            { key: 'name', label: 'Name' }
          ],
          data: groups.map(group => ({
            id: group.id,
            kode: group.code,
            code: group.code,
            name: group.name
          })),
          formFields: [
            { key: 'code', label: 'Code', type: 'text' as const, required: true },
            { key: 'name', label: 'Name', type: 'text' as const, required: true }
          ]
        };
        break;
      case 'units':
        config = {
          isOpen: true,
          type: 'units',
          title: 'Manajemen Data Unit',
          columns: [
            { key: 'code', label: 'Code' },
            { key: 'name', label: 'Unit' }
          ],
          data: units.map(unit => ({
            id: unit.id,
            kode: unit.code,
            code: unit.code,
            name: unit.name
          })),
          formFields: [
            { key: 'code', label: 'Code', type: 'text' as const, required: true },
            { key: 'name', label: 'Unit', type: 'text' as const, required: true }
          ]
        };
        break;
      case 'payments':
        config = {
          isOpen: true,
          type: 'payments',
          title: 'Manajemen Tipe Pembayaran',
          columns: [
            { key: 'code', label: 'Kode' },
            { key: 'type', label: 'Tipe' },
            { key: 'payment_method', label: 'Tipe Pembayaran' },
            { key: 'account_name', label: 'Akun Pendapatan' }
          ],
          data: paymentTypes.map(payment => ({
            id: payment.id,
            kode: payment.code,
            code: payment.code,
            type: payment.type,
            payment_method: payment.payment_method,
            account_id: payment.account_id,
            account_name: payment.account_id ? 
              chartOfAccounts.chartOfAccounts.find(acc => acc.id === payment.account_id)?.account_name || 'Tidak dipilih' : 
              'Tidak dipilih'
          })),
          formFields: [
            { key: 'code', label: 'Kode', type: 'text' as const, required: true },
            { key: 'type', label: 'Tipe', type: 'select' as const, required: true, options: [
              { value: 'Digital', label: 'Digital' },
              { value: 'Card', label: 'Card' },
              { value: 'Tunai', label: 'Tunai' }
            ]},
            { key: 'payment_method', label: 'Tipe Pembayaran', type: 'text' as const, required: true },
            { 
              key: 'account_id', 
              label: 'Akun Pendapatan', 
              type: 'select' as const, 
              required: false, 
              options: chartOfAccounts.chartOfAccounts
                .filter(acc => acc.account_type === 'income' && acc.is_active)
                .map(acc => ({ value: acc.id, label: `${acc.account_code} - ${acc.account_name}` }))
            }
          ]
        };
        break;
      case 'positions':
        config = {
          isOpen: true,
          type: 'positions',
          title: 'Manajemen Data Posisi',
          columns: [
            { key: 'name', label: 'Nama Posisi' }
          ],
          data: positions.map(pos => ({ id: pos.id, name: pos.name })),
          formFields: [
            { key: 'name', label: 'Nama Posisi', type: 'text' as const, required: true }
          ]
        };
        break;
      case 'customers':
        config = {
          isOpen: true,
          type: 'customers',
          title: 'Manajemen Data Customer',
          columns: [
            { key: 'kode', label: 'Kode' },
            { key: 'nama', label: 'Nama' },
            { key: 'email', label: 'Email' },
            { key: 'whatsapp', label: 'WhatsApp' },
            { key: 'level', label: 'Level' }
          ],
          data: customers.map(customer => ({
            id: customer.id,
            kode: customer.kode,
            nama: customer.nama,
            email: customer.email || '',
            whatsapp: customer.whatsapp || '',
            level: customer.level || 'Regular',
            address: customer.address || ''
          })),
          formFields: [
            { key: 'nama', label: 'Nama', type: 'text' as const, required: true },
            { key: 'email', label: 'Email', type: 'text' as const },
            { key: 'whatsapp', label: 'WhatsApp', type: 'text' as const },
            { key: 'address', label: 'Alamat', type: 'text' as const },
            { key: 'level', label: 'Level', type: 'select' as const, options: [
              { value: 'Regular', label: 'Regular' },
              { value: 'Premium', label: 'Premium' },
              { value: 'VIP', label: 'VIP' }
            ]}
          ]
        };
        break;
      case 'suppliers':
        config = {
          isOpen: true,
          type: 'suppliers',
          title: 'Manajemen Data Supplier',
          columns: [
            { key: 'name', label: 'Nama' },
            { key: 'contact_person', label: 'Kontak' },
            { key: 'phone', label: 'Telepon' },
            { key: 'email', label: 'Email' },
            { key: 'address', label: 'Alamat' }
          ],
          data: suppliers.map(supplier => ({
            id: supplier.id,
            kode: supplier.id, // Use id as kode since suppliers don't have kode
            name: supplier.name,
            contact_person: supplier.contact_person || '',
            phone: supplier.phone || '',
            email: supplier.email || '',
            address: supplier.address || '',
            payment_terms: supplier.payment_terms || ''
          })),
          formFields: [
            { key: 'name', label: 'Nama', type: 'text' as const, required: true },
            { key: 'contact_person', label: 'Kotnak', type: 'text' as const },
            { key: 'phone', label: 'Telepon', type: 'text' as const },
            { key: 'email', label: 'Email', type: 'text' as const },
            { key: 'address', label: 'Alamat', type: 'text' as const },
            { key: 'payment_terms', label: 'Pembayaran', type: 'text' as const }
          ]
        };
        break;
      default:
        return;
    }
    
    setOverlayConfig(config);
  };

  const handleOverlayClose = () => {
    setOverlayConfig(prev => ({ ...prev, isOpen: false }));
  };

  // Function to refresh overlay data based on type
  const refreshOverlayData = async () => {
    if (overlayConfig.type === 'categories') {
      await refetchCategories();
    } else if (overlayConfig.type === 'groups') {
      await refetchGroups();
    } else if (overlayConfig.type === 'units') {
      await refetchUnits();
    } else if (overlayConfig.type === 'payments') {
      await refetchPaymentTypes();
    } else if (overlayConfig.type === 'positions') {
      await fetchPositions();
    }
  };

  const handleAdd = async (item: MasterDataItem) => {
    try {
      console.log('handleAdd called with type:', overlayConfig.type, 'item:', item);
      
      if (overlayConfig.type === 'categories') {
        console.log('Creating database category:', item);
        
        // Check if code already exists
        const existingCategory = dbCategories?.find(cat => cat.code === item.code);
        if (existingCategory) {
          toast({
            title: "Gagal",
            description: `Kode "${item.code}" sudah digunakan. Gunakan kode yang berbeda.`,
            variant: "destructive",
          });
          return;
        }
        
        await createDbCategoryMutation.mutateAsync({
          code: item.code as string,
          group_name: item.group_name as string,
          category_name: item.category_name as string
        });
        toast({
          title: "Berhasil",
          description: "Kategori berhasil dibuat",
        });
      } else if (overlayConfig.type === 'groups') {
        console.log('Creating group:', item);
        
        // Check if code already exists
        const existingGroup = groups?.find(grp => grp.code === item.code);
        if (existingGroup) {
          toast({
            title: "Gagal",
            description: `Kode "${item.code}" sudah digunakan. Gunakan kode yang berbeda.`,
            variant: "destructive",
          });
          return;
        }
        
        await createGroupMutation.mutateAsync({
          code: item.code as string,
          name: item.name as string
        });
        toast({
          title: "Berhasil",
          description: "Kelompok berhasil dibuat",
        });
      } else if (overlayConfig.type === 'units') {
        console.log('Creating unit:', item);
        
        // Check if code already exists
        const existingUnit = units?.find(unit => unit.code === item.code);
        if (existingUnit) {
          toast({
            title: "Gagal",
            description: `Kode "${item.code}" sudah digunakan. Gunakan kode yang berbeda.`,
            variant: "destructive",
          });
          return;
        }
        
        await createUnitMutation.mutateAsync({
          code: item.code as string,
          name: item.name as string
        });
        toast({
          title: "Berhasil",
          description: "Unit berhasil dibuat",
        });
      } else if (overlayConfig.type === 'payments') {
        console.log('Creating payment type:', item);
        
        // Check if code already exists
        const existingPayment = paymentTypes?.find(pt => pt.code === item.code);
        if (existingPayment) {
          toast({
            title: "Gagal",
            description: `Kode "${item.code}" sudah digunakan. Gunakan kode yang berbeda.`,
            variant: "destructive",
          });
          return;
        }
        
        await createPaymentTypeMutation.mutateAsync({
          code: item.code as string,
          type: item.type as string,
          payment_method: item.payment_method as string,
          account_id: item.account_id as string | undefined
        });
        toast({
          title: "Berhasil",
          description: "Tipe pembayaran berhasil dibuat",
        });
      } else if (overlayConfig.type === 'positions') {
        await databaseService.create('positions', { name: item.name } as any);
        toast({ title: 'Success', description: 'Posisi berhasil ditambahkan' });
      } else if (overlayConfig.type === 'customers') {
        // Generate customer code automatically
        const customers = await databaseService.query('customers', {
          orderBy: { column: 'kode', direction: 'desc' },
          limit: 1
        });
        let nextNumber = 1;
        if (customers.length > 0) {
          const lastCode = (customers[0] as any).kode;
          if (lastCode && lastCode.startsWith('CUST')) {
            const numberPart = lastCode.replace('CUST', '');
            const lastNumber = parseInt(numberPart, 10);
            if (!isNaN(lastNumber)) {
              nextNumber = lastNumber + 1;
            }
          }
        }
        const customerCode = `CUST${nextNumber.toString().padStart(4, '0')}`;
        await createCustomer({
          kode: customerCode,
          nama: item.nama as string,
          email: item.email as string || null,
          whatsapp: item.whatsapp as string || null,
          address: item.address as string || null,
          level: item.level as 'Reguler' | 'VIP' | 'Vendor' | 'Organisasi' || 'Reguler'
        });
        return;
      } else if (overlayConfig.type === 'suppliers') {
        await createSupplier({
          name: item.name as string,
          contact_person: item.contact_person as string || null,
          phone: item.phone as string || null,
          email: item.email as string || null,
          address: item.address as string || null,
          payment_terms: item.payment_terms as string || null
        });
        return;
      }
      
      // Refresh overlay data after successful operation (only for master data types)
      if (['categories', 'groups', 'units', 'payments', 'positions'].includes(overlayConfig.type)) {
        await refreshOverlayData();
        // Update overlay data with fresh data
        if (overlayConfig.type === 'categories') {
          const { data: freshCategories } = await supabase.from('categories').select('*').order('code');
          if (freshCategories) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshCategories.map(cat => ({
                id: cat.id,
                kode: cat.code,
                code: cat.code,
                group_name: cat.group_name,
                category_name: cat.category_name
              }))
            }));
          }
        } else if (overlayConfig.type === 'groups') {
          const { data: freshGroups } = await supabase.from('groups').select('*').order('code');
          if (freshGroups) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshGroups.map(group => ({
                id: group.id,
                kode: group.code,
                code: group.code,
                name: group.name
              }))
            }));
          }
        } else if (overlayConfig.type === 'units') {
          const { data: freshUnits } = await supabase.from('units').select('*').order('code');
          if (freshUnits) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshUnits.map(unit => ({
                id: unit.id,
                kode: unit.code,
                code: unit.code,
                name: unit.name
              }))
            }));
          }
        } else if (overlayConfig.type === 'payments') {
          const freshPayments = await databaseService.query<{ id: string, code: string, type: string, payment_method: string, account_id?: string }>('payment_types', {
            orderBy: { column: 'code', direction: 'asc' }
          });
          if (freshPayments) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshPayments.map(payment => ({
                id: payment.id,
                kode: payment.code,
                code: payment.code,
                type: payment.type,
                payment_method: payment.payment_method,
                account_id: payment.account_id,
                account_name: payment.account_id ? 
                  chartOfAccounts.chartOfAccounts.find(acc => acc.id === payment.account_id)?.account_name || 'Tidak dipilih' : 
                  'Tidak dipilih'
              }))
            }));
          }
        } else if (overlayConfig.type === 'positions') {
          const freshPositions = await databaseService.query<{ id: number, name: string }>('positions', {
            orderBy: { column: 'name', direction: 'asc' }
          });
          if (freshPositions) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshPositions.map(pos => ({ 
                id: pos.id.toString(), // Convert to string to match MasterDataItem
                kode: pos.id.toString(), // Use id as kode for positions
                name: pos.name 
              }))
            }));
          }
        }
      }
    } catch (error) {
      console.error('Error in handleAdd:', error);
      toast({
        title: "Gagal",
        description: "Gagal membuat item",
        variant: "destructive",
      });
    }
  };

  const handleEdit = async (item: MasterDataItem) => {
    try {
      console.log('handleEdit called with type:', overlayConfig.type, 'item:', item);
      
      if (overlayConfig.type === 'categories') {
        console.log('Updating database category:', item);
        await updateDbCategoryMutation.mutateAsync({
          id: item.id!,
          code: item.code as string,
          group_name: item.group_name as string,
          category_name: item.category_name as string
        });
        toast({
          title: "Berhasil",
          description: "Kategori berhasil diperbarui",
        });
      } else if (overlayConfig.type === 'groups') {
        console.log('Updating group:', item);
        await updateGroupMutation.mutateAsync({
          id: item.id!,
          code: item.code as string,
          name: item.name as string
        });
        toast({
          title: "Berhasil",
          description: "Kelompok berhasil diperbarui",
        });
      } else if (overlayConfig.type === 'units') {
        console.log('Updating unit:', item);
        await updateUnitMutation.mutateAsync({
          id: item.id!,
          code: item.code as string,
          name: item.name as string
        });
        toast({
          title: "Berhasil",
          description: "Unit berhasil diperbarui",
        });
      } else if (overlayConfig.type === 'payments') {
        console.log('Updating payment type:', item);
        await updatePaymentTypeMutation.mutateAsync({
          id: item.id!,
          code: item.code as string,
          type: item.type as string,
          payment_method: item.payment_method as string,
          account_id: item.account_id as string | undefined
        });
        toast({
          title: "Berhasil",
          description: "Tipe pembayaran berhasil diperbarui",
        });
      } else if (overlayConfig.type === 'positions') {
        await databaseService.update('positions', item.id, { name: item.name });
        toast({ title: 'Success', description: 'Posisi berhasil diupdate' });
      }
      
      // Refresh overlay data after successful operation (only for master data types)
      if (['categories', 'groups', 'units', 'payments', 'positions'].includes(overlayConfig.type)) {
        await refreshOverlayData();
        // Update overlay data with fresh data
        if (overlayConfig.type === 'categories') {
          const { data: freshCategories } = await supabase.from('categories').select('*').order('code');
          if (freshCategories) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshCategories.map(cat => ({
                id: cat.id,
                kode: cat.code,
                code: cat.code,
                group_name: cat.group_name,
                category_name: cat.category_name
              }))
            }));
          }
        } else if (overlayConfig.type === 'groups') {
          const { data: freshGroups } = await supabase.from('groups').select('*').order('code');
          if (freshGroups) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshGroups.map(group => ({
                id: group.id,
                kode: group.code,
                code: group.code,
                name: group.name
              }))
            }));
          }
        } else if (overlayConfig.type === 'units') {
          const { data: freshUnits } = await supabase.from('units').select('*').order('code');
          if (freshUnits) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshUnits.map(unit => ({
                id: unit.id,
                kode: unit.code,
                code: unit.code,
                name: unit.name
              }))
            }));
          }
        } else if (overlayConfig.type === 'payments') {
          const freshPayments = await databaseService.query<{ id: string, code: string, type: string, payment_method: string, account_id?: string }>('payment_types', {
            orderBy: { column: 'code', direction: 'asc' }
          });
          if (freshPayments) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshPayments.map(payment => ({
                id: payment.id,
                kode: payment.code,
                code: payment.code,
                type: payment.type,
                payment_method: payment.payment_method,
                account_id: payment.account_id,
                account_name: payment.account_id ? 
                  chartOfAccounts.chartOfAccounts.find(acc => acc.id === payment.account_id)?.account_name || 'Tidak dipilih' : 
                  'Tidak dipilih'
              }))
            }));
          }
        } else if (overlayConfig.type === 'positions') {
          const freshPositions = await databaseService.query<{ id: number, name: string }>('positions', {
            orderBy: { column: 'name', direction: 'asc' }
          });
          if (freshPositions) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshPositions.map(pos => ({ 
                id: pos.id.toString(), // Convert to string to match MasterDataItem
                kode: pos.id.toString(), // Use id as kode for positions
                name: pos.name 
              }))
            }));
          }
        }
      } else if (overlayConfig.type === 'customers') {
        await updateCustomer({
          id: item.id!,
          nama: item.nama as string,
          email: item.email as string || null,
          whatsapp: item.whatsapp as string || null,
          address: item.address as string || null,
          level: item.level as 'Regular' | 'Premium' | 'VIP' || 'Regular'
        });
        return;
      } else if (overlayConfig.type === 'suppliers') {
        await updateSupplier({
          id: item.id!,
          name: item.name as string,
          contact_person: item.contact_person as string || null,
          phone: item.phone as string || null,
          email: item.email as string || null,
          address: item.address as string || null,
          payment_terms: item.payment_terms as string || null
        });
        return;
      }
    } catch (error) {
      console.error('Error in handleEdit:', error);
      toast({
        title: "Gagal",
        description: "Gagal memperbarui item",
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      console.log('handleDelete called with type:', overlayConfig.type, 'id:', id);
      
      if (overlayConfig.type === 'categories') {
        console.log('Deleting database category:', id);
        await deleteDbCategoryMutation.mutateAsync(id);
        toast({
          title: "Berhasil",
          description: "Kategori berhasil dihapus",
        });
      } else if (overlayConfig.type === 'groups') {
        console.log('Deleting group:', id);
        await deleteGroupMutation.mutateAsync(id);
        toast({
          title: "Berhasil",
          description: "Kelompok berhasil dihapus",
        });
      } else if (overlayConfig.type === 'units') {
        console.log('Deleting unit:', id);
        await deleteUnitMutation.mutateAsync(id);
        toast({
          title: "Berhasil",
          description: "Unit berhasil dihapus",
        });
      } else if (overlayConfig.type === 'payments') {
        console.log('Deleting payment type:', id);
        await deletePaymentTypeMutation.mutateAsync(id);
        toast({
          title: "Berhasil",
          description: "Tipe pembayaran berhasil dihapus",
        });
      } else if (overlayConfig.type === 'positions') {
        await databaseService.delete('positions', id);
        toast({ title: 'Success', description: 'Posisi berhasil dihapus' });
      }
      
      // Refresh overlay data after successful operation (only for master data types)
      if (['categories', 'groups', 'units', 'payments', 'positions'].includes(overlayConfig.type)) {
        await refreshOverlayData();
        // Update overlay data with fresh data
        if (overlayConfig.type === 'categories') {
          const { data: freshCategories } = await supabase.from('categories').select('*').order('code');
          if (freshCategories) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshCategories.map(cat => ({
                id: cat.id,
                kode: cat.code,
                code: cat.code,
                group_name: cat.group_name,
                category_name: cat.category_name
              }))
            }));
          }
        } else if (overlayConfig.type === 'groups') {
          const { data: freshGroups } = await supabase.from('groups').select('*').order('code');
          if (freshGroups) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshGroups.map(group => ({
                id: group.id,
                kode: group.code,
                code: group.code,
                name: group.name
              }))
            }));
          }
        } else if (overlayConfig.type === 'units') {
          const { data: freshUnits } = await supabase.from('units').select('*').order('code');
          if (freshUnits) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshUnits.map(unit => ({
                id: unit.id,
                kode: unit.code,
                code: unit.code,
                name: unit.name
              }))
            }));
          }
        } else if (overlayConfig.type === 'payments') {
          const freshPayments = await databaseService.query<{ id: string, code: string, type: string, payment_method: string, account_id?: string }>('payment_types', {
            orderBy: { column: 'code', direction: 'asc' }
          });
          if (freshPayments) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshPayments.map(payment => ({
                id: payment.id,
                kode: payment.code,
                code: payment.code,
                type: payment.type,
                payment_method: payment.payment_method,
                account_id: payment.account_id,
                account_name: payment.account_id ? 
                  chartOfAccounts.chartOfAccounts.find(acc => acc.id === payment.account_id)?.account_name || 'Tidak dipilih' : 
                  'Tidak dipilih'
              }))
            }));
          }
        } else if (overlayConfig.type === 'positions') {
          const freshPositions = await databaseService.query<{ id: number, name: string }>('positions', {
            orderBy: { column: 'name', direction: 'asc' }
          });
          if (freshPositions) {
            setOverlayConfig(prev => ({
              ...prev,
              data: freshPositions.map(pos => ({ 
                id: pos.id.toString(), // Convert to string to match MasterDataItem
                kode: pos.id.toString(), // Use id as kode for positions
                name: pos.name 
              }))
            }));
          }
        }
      } else if (overlayConfig.type === 'customers') {
        await deleteCustomer(id);
        return;
      } else if (overlayConfig.type === 'suppliers') {
        await deleteSupplier(id);
        return;
      }
    } catch (error) {
      console.error('Error in handleDelete:', error);
      toast({
        title: "Gagal",
        description: "Gagal menghapus item",
        variant: "destructive",
      });
    }
  };

  const handleAction = (action: string, item?: any) => {
    // Handle other actions like view, edit, delete for main tables
    console.log('Action:', action, 'Item:', item);
    
    if (action === 'add') {
      // Determine which type of data to add based on current tab
      if (activeTab === 'customers') {
        setEditingCustomer(null);
        setIsCustomerModalOpen(true);
      } else if (activeTab === 'suppliers') {
        setEditingSupplier(null);
        setIsSupplierModalOpen(true);
      }
    } else if (action === 'edit') {
      if (activeTab === 'customers' && item) {
        setEditingCustomer(item);
        setIsCustomerModalOpen(true);
      } else if (activeTab === 'suppliers' && item) {
        setEditingSupplier(item);
        setIsSupplierModalOpen(true);
      }
    } else if (action === 'delete') {
      if (activeTab === 'customers' && item) {
        setDeleteCustomerId(item.id);
      } else if (activeTab === 'suppliers' && item) {
        setDeleteSupplierId(item.id);
      }
    }
  };

  const handleCustomerCreated = (customer: any) => {
    console.log('Customer created:', customer);
    toast({
      title: "Berhasil",
      description: "Customer berhasil dibuat",
    });
    setIsCustomerModalOpen(false);
    setEditingCustomer(null);
  };

  const handleCustomerUpdated = (customer: any) => {
    console.log('Customer updated:', customer);
    toast({
      title: "Berhasil",
      description: "Customer berhasil diperbarui",
    });
    setIsCustomerModalOpen(false);
    setEditingCustomer(null);
  };

  const handleDeleteCustomer = async () => {
    if (deleteCustomerId) {
      try {
        await deleteCustomer(deleteCustomerId);
        toast({
          title: "Berhasil",
          description: "Customer berhasil dihapus",
        });
      } catch (error) {
        console.error('Error deleting customer:', error);
        toast({
          title: "Error",
          description: "Gagal menghapus customer",
          variant: "destructive",
        });
      }
      setDeleteCustomerId(null);
    }
  };

  const handleSupplierCreated = () => {
    setIsSupplierModalOpen(false);
    // Refresh supplier list if needed (handled by react-query or hook)
  };

  // Fungsi untuk menambah atau mengupdate supplier
  const handleSaveSupplier = async (supplierData: any) => {
    try {
      // mapping ke snake_case sesuai definisi tabel
      const dbSupplier = {
        name: supplierData.name,
        contact_person: supplierData.contact_person || null,
        email: supplierData.email || null,
        phone: supplierData.phone || null,
        address: supplierData.address || null,
        payment_terms: supplierData.payment_terms || null,
        outstanding_balance: supplierData.outstanding_balance || 0,
      };

      if (editingSupplier && editingSupplier.id) {
        // Update existing supplier
        await updateSupplier({ id: editingSupplier.id, ...dbSupplier });
        toast({ 
          title: 'Berhasil', 
          description: 'Supplier berhasil diperbarui',
          variant: 'default'
        });
      } else {
        // Create new supplier
        await createSupplier(dbSupplier);
        toast({ 
          title: 'Berhasil', 
          description: 'Supplier berhasil ditambahkan',
          variant: 'default'
        });
      }
      
      setIsSupplierModalOpen(false);
      setEditingSupplier(null);
    } catch (error) {
      console.error('Error saving supplier:', error);
      const isUpdate = !!editingSupplier?.id;
      toast({ 
        title: 'Error', 
        description: isUpdate ? 'Gagal memperbarui supplier' : 'Gagal menambah supplier', 
        variant: 'destructive' 
      });
    }
  };

  // Handler untuk reset search/filter saat tab berubah
  const handleTabChange = (tab: string) => {
    if (activeTab === 'products' && productsTabRef.current) {
      productsTabRef.current.resetSearchAndFilters();
    }
    setSearchTerm('');
    setActiveTab(tab as string); // pastikan string
  };

  return (
    <div className="p-6 space-y-6">
      <MasterDataHeader />

      {/* Product Overlay Cards dipindah ke atas Tabs */}
      <ProductOverlayCards
        sampleGroups={groups}
        sampleCategories={dbCategories}
        sampleUnits={units}
        samplePaymentTypes={paymentTypes}
        samplePositions={positions}
        categoriesLoading={dbCategoriesLoading || groupsLoading || unitsLoading || paymentTypesLoading}
        onOverlayOpen={handleOverlayOpen}
      />

      {/* Main Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <TabsList className={`grid w-full ${getTabGridCols()}`}>
          {hasAccess('Master Data', 'view_products') && (
            <TabsTrigger value="products" className="gap-2">
              <Package className="h-4 w-4" />
              Produk & Jasa
            </TabsTrigger>
          )}
          {hasAccess('Master Data', 'view_suppliers') && (
            <TabsTrigger value="suppliers" className="gap-2">
              <Truck className="h-4 w-4" />
              Supplier
            </TabsTrigger>
          )}
          {hasAccess('Master Data', 'view_customers') && (
            <TabsTrigger value="customers" className="gap-2">
              <Users className="h-4 w-4" />
              Customer
            </TabsTrigger>
          )}
          {hasAccess('Master Data', 'view_employees') && (
            <TabsTrigger value="employees" className="gap-2">
              <Users className="h-4 w-4" />
              Karyawan
            </TabsTrigger>
          )}
        </TabsList>

        {hasAccess('Master Data', 'view_products') && (
          <TabsContent value="products">
            <ProductsTab
              ref={productsTabRef}
              products={products}
              productsLoading={productsLoading}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onAddProduct={handleAddProduct}
              onEditProduct={handleEditProduct}
              onDeleteProduct={handleDeleteProduct}
              sampleGroups={groups}
              sampleCategories={dbCategories}
              sampleUnits={units}
              samplePaymentTypes={paymentTypes}
              categoriesLoading={dbCategoriesLoading || groupsLoading || unitsLoading || paymentTypesLoading}
              onOverlayOpen={handleOverlayOpen}
              canAdd={hasAccess('Master Data', 'manage_products')}
            />
          </TabsContent>
        )}

        {hasAccess('Master Data', 'view_suppliers') && (
          <TabsContent value="suppliers">
            <SuppliersTab
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onAction={handleAction}
            />
          </TabsContent>
        )}

        {hasAccess('Master Data', 'view_customers') && (
          <TabsContent value="customers">
            <CustomersTab
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onAction={handleAction}
            />
          </TabsContent>
        )}

        {hasAccess('Master Data', 'view_employees') && (
          <TabsContent value="employees">
            <EmployeesTab
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onAction={handleAction}
            />
          </TabsContent>
        )}
      </Tabs>

      {/* Product Form Dialog */}
      <Dialog open={isProductFormOpen} onOpenChange={setIsProductFormOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
            </DialogTitle>
          </DialogHeader>
          <ProductForm
            initialData={editingProduct}
            initialMaterials={editingProductMaterials}
            initialMaterialData={editingProductMaterialData}
            onSubmit={handleProductFormSubmit}
            onCancel={() => setIsProductFormOpen(false)}
            isEditing={!!editingProduct}
          />
        </DialogContent>
      </Dialog>

      {/* Customer Modal */}
      <CustomerModal
        open={isCustomerModalOpen}
        onClose={() => {
          setIsCustomerModalOpen(false);
          setEditingCustomer(null);
        }}
        onCustomerCreated={handleCustomerCreated}
        onCustomerUpdated={handleCustomerUpdated}
        editingCustomer={editingCustomer}
      />

      {/* Supplier Modal */}
      <SupplierModal
        isOpen={isSupplierModalOpen}
        onClose={() => setIsSupplierModalOpen(false)}
        onSave={handleSaveSupplier}
        supplier={editingSupplier}
      />

      {/* Delete Product Confirmation */}
      <AlertDialog open={!!deleteProductId} onOpenChange={() => setDeleteProductId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Produk dan semua data yang terkait akan dihapus secara permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDeleteProduct}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Product
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog 
        open={!!deleteCustomerId || !!deleteSupplierId} 
        onOpenChange={(open) => {
          if (!open) {
            setDeleteCustomerId(null);
            setDeleteSupplierId(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus {deleteCustomerId ? 'Pelanggan' : 'Supplier'}</AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin menghapus {deleteCustomerId ? 'pelanggan' : 'supplier'} ini? Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => {
                if (deleteCustomerId) {
                  deleteCustomer(deleteCustomerId);
                  setDeleteCustomerId(null);
                } else if (deleteSupplierId) {
                  deleteSupplier(deleteSupplierId);
                  setDeleteSupplierId(null);
                }
              }}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleteCustomer.isPending || (deleteSupplier && deleteSupplier.isPending)}
            >
              {(deleteCustomer.isPending || (deleteSupplier && deleteSupplier.isPending)) ? 'Menghapus...' : 'Hapus'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Master Data Overlay */}
      <MasterDataOverlay
        isOpen={overlayConfig.isOpen}
        onClose={handleOverlayClose}
        title={overlayConfig.title}
        columns={overlayConfig.columns}
        data={overlayConfig.data}
        formFields={overlayConfig.formFields}
        onAdd={handleAdd}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default MasterData;
