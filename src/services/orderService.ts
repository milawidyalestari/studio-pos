import { databaseService } from '@/services/databaseService';
import { NotificationService } from './notificationService';
import { supabase } from '@/integrations/supabase/client';

// Fungsi untuk mengurangi stok bahan berdasarkan produk yang dipesan
// Menggunakan 2 metode: product_materials (jika ada) atau bahan_id langsung dari products
export const reduceMaterialStock = async (orderItems: any[]) => {
  try {
    console.log('Starting material stock reduction for order items:', orderItems);

    for (const item of orderItems) {
      // Cari produk berdasarkan item_name (nama produk) dengan bahan_id
      const products = await databaseService.query('products', {
        where: { nama: item.item_name },
        limit: 1
      });

      const product = products && products.length > 0 ? products[0] : null;

      if (!product) {
        console.warn(`Product not found for item: ${item.item_name}`);
        continue;
      }

      // Metode 1: Coba gunakan product_materials (relasi many-to-many)
      const productMaterials = await databaseService.query('product_materials', {
        where: { product_id: (product as any).id }
      });

      let materialsProcessed = false;

      // Jika ada data di product_materials, gunakan itu
      if (productMaterials && productMaterials.length > 0) {
        console.log(`Using product_materials for product: ${(product as any).nama}`);

        for (const productMaterial of productMaterials) {
          const materials = await databaseService.query('materials', {
            where: { id: (productMaterial as any).material_id },
            limit: 1
          });

          const material = materials && materials.length > 0 ? materials[0] : null;

          if (!material) {
            console.error(`Error fetching material ${(productMaterial as any).material_id}`);
            continue;
          }

          if (!(material as any).stok_aktif) {
            console.log(`Material ${(material as any).nama} is not active, skipping stock reduction`);
            continue;
          }

          // Hitung jumlah yang perlu dikurangi: quantity order × quantity_per_unit
          const orderQty = parseInt(item.quantity) || 0;
          const qtyPerUnit = (productMaterial as any).quantity_per_unit > 0 ? (productMaterial as any).quantity_per_unit : 1;
          const quantityToReduce = orderQty * qtyPerUnit;

          if (quantityToReduce <= 0) continue;

          const newStokKeluar = ((material as any).stok_keluar || 0) + quantityToReduce;
          const newStokAkhir = ((material as any).stok_akhir || 0) - quantityToReduce;

          await databaseService.update('materials', (material as any).id, {
            stok_keluar: newStokKeluar,
            stok_akhir: newStokAkhir,
            updated_at: new Date().toISOString()
          });

          await databaseService.create('inventory_movements', {
            material_id: (material as any).id,
            tanggal: new Date().toISOString(),
            tipe_mutasi: 'keluar',
            jumlah: quantityToReduce,
            keterangan: `Stok Keluar - Order: ${item.item_name} (${orderQty} unit × ${qtyPerUnit} bahan/unit = ${quantityToReduce} total)`,
            user_id: null
          });

          console.log(`✅ Successfully reduced stock for material ${(material as any).nama}: ${quantityToReduce} units (via product_materials)`);

          if (newStokAkhir <= (material as any).stok_minimum) {
            console.warn(`⚠️ Warning: Material ${(material as any).nama} stock is at or below minimum (${newStokAkhir}/${(material as any).stok_minimum})`);
          }

          materialsProcessed = true;
        }
      }

      // Metode 2: Jika tidak ada product_materials, gunakan bahan_id langsung dari products
      if (!materialsProcessed && (product as any).bahan_id) {
        console.log(`Using direct bahan_id for product: ${(product as any).nama}`);

        const materials = await databaseService.query('materials', {
          where: { id: (product as any).bahan_id },
          limit: 1
        });

        const material = materials && materials.length > 0 ? materials[0] : null;

        if (!material) {
          console.error(`Error fetching material ${(product as any).bahan_id}`);
          continue;
        }

        if (!material.stok_aktif) {
          console.log(`Material ${material.nama} is not active, skipping stock reduction`);
          continue;
        }

        // Untuk bahan_id langsung, gunakan quantity order sebagai jumlah pengurangan
        const orderQty = parseInt(item.quantity) || 0;
        const quantityToReduce = orderQty; // 1:1 ratio

        if (quantityToReduce <= 0) continue;

        const newStokKeluar = ((material as any).stok_keluar || 0) + quantityToReduce;
        const newStokAkhir = ((material as any).stok_akhir || 0) - quantityToReduce;

        await databaseService.update('materials', (material as any).id, {
          stok_keluar: newStokKeluar,
          stok_akhir: newStokAkhir,
          updated_at: new Date().toISOString()
        });

        await databaseService.create('inventory_movements', {
          material_id: (material as any).id,
          tanggal: new Date().toISOString(),
          tipe_mutasi: 'keluar',
          jumlah: quantityToReduce,
          keterangan: `Stok Keluar - Order: ${item.item_name} (${orderQty} unit)`,
          user_id: null
        });

        console.log(`✅ Successfully reduced stock for material ${material.nama}: ${quantityToReduce} units (via bahan_id)`);

        if (newStokAkhir <= (material as any).stok_minimum) {
          console.warn(`⚠️ Warning: Material ${material.nama} stock is at or below minimum (${newStokAkhir}/${(material as any).stok_minimum})`);
        }
      } else if (!materialsProcessed && !(product as any).bahan_id) {
        console.log(`⚠️ No material mapping found for product: ${product.nama} (no product_materials and no bahan_id)`);
      }
    }

    console.log('Material stock reduction completed successfully');
  } catch (error) {
    console.error('Error in reduceMaterialStock:', error);
    throw error;
  }
};

