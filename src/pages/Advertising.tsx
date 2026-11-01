import React, { useEffect, useMemo, useState } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { ChevronLeft, ChevronRight, Plus, Printer, Receipt, Search, Trash2, Megaphone, MapPin, CalendarClock, Pencil } from 'lucide-react';
import { useOrders } from '@/hooks/useOrders';
import { useOrderCosts, sumCosts } from '@/hooks/useOrderCosts';
import { usePaymentTypes } from '@/hooks/usePaymentTypes';
import { useShift } from '@/hooks/useShift';
import { useHasAccess } from '@/context/RoleAccessContext';
import { useToast } from '@/hooks/use-toast';
import { databaseService } from '@/services/databaseService';
import { PrintOverlay } from '@/components/PrintOverlay';
import { BayarTagihanModal } from '@/components/cashier/BayarTagihanModal';
import { AdvertisingOrderModal } from '@/components/advertising/AdvertisingOrderModal';
import {
  ADV_CLOSED_STAGE, ADV_STAGES, AdvOrder, buildAdvNotaPrint, buildAdvSpkPrint, formatRupiah, getPaidAmount, getPaymentStatus, isDesigner,
} from '@/components/advertising/advertisingUtils';

const MENU = 'Advertising';

type PrintData = ReturnType<typeof buildAdvNotaPrint> | ReturnType<typeof buildAdvSpkPrint>;
type PrintState = ({ type: 'spk' | 'nota' } & PrintData) | null;
type PaymentTypeOption = { id: string; payment_method: string; type?: string };

const formatDate = (value?: string | Date | null) =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

