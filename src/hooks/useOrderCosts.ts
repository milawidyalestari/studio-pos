import { databaseService } from '@/services/databaseService';
import { useQuery, useQueryClient } from '@tanstack/react-query';

// Kategori rincian biaya internal proyek (divisi Advertising)
export const COST_CATEGORIES = ['Bahan', 'Tenaga Kerja', 'Sewa Alat', 'Subkon', 'Transport/Pemasangan', 'Lain-lain'] as const;

export interface OrderCost {
  id?: string;
  order_id?: string;
  kategori: string;
  keterangan: string;
  jumlah: number;
}

export const sumCosts = (costs: OrderCost[] = []) =>
  costs.reduce((sum, cost) => sum + (Number(cost.jumlah) || 0), 0);

/**
 * Rincian biaya per order (tabel order_costs), dikelompokkan per order_id.
 * Hanya untuk keperluan internal (margin), tidak pernah dicetak ke dokumen customer.
 */
export const useOrderCosts = () => {
  const queryClient = useQueryClient();

  const { data: costsByOrder = {}, isLoading } = useQuery({
    queryKey: ['orderCosts'],
    queryFn: async () => {
      try {
        await databaseService.initialize();
        const rows = await databaseService.query<OrderCost>('order_costs');
        const grouped: Record<string, OrderCost[]> = {};
        for (const row of rows || []) {
          if (!row.order_id) continue;
          (grouped[row.order_id] ||= []).push({ ...row, jumlah: Number(row.jumlah) || 0 });
        }
        return grouped;
      } catch (error) {
        console.error('useOrderCosts: gagal memuat rincian biaya:', error);
        return {};
      }
    },
  });

  // Ganti seluruh rincian biaya sebuah order dengan daftar baru
  const saveCosts = async (orderId: string, costs: OrderCost[]) => {
    await databaseService.initialize();
    const existing = await databaseService.query<OrderCost>('order_costs', { where: { order_id: orderId } });
    for (const cost of existing || []) {
      if (cost.id) await databaseService.delete('order_costs', cost.id);
    }
    for (const cost of costs) {
      if (!(Number(cost.jumlah) > 0) && !cost.keterangan?.trim()) continue; // lewati baris kosong
      await databaseService.create('order_costs', {
        order_id: orderId,
        kategori: cost.kategori,
        keterangan: cost.keterangan?.trim() || null,
        jumlah: Number(cost.jumlah) || 0,
      } as unknown as Omit<OrderCost, 'id'>);
    }
    queryClient.invalidateQueries({ queryKey: ['orderCosts'] });
  };

  return { costsByOrder, isLoading, saveCosts };
};