// Fungsi untuk mengembalikan stok bahan ketika order dihapus atau diupdate
// Menggunakan 2 metode: product_materials (jika ada) atau bahan_id langsung dari products
export const restoreMaterialStock = async (orderItems: any[]) => {
  try {
    console.log('Starting material stock restoration for order items:', orderItems);

    for (const item of orderItems) {
      // Cari produk berdasarkan item_name (nama produk) dengan bahan_id
      const products = await databaseService.query('products', {
        where: { nama: item.item_name },
        limit: 1
      });

      const product = products && products.length > 0 ? products[0] : null;

      if (!product) {
        console.warn(`Product not found for item: ${item.item_name}`);
        continue;
      }

      // Metode 1: Coba gunakan product_materials (relasi many-to-many)
      const productMaterials = await databaseService.query('product_materials', {
        where: { product_id: (product as any).id }
      });

      let materialsProcessed = false;

      // Jika ada data di product_materials, gunakan itu
      if (productMaterials && productMaterials.length > 0) {
        console.log(`Using product_materials for restoring product: ${(product as any).nama}`);

        for (const productMaterial of productMaterials) {
          const materials = await databaseService.query('materials', {
            where: { id: (productMaterial as any).material_id },
            limit: 1
          });

          const material = materials && materials.length > 0 ? materials[0] : null;

          if (!material) {
            console.error(`Error fetching material ${(productMaterial as any).material_id}`);
            continue;
          }

          // Hanya kembalikan stok jika bahan aktif
          if (!(material as any).stok_aktif) {
            console.log(`Material ${(material as any).nama} is not active, skipping stock restoration`);
            continue;
          }

          // Hitung jumlah yang perlu dikembalikan: quantity order × quantity_per_unit
          const orderQty = parseInt(item.quantity) || 0;
          const qtyPerUnit = (productMaterial as any).quantity_per_unit > 0 ? (productMaterial as any).quantity_per_unit : 1;
          const quantityToRestore = orderQty * qtyPerUnit;

          if (quantityToRestore <= 0) continue;

          // Update stok bahan
          const newStokKeluar = Math.max(0, ((material as any).stok_keluar || 0) - quantityToRestore);
          const newStokAkhir = ((material as any).stok_akhir || 0) + quantityToRestore;

          // Update stok di database
          await databaseService.update('materials', (material as any).id, {
            stok_keluar: newStokKeluar,
            stok_akhir: newStokAkhir,
            updated_at: new Date().toISOString()
          });

          // Catat pergerakan stok di inventory_movements
          await databaseService.create('inventory_movements', {
            material_id: (material as any).id,
            tanggal: new Date().toISOString(),
            tipe_mutasi: 'masuk',
            jumlah: quantityToRestore,
            keterangan: `Stok Masuk - Pengembalian Order: ${item.item_name} (${orderQty} unit × ${qtyPerUnit} bahan/unit = ${quantityToRestore} total)`,
            user_id: null
          });

          console.log(`✅ Successfully restored stock for material ${(material as any).nama}: ${quantityToRestore} units (via product_materials)`);

          materialsProcessed = true;
        }
      }

      // Metode 2: Jika tidak ada product_materials, gunakan bahan_id langsung dari products
      if (!materialsProcessed && (product as any).bahan_id) {
        console.log(`Using direct bahan_id for restoring product: ${(product as any).nama}`);

        const materials = await databaseService.query('materials', {
          where: { id: (product as any).bahan_id },
          limit: 1
        });

        const material = materials && materials.length > 0 ? materials[0] : null;

        if (!material) {
          console.error(`Error fetching material ${(product as any).bahan_id}`);
          continue;
        }

        // Hanya kembalikan stok jika bahan aktif
        if (!(material as any).stok_aktif) {
          console.log(`Material ${(material as any).nama} is not active, skipping stock restoration`);
          continue;
        }

        // Untuk bahan_id langsung, gunakan quantity order sebagai jumlah pengembalian
        const orderQty = parseInt(item.quantity) || 0;
        const quantityToRestore = orderQty; // 1:1 ratio

        if (quantityToRestore <= 0) continue;

        // Update stok bahan
        const newStokKeluar = Math.max(0, ((material as any).stok_keluar || 0) - quantityToRestore);
        const newStokAkhir = ((material as any).stok_akhir || 0) + quantityToRestore;

        // Update stok di database
        await databaseService.update('materials', (material as any).id, {
          stok_keluar: newStokKeluar,
          stok_akhir: newStokAkhir,
          updated_at: new Date().toISOString()
        });

        // Catat pergerakan stok di inventory_movements
        await databaseService.create('inventory_movements', {
          material_id: (material as any).id,
          tanggal: new Date().toISOString(),
          tipe_mutasi: 'masuk',
          jumlah: quantityToRestore,
          keterangan: `Stok Masuk - Pengembalian Order: ${item.item_name} (${orderQty} unit)`,
          user_id: null
        });

        console.log(`✅ Successfully restored stock for material ${(material as any).nama}: ${quantityToRestore} units (via bahan_id)`);
      } else if (!materialsProcessed && !(product as any).bahan_id) {
        console.log(`⚠️ No material mapping found for product: ${(product as any).nama} (no product_materials and no bahan_id)`);
      }
    }

    console.log('Material stock restoration completed successfully');
  } catch (error) {
    console.error('Error in restoreMaterialStock:', error);
    throw error;
  }
};