const Advertising = () => {
  const hasAccess = useHasAccess();
  const can = (action: string) => hasAccess(MENU, action);
  const canViewCost = can('view_cost');

  const { toast } = useToast();
  const { orders = [], updateOrder, deleteOrder, refetch } = useOrders({ enableAutoRefresh: true });
  const { costsByOrder } = useOrderCosts();
  const { data: paymentTypes = [] } = usePaymentTypes();
  const { activeShift } = useShift();

  const [employees, setEmployees] = useState<{ id: string; nama: string }[]>([]);
  const [search, setSearch] = useState('');
  const [modalOrder, setModalOrder] = useState<AdvOrder | null | undefined>(undefined); // undefined = tertutup, null = order baru
  const [payOrderNumber, setPayOrderNumber] = useState<string | null>(null);
  const [printState, setPrintState] = useState<PrintState>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdvOrder | null>(null);
  // Tahap yang baru dipindah (drag/drop atau tombol) ditampilkan langsung, sebelum data dari server diperbarui
  const [stageOverrides, setStageOverrides] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      try {
        await databaseService.initialize();
        // Sama seperti Orderan: karyawan berstatus Aktif dengan posisi desainer
        const rows = await databaseService.query<{ id: string; nama: string; posisi?: string }>('employees', {
          where: { status: 'Aktif' },
          orderBy: { column: 'nama', direction: 'asc' },
        });
        setEmployees((rows || []).filter(isDesigner));
      } catch (error) {
        console.error('Gagal memuat karyawan:', error);
      }
    })();
  }, []);

  const advOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (orders as unknown as AdvOrder[])
      .filter(o => o.divisi === 'advertising')
      .filter(o => !query
        || (o.order_number || '').toLowerCase().includes(query)
        || (o.customer_name || '').toLowerCase().includes(query)
        || (o.order_items || []).some(it => (it.item_name || '').toLowerCase().includes(query)));
  }, [orders, search]);

  const getStage = (order: AdvOrder): string => {
    const stage = stageOverrides[order.id] ?? order.adv_stage;
    if (stage === ADV_CLOSED_STAGE) return ADV_CLOSED_STAGE;
    return ADV_STAGES.some(s => s.key === stage) ? (stage as string) : 'survei';
  };

  const ordersByStage = useMemo(() => {
    const grouped: Record<string, AdvOrder[]> = Object.fromEntries(ADV_STAGES.map(s => [s.key, []]));
    for (const order of advOrders) {
      const stage = getStage(order);
      if (stage === ADV_CLOSED_STAGE) continue; // sudah ditutup: disembunyikan dari kanban
      grouped[stage].push(order);
    }
    return grouped;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [advOrders, stageOverrides]);

  // Hapus tahap sementara setelah data server sudah sesuai
  useEffect(() => {
    setStageOverrides(prev => {
      const pending = Object.entries(prev).filter(([id, stage]) =>
        (orders as unknown as AdvOrder[]).some(o => o.id === id && o.adv_stage !== stage));
      return pending.length === Object.keys(prev).length ? prev : Object.fromEntries(pending);
    });
  }, [orders]);

  const changeStage = async (order: AdvOrder, stageKey: string) => {
    if (getStage(order) === stageKey) return;
    setStageOverrides(prev => ({ ...prev, [order.id]: stageKey }));
    try {
      // adv_stage belum ada di tipe Supabase lama
      await updateOrder({ orderId: order.id, orderData: { adv_stage: stageKey } as unknown as Parameters<typeof updateOrder>[0]['orderData'] });
    } catch (error) {
      console.error('Gagal memindahkan tahap:', error);
      setStageOverrides(prev => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      toast({ title: 'Gagal', description: 'Tahap proyek gagal diubah.', variant: 'destructive' });
    }
  };

  const moveStage = (order: AdvOrder, direction: -1 | 1) => {
    const next = ADV_STAGES[ADV_STAGES.findIndex(s => s.key === getStage(order)) + direction];
    if (next) changeStage(order, next.key);
  };

  const handleDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;
    if (!destination || destination.droppableId === source.droppableId) return;
    const order = advOrders.find(o => o.id === draggableId);
    if (order) changeStage(order, destination.droppableId);
  };

  // Pembayaran dicatat ke shift kasir yang aktif (kas shift), jadi shift harus sudah dibuka
  const handleOpenPayment = (order: AdvOrder) => {
    if (!activeShift?.id) {
      toast({ title: 'Shift belum dibuka', description: 'Buka shift di halaman Kasir terlebih dahulu untuk menerima pembayaran.', variant: 'destructive' });
      return;
    }
    setPayOrderNumber(order.order_number);
  };

  // Tombol "Selesai" di kolom Selesai: sembunyikan kartu. Seperti "Diambil" di Orderan,
  // order yang masih punya sisa tagihan harus dilunasi dulu.
  const handleFinish = (order: AdvOrder) => {
    const remaining = (Number(order.total_amount) || 0) - getPaidAmount(order);
    if (remaining > 0) {
      toast({
        title: 'Belum lunas',
        description: `Sisa tagihan ${formatRupiah(remaining)}. Lunasi dulu sebelum order diselesaikan.`,
        variant: 'destructive',
      });
      if (can('edit_order')) handleOpenPayment(order);
      return;
    }
    changeStage(order, ADV_CLOSED_STAGE);
    toast({ title: 'Selesai', description: `Order ${order.order_number} diselesaikan.` });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteOrder(deleteTarget.id);
      toast({ title: 'Dihapus', description: `Order ${deleteTarget.order_number} dihapus.` });
    } catch (error) {
      console.error('Gagal menghapus order:', error);
    } finally {
      setDeleteTarget(null);
    }
  };

  const isOverdue = (order: AdvOrder) =>
    order.estimasi && getStage(order) !== 'selesai' && new Date(order.estimasi) < new Date(new Date().toDateString());

  return (
    <div className="p-4 space-y-4 h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Megaphone className="w-6 h-6 text-purple-600" />
          <h1 className="text-2xl font-bold">Advertising</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Cari nomor, customer, pekerjaan..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-9 w-64"
            />
          </div>
          {can('create_order') && (
            <Button onClick={() => setModalOrder(null)} className="bg-purple-600 hover:bg-purple-700 text-white">
              <Plus className="w-4 h-4 mr-1" /> Order Advertising
            </Button>
          )}
        </div>
      </div>

      <DragDropContext onDragEnd={handleDragEnd}>
      <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-3 min-h-0">
        {ADV_STAGES.map((stage, stageIndex) => (
          <div key={stage.key} className="flex flex-col bg-gray-50 rounded-lg border min-h-0">
            <div className="px-3 py-2 border-b flex items-center justify-between">
              <span className="font-semibold text-sm">{stage.label}</span>
              <Badge variant="secondary">{ordersByStage[stage.key].length}</Badge>
            </div>
            <Droppable droppableId={stage.key}>
            {(dropProvided, dropSnapshot) => (
            <div
              ref={dropProvided.innerRef}
              {...dropProvided.droppableProps}
              className={`p-2 space-y-2 overflow-y-auto flex-1 rounded-b-lg ${dropSnapshot.isDraggingOver ? 'bg-purple-50 ring-2 ring-inset ring-purple-200' : ''}`}
            >
              {ordersByStage[stage.key].map((order, orderIndex) => {
                const total = Number(order.total_amount) || 0;
                const paid = getPaidAmount(order);
                const payment = getPaymentStatus(order);
                const items = order.order_items || [];
                const margin = total - sumCosts(costsByOrder[order.id]);
                return (
                  <Draggable key={order.id} draggableId={order.id} index={orderIndex} isDragDisabled={!can('change_status')}>
                  {(dragProvided, dragSnapshot) => (
                  <div ref={dragProvided.innerRef} {...dragProvided.draggableProps} {...dragProvided.dragHandleProps}>
                  {stage.key === 'selesai' ? (
                    // Kartu minimalis untuk order yang sudah selesai (seperti kolom Done di Orderan)
                    <div
                      className={`bg-white border rounded-lg p-3 cursor-pointer hover:border-purple-300 ${dragSnapshot.isDragging ? 'shadow-lg ring-2 ring-purple-300' : ''}`}
                      onClick={() => can('edit_order') && setModalOrder(order)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{order.customer_name || '-'}</p>
                          <p className="text-[11px] text-purple-700">
                            {order.order_number}
                            {payment.label !== 'Lunas' && <span className="ml-1 text-red-600">· Belum lunas</span>}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0" onClick={e => e.stopPropagation()}>
                          {can('edit_order') && (
                            <Button variant="ghost" size="icon" className="h-6 w-6" title="Edit order" aria-label="Edit order"
                              onClick={() => setModalOrder(order)}>
                              <Pencil className="w-3 h-3" />
                            </Button>
                          )}
                          {can('change_status') && (
                            <Button variant="outline" size="sm" className="h-6 px-2 text-xs hover:bg-green-100"
                              onClick={() => handleFinish(order)}>
                              Selesai
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                  <Card
                    className={`cursor-pointer hover:border-purple-300 transition-colors ${isOverdue(order) ? 'border-red-300' : ''} ${dragSnapshot.isDragging ? 'shadow-lg ring-2 ring-purple-300' : ''}`}
                    onClick={() => can('edit_order') && setModalOrder(order)}
                  >
                    <CardContent className="p-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs text-purple-700 font-semibold">{order.order_number}</p>
                          <p className="font-semibold text-sm truncate">{order.customer_name || '-'}</p>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium whitespace-nowrap ${payment.className}`}>{payment.label}</span>
                      </div>
                      <p className="text-xs text-gray-600 truncate">
                        {items[0]?.item_name || '-'}{items.length > 1 ? ` +${items.length - 1} item` : ''}
                      </p>
                      {order.lokasi_pemasangan && (
                        <p className="text-xs text-gray-500 truncate flex items-center gap-1"><MapPin className="w-3 h-3" />{order.lokasi_pemasangan}</p>
                      )}
                      <p className={`text-xs flex items-center gap-1 ${isOverdue(order) ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                        <CalendarClock className="w-3 h-3" /> {formatDate(order.estimasi)}
                      </p>
                      <div className="text-xs flex justify-between">
                        <span className="text-gray-500">Total</span>
                        <span className="font-semibold">{formatRupiah(total)}</span>
                      </div>
                      {paid > 0 && paid < total && (
                        <div className="text-xs flex justify-between">
                          <span className="text-gray-500">Sisa</span>
                          <span className="text-red-600">{formatRupiah(total - paid)}</span>
                        </div>
                      )}
                      {canViewCost && costsByOrder[order.id]?.length > 0 && (
                        <div className="text-xs flex justify-between">
                          <span className="text-gray-500">Margin</span>
                          <span className={margin < 0 ? 'text-red-600 font-semibold' : 'text-green-700 font-semibold'}>{formatRupiah(margin)}</span>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1 border-t" onClick={e => e.stopPropagation()}>
                        <div className="flex gap-0.5">
                          {can('change_status') && (
                            <>
                              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={stageIndex === 0}
                                onClick={() => moveStage(order, -1)} title="Tahap sebelumnya" aria-label="Tahap sebelumnya">
                                <ChevronLeft className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7" disabled={stageIndex === ADV_STAGES.length - 1}
                                onClick={() => moveStage(order, 1)} title="Tahap berikutnya" aria-label="Tahap berikutnya">
                                <ChevronRight className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                        <div className="flex gap-0.5">
                          {paid < total && can('edit_order') && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-green-700" title="Bayar" aria-label="Bayar"
                              onClick={() => handleOpenPayment(order)}>
                              <Receipt className="w-4 h-4" />
                            </Button>
                          )}
                          {can('print_spk') && (
                            <Button variant="ghost" size="sm" className="h-7 px-1.5 text-xs" title="Cetak SPK"
                              onClick={() => setPrintState({ type: 'spk', ...buildAdvSpkPrint(order) })}>
                              SPK
                            </Button>
                          )}
                          {can('print_nota') && (
                            <Button variant="ghost" size="icon" className="h-7 w-7" title="Cetak Nota" aria-label="Cetak Nota"
                              onClick={() => setPrintState({ type: 'nota', ...buildAdvNotaPrint(order) })}>
                              <Printer className="w-4 h-4" />
                            </Button>
                          )}
                          {can('delete_order') && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-600" title="Hapus" aria-label="Hapus"
                              onClick={() => setDeleteTarget(order)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  )}
                  </div>
                  )}
                  </Draggable>
                );
              })}
              {dropProvided.placeholder}
              {ordersByStage[stage.key].length === 0 && !dropSnapshot.isDraggingOver && (
                <p className="text-xs text-gray-400 text-center py-4">Tidak ada proyek</p>
              )}
            </div>
            )}
            </Droppable>
          </div>
        ))}
      </div>
      </DragDropContext>

      <AdvertisingOrderModal
        open={modalOrder !== undefined}
        onClose={() => setModalOrder(undefined)}
        editingOrder={modalOrder ?? null}
        paymentTypes={paymentTypes as PaymentTypeOption[]}
        employees={employees}
        canViewCost={canViewCost}
        onSaved={() => refetch()}
      />

      <BayarTagihanModal
        isOpen={payOrderNumber !== null}
        activeShiftId={activeShift?.id || ''}
        initialSearchQuery={payOrderNumber || undefined}
        onClose={() => {
          setPayOrderNumber(null);
          refetch();
        }}
        onPaymentComplete={() => refetch()}
      />

      {printState && (
        <PrintOverlay
          isOpen
          onClose={() => setPrintState(null)}
          onPrint={() => setPrintState(null)}
          title={printState.type === 'spk' ? 'Cetak SPK Advertising' : 'Cetak Nota Advertising'}
          printType={printState.type}
          orderData={printState.orderData}
          orderList={printState.orderList}
        />
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus order {deleteTarget?.order_number}?</AlertDialogTitle>
            <AlertDialogDescription>
              Order, item pekerjaan, dan rincian biayanya akan dihapus. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">Hapus</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Advertising;
