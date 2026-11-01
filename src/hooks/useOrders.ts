import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { databaseService } from '@/services/databaseService';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';
import { OrderWithItems } from '@/types';
import { reduceMaterialStock, restoreMaterialStock } from '@/services/orderService';

type Order = Database['public']['Tables']['orders']['Row'];
type OrderInsert = Database['public']['Tables']['orders']['Insert'];
type OrderUpdate = Database['public']['Tables']['orders']['Update'];
type OrderItem = Database['public']['Tables']['order_items']['Row'];
type OrderItemInsert = Database['public']['Tables']['order_items']['Insert'];

interface OrderWithItemsExtended extends OrderWithItems {
  order_statuses?: { id: number; name: string } | null;
  admin?: { id: string; nama: string } | null;
  desainer?: { id: string; nama: string } | null;
  payment_types?: { id: string; type: string; payment_method: string } | null;
  payment_update?: string | null; // Add payment_update field
}

// Helper function to create notification
const createNotification = async (
  type: 'order_created' | 'order_deleted' | 'order_updated' | 'order_processing' | 'order_completed',
  message: string,
  orderId?: string,
  orderData?: any
) => {
  try {
    // Get current user info
    const { authService } = await import('@/services/authService');
    const currentUser = authService.getCurrentUser();
    const userName = currentUser?.nama || currentUser?.username || 'System';

    await databaseService.create('notifications', {
      type,
      message,
      order_id: orderId,
      order_data: orderData,
      user_name: userName,
      timestamp: new Date().toISOString(),
      is_read: false
    });
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

export const useOrders = (options?: { enableAutoRefresh?: boolean }) => {
  const { enableAutoRefresh = false } = options || {};
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: orders, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      try {
        // Use optimized single-JOIN IPC handler if running in Electron
        if (window.electronAPI?.orders?.getAll) {
          const result = await window.electronAPI.orders.getAll();
          return (result || []) as OrderWithItemsExtended[];
        }

        // Fallback (Supabase / browser mode): original N+1 approach
        await databaseService.initialize();

        // Get orders with related data
        const ordersData = await databaseService.query('orders', {
          orderBy: { column: 'created_at', direction: 'desc' }
        });

        // Get order items for each order
        const ordersWithItems = await Promise.all(
          ordersData.map(async (order: any) => {
            const orderItems = await databaseService.query('order_items', {
              where: { order_id: order.id }
            });

            // Get related data
            const orderStatus = order.status_id ?
              await databaseService.query('order_statuses', {
                where: { id: order.status_id },
                limit: 1
              }) : [];

            const admin = order.admin_id ?
              await databaseService.query('employees', {
                where: { id: order.admin_id },
                limit: 1
              }) : [];

            const desainer = order.desainer_id ?
              await databaseService.query('employees', {
                where: { id: order.desainer_id },
                limit: 1
              }) : [];

            const paymentType = order.payment_type_id ?
              await databaseService.query('payment_types', {
                where: { id: order.payment_type_id },
                limit: 1
              }) : [];

            return {
              ...order,
              order_items: orderItems,
              order_statuses: orderStatus[0] || null,
              admin: admin[0] || null,
              desainer: desainer[0] || null,
              payment_types: paymentType[0] || null
            };
          })
        );

        return ordersWithItems as OrderWithItemsExtended[];
      } catch (error) {
        console.error('Error fetching orders:', error);
        return [];
      }
    },
    refetchInterval: enableAutoRefresh ? 30000 : false, // conditional polling (30 seconds)
    refetchOnWindowFocus: enableAutoRefresh, // conditional refetch on focus
  });

  const createOrderMutation = useMutation({
    mutationFn: async ({ orderData, items }: { orderData: OrderInsert; items: OrderItemInsert[] }) => {
      try {
        await databaseService.initialize();

        // Add payment_update timestamp when creating order
        const orderDataWithPaymentUpdate = {
          ...orderData,
          payment_update: new Date().toISOString()
        };

        // Try to create the order, with retry on duplicate key
        let order: any;
        try {
          order = await databaseService.create('orders', orderDataWithPaymentUpdate);
        } catch (createError: any) {
          // If duplicate key error on order_number, regenerate and retry once
          if (createError?.message?.includes('orders_order_number_key')) {
            console.warn('⚠️ Duplicate order_number detected, regenerating and retrying...');
            const { generateOrderNumber, generateAdvOrderNumber, ADV_ORDER_PREFIX } = await import('@/services/orderService');
            const isAdvOrder = String(orderDataWithPaymentUpdate.order_number || '').startsWith(ADV_ORDER_PREFIX);
            const newOrderNumber = isAdvOrder ? await generateAdvOrderNumber() : await generateOrderNumber();
            console.log('🔢 New order number:', newOrderNumber);
            orderDataWithPaymentUpdate.order_number = newOrderNumber;
            order = await databaseService.create('orders', orderDataWithPaymentUpdate);
          } else {
            throw createError;
          }
        }

        // Then create the order items
        const isFullPayment = (Number(orderData.total_amount) || 0) <= (Number(orderData.down_payment) || 0) && (Number(orderData.total_amount) || 0) > 0;
        const orderItems = items.map(item => ({
          ...item,
          order_id: order.id,
          is_paid: isFullPayment ? true : (item.is_paid || false)
        }));

        for (const item of orderItems) {
          await databaseService.create('order_items', item);
        }

        // Check if initial status is production status - reduce stock if yes
        if (orderData.status_id) {
          const statusData = await databaseService.query('order_statuses', {
            where: { id: orderData.status_id },
            limit: 1
          });
          const statusName = statusData[0]?.name?.toLowerCase() || '';
          const productionStatuses = ['proses cetak', 'processing', 'done', 'completed', 'selesai'];
          const isProductionStatus = productionStatuses.includes(statusName);

          if (isProductionStatus && orderItems.length > 0) {
            console.log('✅ New order created with production status, reducing material stock');
            await reduceMaterialStock(orderItems);
          }
        }

        return order;
      } catch (error) {
        console.error('Error creating order:', error);
        throw error;
      }
    },
    onSuccess: async (order) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['today-order-stats'] });

      // Create notification for new order
      await createNotification(
        'order_created',
        `Orderan baru ditambahkan dengan nomor ${order.nomor_order || order.id}`,
        order.id,
        { nomor_order: order.nomor_order }
      );
    },
    onError: (error) => {
      console.error('Error creating order:', error);
      toast({
        title: "Gagal Membuat Order",
        description: "Terjadi kesalahan saat menyimpan order. Silakan coba lagi.",
        variant: "destructive",
      });
    },
  });

  const updateOrderMutation = useMutation({
    mutationFn: async ({ orderId, orderData, items }: { orderId: string; orderData: OrderUpdate; items?: OrderItemInsert[] }) => {
      try {
        await databaseService.initialize();

        // Get original order to compare status
        const originalOrders = await databaseService.query('orders', {
          where: { id: orderId },
          limit: 1
        });
        const originalOrder = originalOrders[0];

        if (!originalOrder) {
          throw new Error('Order not found');
        }

        // Get original order items for stock restoration if needed
        const originalOrderItems = await databaseService.query('order_items', {
          where: { order_id: orderId }
        });

        // Check if status changed to/from production status
        const originalStatusData = originalOrder.status_id ?
          await databaseService.query('order_statuses', {
            where: { id: originalOrder.status_id },
            limit: 1
          }) : [];
        const originalStatusName = originalStatusData[0]?.name?.toLowerCase() || '';

        const newStatusData = orderData.status_id ?
          await databaseService.query('order_statuses', {
            where: { id: orderData.status_id },
            limit: 1
          }) : [];
        const newStatusName = newStatusData[0]?.name?.toLowerCase() || '';

        const productionStatuses = ['proses cetak', 'processing', 'done', 'completed', 'selesai'];
        const wasProductionStatus = productionStatuses.includes(originalStatusName);
        const isProductionStatus = productionStatuses.includes(newStatusName);

        console.log('🔍 Status change check:', {
          originalStatus: originalStatusName,
          newStatus: newStatusName,
          wasProduction: wasProductionStatus,
          isProduction: isProductionStatus
        });

        // Don't manually set payment_update here - let the database trigger handle it
        // The trigger will only update payment_update when down_payment or pelunasan actually changes
        const updateData = { ...orderData };

        const updatedOrder = await databaseService.update('orders', orderId, updateData);

        if (items && items.length > 0) {
          const existingItems = await databaseService.query('order_items', {
            where: { order_id: orderId }
          });

          const operations = [
            ...existingItems.map(item => ({
              type: 'delete' as const,
              table: 'order_items',
              id: item.id
            })),
            ...items.map(item => ({
              type: 'create' as const,
              table: 'order_items',
              data: {
                ...item,
                order_id: updatedOrder.id
              }
            }))
          ];

          if (window.electronAPI?.database?.transaction) {
            await window.electronAPI.database.transaction(operations);
          } else {
            for (const item of existingItems) {
              await databaseService.delete('order_items', item.id);
            }
            for (const item of items) {
              await databaseService.create('order_items', {
                ...item,
                order_id: updatedOrder.id
              });
            }
          }
        }

        // Handle material stock changes based on status change
        if (!wasProductionStatus && isProductionStatus) {
          // Status changed TO production - reduce stock
          const itemsToProcess = items && items.length > 0 ? items : originalOrderItems;
          if (itemsToProcess && itemsToProcess.length > 0) {
            console.log('✅ Status changed to production, reducing material stock');
            await reduceMaterialStock(itemsToProcess);
          }
        } else if (wasProductionStatus && !isProductionStatus) {
          // Status changed FROM production to non-production - restore stock
          if (originalOrderItems && originalOrderItems.length > 0) {
            console.log('✅ Status changed from production, restoring material stock');
            await restoreMaterialStock(originalOrderItems);
          }
        } else {
          console.log('ℹ️ No material stock adjustment needed');
        }

        return { updatedOrder, originalOrder, statusChanged: originalOrder?.status_id !== orderData.status_id };
      } catch (error) {
        console.error('Error updating order:', error);
        throw error;
      }
    },

    onSuccess: async ({ updatedOrder, originalOrder, statusChanged }) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['today-order-stats'] });
      queryClient.invalidateQueries({ queryKey: ['cashierTransactions', 'dashboard'] });

      if (statusChanged && updatedOrder.status_id) {
        await createNotification(
          'order_processing',
          `Status orderan ${updatedOrder.nomor_order || originalOrder?.nomor_order} telah diubah`,
          updatedOrder.id,
          { nomor_order: updatedOrder.nomor_order, status_id: updatedOrder.status_id }
        );
      } else {
        await createNotification(
          'order_updated',
          `Orderan ${updatedOrder.nomor_order || originalOrder?.nomor_order} telah diperbarui`,
          updatedOrder.id,
          { nomor_order: updatedOrder.nomor_order }
        );
      }
    },

    onError: (error) => {
      console.error('Error updating order:', error);
      toast({
        title: "Gagal Memperbarui Order",
        description: `Terjadi kesalahan saat memperbarui order: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const deleteOrderMutation = useMutation({
    mutationFn: async (orderId: string) => {
      // Get order info before deleting
      const orderToDelete = await databaseService.query('orders', {
        where: { id: orderId },
        select: 'nomor_order',
        limit: 1
      });

      // Use the deleteOrderFromDatabase service which handles stock restoration
      const { deleteOrderFromDatabase } = await import('@/services/deleteOrderService');
      await deleteOrderFromDatabase(orderId);

      return orderToDelete;
    },
    onSuccess: async (orderToDelete) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['today-order-stats'] });
      queryClient.invalidateQueries({ queryKey: ['cashierTransactions', 'dashboard'] });

      await createNotification(
        'order_deleted',
        `Orderan ${orderToDelete?.nomor_order || 'telah'} dihapus`,
        undefined,
        { nomor_order: orderToDelete?.nomor_order }
      );
    },
    onError: (error) => {
      toast({
        title: "Gagal Menghapus Order",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    orders,
    isLoading,
    isFetching, // tambahkan ini
    createOrder: createOrderMutation.mutateAsync,
    isCreatingOrder: createOrderMutation.isPending,
    updateOrder: updateOrderMutation.mutateAsync,
    isUpdatingOrder: updateOrderMutation.isPending,
    deleteOrder: deleteOrderMutation.mutateAsync,
    refetch, // tambahkan refetch di sini
  };
};

// Custom hook: Statistik order hari ini

export const useTodayOrderStats = (options?: { enableAutoRefresh?: boolean }) => {
  const { enableAutoRefresh = false } = options || {};

  return useQuery({
    queryKey: ['today-order-stats'],
    queryFn: async () => {
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
      const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toISOString();

      // Ambil semua order hari ini berdasarkan created_at untuk pendapatan dan transaksi
      const todayOrders = await databaseService.query('orders', {
        select: 'total_amount, desainer_id',
        where: {
          created_at_gte: todayStart,
          created_at_lt: todayEnd
        }
      });

      const orders = todayOrders || [];

      // Ambil SEMUA order yang belum memiliki designer (belum diproses)
      // Tidak peduli kapan dibuat atau apakah deadline sudah lewat
      const unprocessedOrders = await databaseService.query('orders', {
        select: 'id',
        where: { desainer_id: null }
      });

      // Hitung statistik
      const totalPendapatan = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
      const totalTransaksi = orders.length;
      const belumDiproses = (unprocessedOrders || []).length; // Semua orderan tanpa designer

      return { totalPendapatan, totalTransaksi, belumDiproses };
    },
    refetchInterval: enableAutoRefresh ? 3000 : false,
    refetchOnWindowFocus: enableAutoRefresh,
  });
};