// Generate order number using database function (continuous sequence, no daily reset)
export const generateOrderNumber = async (): Promise<string> => {
  try {
    if (supabase && typeof (supabase as any).rpc === 'function') {
      console.log('🔢 Generating order number from Supabase RPC...');
      const { data, error } = await (supabase as any).rpc('generate_order_number');

      if (!error && data) {
        console.log('✅ Order number generated from Supabase RPC:', data);
        // Keep fallback counter in sync with the last number from Supabase
        syncFallbackCounter(data as string);
        return data as string;
      }

      console.error('❌ Error generating order number from Supabase RPC:', error);
    } else {
      console.warn('⚠️ Supabase RPC not available. Using local order number generation');
    }

    // Fallback to local database-based generation when Supabase RPC is unavailable or fails
    return await generateOrderNumberLocal();
  } catch (error) {
    console.error('❌ Error calling generate_order_number:', error);
    // Final fallback to in-memory counter if everything else fails
    return generateOrderNumberFallback();
  }
};

// Local counter for fallback (stored in memory)
let fallbackCounter = 0;

const formatOrderNumber = (value: number): string => {
  return `ORD${value.toString().padStart(6, '0')}`;
};

const syncFallbackCounter = (orderNumber: string) => {
  const match = orderNumber.match(/ORD(\d{6})/);
  if (match) {
    const numericValue = parseInt(match[1], 10);
    if (!Number.isNaN(numericValue) && numericValue > fallbackCounter) {
      fallbackCounter = numericValue;
    }
  }
};

// Fallback function for client-side order number generation
// Preview-only: does NOT advance the counter. Call commitOrderNumber() after order is saved.
export const generateOrderNumberFallback = async (): Promise<string> => {
  // Always re-query the DB to get the true current max
  try {
    await databaseService.initialize();
    const orders = await databaseService.query<any>('orders');
    let maxOrderValue = 0;
    for (const order of orders) {
      const rawOrderNumber = order?.order_number ?? order?.orderNumber;
      if (typeof rawOrderNumber === 'string') {
        const match = rawOrderNumber.match(/ORD(\d{6})/);
        if (match) {
          const numericValue = parseInt(match[1], 10);
          if (!Number.isNaN(numericValue) && numericValue > maxOrderValue) {
            maxOrderValue = numericValue;
          }
        }
      }
    }
    const nextValue = Math.max(maxOrderValue, fallbackCounter) + 1;
    return formatOrderNumber(nextValue);
  } catch {
    // If DB is unavailable, increment preview counter (less accurate but usable)
    fallbackCounter++;
    return formatOrderNumber(fallbackCounter);
  }
};

// Call this ONLY after an order has been successfully saved to commit the sequence number.
// This prevents cancelled orders from consuming sequence numbers.
export const commitOrderNumber = (orderNumber: string): void => {
  syncFallbackCounter(orderNumber);
};

// Nomor order divisi Advertising: ADV-0001, ADV-0002, ... (terpisah dari nomor ORD order biasa)
export const ADV_ORDER_PREFIX = 'ADV-';

export const generateAdvOrderNumber = async (): Promise<string> => {
  await databaseService.initialize();
  const orders = await databaseService.query<{ order_number?: string }>('orders');
  let maxValue = 0;
  for (const order of orders || []) {
    const match = typeof order?.order_number === 'string' ? order.order_number.match(/^ADV-(\d+)$/) : null;
    if (match) {
      maxValue = Math.max(maxValue, parseInt(match[1], 10));
    }
  }
  return `${ADV_ORDER_PREFIX}${String(maxValue + 1).padStart(4, '0')}`;
};

const generateOrderNumberLocal = async (): Promise<string> => {
  try {
    await databaseService.initialize();
    const orders = await databaseService.query<any>('orders');

    let maxOrderValue = 0;

    for (const order of orders) {
      const rawOrderNumber = order?.order_number ?? order?.orderNumber;
      if (typeof rawOrderNumber === 'string') {
        const match = rawOrderNumber.match(/ORD(\d{6})/);
        if (match) {
          const numericValue = parseInt(match[1], 10);
          if (!Number.isNaN(numericValue) && numericValue > maxOrderValue) {
            maxOrderValue = numericValue;
          }
        }
      }
    }

    // Use fallbackCounter as floor but do NOT update it here — only commit on save
    const nextValue = Math.max(maxOrderValue, fallbackCounter) + 1;

    const formattedNumber = formatOrderNumber(nextValue);
    console.log('✅ Order number generated from local database (preview):', formattedNumber);
    return formattedNumber;
  } catch (error) {
    console.warn('⚠️ Could not generate order number from local database, using fallback', error);
    return generateOrderNumberFallback();
  }
};

// Function to initialize fallback counter from last order number
export const initializeFallbackCounter = async () => {
  try {
    // Try to get the last order number from database
    const { data, error } = await supabase
      .from('orders')
      .select('order_number')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (data && data.order_number) {
      // Extract number from ORD000000 format
      const match = data.order_number.match(/ORD(\d{6})/);
      if (match) {
        fallbackCounter = parseInt(match[1], 10);
        console.log('✅ Fallback counter initialized from last order:', fallbackCounter);
      }
    }
  } catch (error) {
    console.warn('⚠️ Could not initialize fallback counter:', error);
    // Start from 0 if we can't get last order
    fallbackCounter = 0;
  }
};

export const calculateOrderTotal = (
  items: any[],
  jasaDesain?: number,
  biayaLain?: number,
  discount?: number,
  ppn?: number,
  taxChecked?: boolean,
  discountType?: 'percent' | 'nominal'
) => {
  let itemsTotal = items.reduce((sum, item) => sum + Number(item.subTotal || 0), 0);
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

  // Bulatkan ke integer untuk mata uang IDR (tidak ada sen)
  total = Math.round(total);

  return {
    subtotal: itemsTotal,
    discountAmount,
    taxAmount,
    total
  };
};

export const findExistingOrder = async (orderNumber: string) => {
  try {
    const orders = await databaseService.query('orders', {
      where: { order_number: orderNumber },
      limit: 1
    });

    return orders && orders.length > 0 ? orders[0] : null;
  } catch (error) {
    console.error('Error finding existing order:', error);
    return null;
  }
};

export const updateExistingOrder = async (orderId: number, orderData: any) => {
  try {
    console.log('Updating existing order with ID:', orderId, 'Data:', orderData);

    const { items, ...orderFields } = orderData;

    // Get current order status and status name before update
    const currentOrders = await databaseService.query('orders', {
      where: { id: orderId },
      limit: 1
    });

    const currentOrder = currentOrders && currentOrders.length > 0 ? currentOrders[0] : null;
    const oldStatus = (currentOrder as any)?.status_id;

    // Get old status name
    let oldStatusName = null;
    if (oldStatus) {
      const oldStatusData = await databaseService.query('order_statuses', {
        where: { id: oldStatus },
        limit: 1
      });
      oldStatusName = oldStatusData && oldStatusData.length > 0 ? (oldStatusData[0] as any).name : null;
    }

    // Calculate totals
    const totals = calculateOrderTotal(
      items,
      parseFloat(orderFields.jasaDesain) || 0,
      parseFloat(orderFields.biayaLain) || 0,
      orderFields.discount || 0,
      orderFields.ppn || 10,
      orderFields.taxChecked,
      orderFields.discount_type || 'percent'
    );

    console.log('Calculated totals for update:', totals);

    // Prepare order data - match the actual database schema
    const order = {
      customer_name: orderFields.customer,
      tanggal: orderFields.tanggal,
      waktu: orderFields.waktu || null,
      estimasi: orderFields.estimasi || null,
      estimasi_waktu: orderFields.estimasiWaktu || null,
      outdoor: orderFields.outdoor || false,
      laser_printing: orderFields.laserPrinting || false,
      mug_nota: orderFields.mugNota || false,
      jasa_desain: parseFloat(orderFields.jasaDesain) || 0,
      biaya_lain: parseFloat(orderFields.biayaLain) || 0,
      sub_total: totals.subtotal,
      discount: orderFields.discount || 0,
      discount_type: orderFields.discount_type || 'percent',
      ppn: orderFields.ppn || 10,
      total_amount: totals.total,
      payment_type: orderFields.paymentType || null,
      bank: orderFields.bank || null,
      komputer: orderFields.komputer || null,
      notes: orderFields.notes || null,
      updated_at: new Date().toISOString(),
      status_id: orderFields.status_id || null,
    };

    console.log('Prepared order data for update:', order);

    // Update order
    const updatedOrder = await databaseService.update('orders', orderId.toString(), order);

    if (!updatedOrder) {
      throw new Error('Failed to update order');
    }

    console.log('Order updated successfully:', updatedOrder);

    // Get existing order items before deleting them
    const existingItems = await databaseService.query('order_items', {
      where: { order_id: orderId }
    });

    // Get new status name
    let newStatusName = null;
    if (orderFields.status_id) {
      const newStatusData = await databaseService.query('order_statuses', {
        where: { id: orderFields.status_id },
        limit: 1
      });
      newStatusName = newStatusData && newStatusData.length > 0 ? (newStatusData[0] as any).name : null;
    }

    // Check if old status was production status (support multiple variations)
    const productionStatuses = ['proses cetak', 'processing', 'done', 'completed', 'selesai'];
    const wasProductionStatus = oldStatusName ?
      productionStatuses.includes(oldStatusName.toLowerCase()) : false;
    const isProductionStatus = newStatusName ?
      productionStatuses.includes(newStatusName.toLowerCase()) : false;

    console.log('Status change:', { oldStatusName, newStatusName, wasProductionStatus, isProductionStatus });

    // Restore material stock if moving away from production status
    if (wasProductionStatus && !isProductionStatus && existingItems && existingItems.length > 0) {
      console.log('Moving away from production status, restoring material stock for existing items:', existingItems);
      await restoreMaterialStock(existingItems);
    }

    // Delete existing order items first
    if (existingItems && existingItems.length > 0) {
      for (const item of existingItems) {
        await databaseService.delete('order_items', (item as any).id);
      }
    }

    // Save new order items if any
    if (items && items.length > 0) {
      console.log('Saving updated order items:', items);

      const orderItems = items.map((item: any) => ({
        order_id: orderId,
        item_id: item.id || null,
        bahan: item.bahan || null,
        item_name: item.item,
        panjang: parseFloat(item.ukuran?.panjang) || null,
        lebar: parseFloat(item.ukuran?.lebar) || null,
        quantity: parseInt(item.quantity) || 0,
        finishing: item.finishing || null,
        sub_total: item.subTotal || 0
      }));

      console.log('Prepared order items for update:', orderItems);

      // Save order items one by one
      for (const orderItem of orderItems) {
        await databaseService.create('order_items', orderItem);
      }

      console.log('Order items updated successfully');
    }

    // Reduce material stock ONLY if status is now Proses Cetak or Done
    // AND it wasn't before (to avoid double deduction)
    console.log('🔍 Checking status change for material stock adjustment...');
    console.log('   wasProductionStatus:', wasProductionStatus);
    console.log('   isProductionStatus:', isProductionStatus);

    if (!wasProductionStatus && isProductionStatus && items && items.length > 0) {
      console.log('✅ Status changed to production status, reducing material stock:', items);
      await reduceMaterialStock(items);
      console.log('✅ Material stock reduction completed');
    } else {
      console.log('ℹ️ No material stock reduction needed');
      console.log('   Reason: wasProduction =', wasProductionStatus, ', isProduction =', isProductionStatus, ', items =', items?.length || 0);
    }

    // Create notification for order update
    if (orderFields.employee_id) {
      const newStatus = orderFields.status_id;
      if (oldStatus !== newStatus) {
        // Status changed - create status update notification
        await NotificationService.createOrderStatusUpdateNotification(
          orderId.toString(),
          orderFields.employee_id,
          oldStatus || '',
          newStatus || ''
        );
      } else {
        // General update notification
        await NotificationService.createOrderUpdateNotification(
          orderId.toString(),
          orderFields.employee_id
        );
      }
    }

    return updatedOrder;
  } catch (error) {
    console.error('Error updating order in database:', error);
    throw error;
  }
};

export const createNewOrder = async (orderData: any) => {
  try {
    console.log('Creating new order with data:', orderData);

    const { items, ...orderFields } = orderData;

    // Calculate totals
    const totals = calculateOrderTotal(
      items,
      parseFloat(orderFields.jasaDesain) || 0,
      parseFloat(orderFields.biayaLain) || 0,
      orderFields.discount || 0,
      orderFields.ppn || 10
    );

    console.log('Calculated totals:', totals);

    // Prepare order data - match the actual database schema
    const order = {
      order_number: orderFields.orderNumber,
      customer_name: orderFields.customer,
      tanggal: orderFields.tanggal,
      waktu: orderFields.waktu || null,
      estimasi: orderFields.estimasi || null,
      estimasi_waktu: orderFields.estimasiWaktu || null,
      outdoor: orderFields.outdoor || false,
      laser_printing: orderFields.laserPrinting || false,
      mug_nota: orderFields.mugNota || false,
      jasa_desain: parseFloat(orderFields.jasaDesain) || 0,
      biaya_lain: parseFloat(orderFields.biayaLain) || 0,
      sub_total: totals.subtotal,
      discount: orderFields.discount || 0,
      ppn: orderFields.ppn || 10,
      total_amount: totals.total,
      payment_type: orderFields.paymentType || null,
      bank: orderFields.bank || null,
      admin_id: null,
      desainer_id: null,
      komputer: orderFields.komputer || null,
      notes: orderFields.notes || null,
      updated_at: new Date().toISOString(),
      status_id: orderFields.status_id || null,
    };

    console.log('Prepared order data for database:', order);

    // Save order
    const savedOrder = await databaseService.create('orders', order);

    if (!savedOrder) {
      throw new Error('Failed to save order');
    }

    console.log('Order saved successfully:', savedOrder);

    // Save order items if any
    if (items && items.length > 0) {
      console.log('Saving order items:', items);

      const orderItems = items.map((item: any) => ({
        order_id: (savedOrder as any).id,
        item_id: item.id || null,
        bahan: item.bahan || null,
        item_name: item.item,
        panjang: parseFloat(item.ukuran?.panjang) || null,
        lebar: parseFloat(item.ukuran?.lebar) || null,
        quantity: parseInt(item.quantity) || 0,
        finishing: item.finishing || null,
        sub_total: item.subTotal || 0
      }));

      console.log('Prepared order items for database:', orderItems);

      // Save order items one by one or in batch
      for (const orderItem of orderItems) {
        await databaseService.create('order_items', orderItem);
      }

      console.log('Order items saved successfully');
    }

    // Reduce material stock ONLY if initial status is Proses Cetak or Done
    console.log('🔍 Checking order status for material stock reduction...');
    console.log('   status_id:', orderFields.status_id);

    let initialStatusName = null;
    if (orderFields.status_id) {
      const statusData = await databaseService.query('order_statuses', {
        where: { id: orderFields.status_id },
        limit: 1
      });
      console.log('   statusData from DB:', statusData);
      initialStatusName = statusData && statusData.length > 0 ? (statusData[0] as any).name : null;
      console.log('   initialStatusName:', initialStatusName);
    }
    // Check if status is production status (support multiple variations)
    const productionStatuses = ['proses cetak', 'processing', 'done', 'completed', 'selesai'];
    const isProductionStatus = initialStatusName ?
      productionStatuses.includes(initialStatusName.toLowerCase()) : false;
    console.log('   isProductionStatus:', isProductionStatus);

    if (isProductionStatus && items && items.length > 0) {
      console.log('✅ New order created with production status, reducing material stock:', items);
      await reduceMaterialStock(items);
      console.log('✅ Material stock reduction completed');
    } else {
      console.log('ℹ️ New order created with non-production status, stock will be reduced when status changes to Proses Cetak or Done');
      console.log('   Reason: isProductionStatus =', isProductionStatus, ', items.length =', items?.length || 0);
    }

    // Create notification for new order
    if (orderFields.employee_id) {
      await NotificationService.createOrderCreatedNotification(
        ((savedOrder as any).id || '').toString(),
        orderFields.employee_id
      );
    }

    return savedOrder;
  } catch (error) {
    console.error('Error creating new order:', error);
    throw error;
  }
};

export const saveOrderToDatabase = async (orderData: any) => {
  try {
    console.log('Starting order save/update process with data:', orderData);

    // Check if order with this number already exists
    const existingOrder = await findExistingOrder(orderData.orderNumber);

    if (existingOrder) {
      console.log('Found existing order, updating:', existingOrder);
      return await updateExistingOrder((existingOrder as any).id, orderData);
    } else {
      console.log('No existing order found, creating new one');
      return await createNewOrder(orderData);
    }
  } catch (error) {
    console.error('Error in saveOrderToDatabase:', error);
    throw error;
  }
};

// Fetch next order number - now uses the same function as generateOrderNumber
export const fetchNextOrderNumber = async (): Promise<string> => {
  return await generateOrderNumber();
};

// Delete order with notification
export const deleteOrder = async (orderId: number, employeeId: string) => {
  try {
    console.log('Deleting order with ID:', orderId);

    // Get order with status before deletion
    const { data: orderToDelete, error: orderFetchError } = await supabase
      .from('orders')
      .select('status_id, order_statuses(name)')
      .eq('id', orderId)
      .single();

    if (orderFetchError) {
      console.error('Error fetching order for deletion:', orderFetchError);
      throw orderFetchError;
    }

    const statusName = (orderToDelete as any)?.order_statuses?.name;
    const wasProductionStatus = statusName === 'Proses Cetak' || statusName === 'Done';

    // Get order items before deletion for stock restoration
    const { data: orderItems, error: fetchError } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', orderId);

    if (fetchError) {
      console.error('Error fetching order items for deletion:', fetchError);
      throw fetchError;
    }

    // Restore material stock ONLY if order had production status
    if (wasProductionStatus && orderItems && orderItems.length > 0) {
      console.log('Order had production status, restoring material stock for deleted order items:', orderItems);
      await restoreMaterialStock(orderItems);
    } else {
      console.log('Order did not have production status, no stock restoration needed');
    }

    // Delete order items first
    const { error: deleteItemsError } = await supabase
      .from('order_items')
      .delete()
      .eq('order_id', orderId);

    if (deleteItemsError) {
      console.error('Error deleting order items:', deleteItemsError);
      throw deleteItemsError;
    }

    // Delete the order
    const { error: deleteOrderError } = await supabase
      .from('orders')
      .delete()
      .eq('id', orderId);

    if (deleteOrderError) {
      console.error('Error deleting order:', deleteOrderError);
      throw deleteOrderError;
    }

    console.log('Order deleted successfully');

    // Create notification for order deletion
    await NotificationService.createOrderDeletedNotification(
      orderId.toString(),
      employeeId
    );

    return true;
  } catch (error) {
    console.error('Error deleting order:', error);
    throw error;
  }
};