import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useOrders } from '@/hooks/useOrders';
import { useShift } from '@/hooks/useShift';
import { findOrCreateCustomerByName } from '@/hooks/useCustomers';
import { COST_CATEGORIES, OrderCost, sumCosts, useOrderCosts } from '@/hooks/useOrderCosts';
import { generateAdvOrderNumber } from '@/services/orderService';
import { formatCurrencyInput, parseCurrencyInput } from '@/utils/formatters';
import CustomerAutocomplete from '@/components/order/CustomerAutocomplete';
import ProductSelectionModal from '@/components/order/ProductSelectionModal';
import { useProducts, Product } from '@/hooks/useProducts';
import { ADV_SATUAN_OPTIONS, AdvOrder, calculateAdvTotals, formatRupiah, toDateInputValue, todayDateInput } from './advertisingUtils';

interface PaymentTypeOption {
  id: string;
  payment_method: string;
  type?: string;
}

interface EmployeeOption {
  id: string;
  nama: string;
}

interface AdvItemForm {
  key: string;
  // Produk dari Master Data; nama produk dipakai sebagai nama item agar laporan/dashboard
  // mengelompokkan per produk, bukan per teks bebas
  produkKode: string;
  nama: string;
  spesifikasi: string;
  panjang: string;
  lebar: string;
  satuan: string;
  qty: string;
  hargaSatuan: string;
  subTotal: string;
  // true = subtotal diisi manual (mis. pekerjaan per m² dengan luas desimal), tidak dihitung qty × harga
  subTotalManual: boolean;
}

interface AdvertisingOrderModalProps {
  open: boolean;
  onClose: () => void;
  editingOrder: AdvOrder | null;
  paymentTypes: PaymentTypeOption[];
  employees: EmployeeOption[];
  canViewCost: boolean;
  onSaved?: () => void;
}

const newKey = () => Math.random().toString(36).slice(2);

const emptyItem = (): AdvItemForm => ({
  key: newKey(), produkKode: '', nama: '', spesifikasi: '', panjang: '', lebar: '', satuan: 'unit',
  qty: '1', hargaSatuan: '', subTotal: '', subTotalManual: false,
});

const itemSubTotal = (item: AdvItemForm) =>
  item.subTotalManual
    ? parseCurrencyInput(item.subTotal || '0')
    : (parseInt(item.qty) || 0) * parseCurrencyInput(item.hargaSatuan || '0');

/**
 * Form order divisi Advertising: item pekerjaan & harga diisi manual (tanpa daftar produk,
 * lebar bahan, atau pembulatan), DP opsional, dan rincian biaya internal untuk margin.
 */
export const AdvertisingOrderModal: React.FC<AdvertisingOrderModalProps> = ({
  open, onClose, editingOrder, paymentTypes, employees, canViewCost, onSaved,
}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { createOrder, updateOrder } = useOrders();
  // Kolom khusus advertising (divisi, adv_stage, satuan, ...) belum ada di tipe Supabase lama
  type OrderPayload = Parameters<typeof createOrder>[0]['orderData'];
  type OrderItemsPayload = Parameters<typeof createOrder>[0]['items'];
  const { fetchActiveShift } = useShift();
  const { costsByOrder, saveCosts } = useOrderCosts();
  const { data: products = [] } = useProducts();
  const [productPickerFor, setProductPickerFor] = useState<string | null>(null); // key item yang sedang memilih produk
  const customerInputRef = useRef<HTMLInputElement>(null);

  const [orderNumber, setOrderNumber] = useState('');
  const [customer, setCustomer] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [tanggal, setTanggal] = useState(todayDateInput());
  const [deadline, setDeadline] = useState('');
  const [lokasi, setLokasi] = useState('');
  const [desainerId, setDesainerId] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<AdvItemForm[]>([emptyItem()]);
  const [jasaDesain, setJasaDesain] = useState('');
  const [biayaLain, setBiayaLain] = useState('');
  const [discount, setDiscount] = useState('');
  const [taxChecked, setTaxChecked] = useState(false);
  const [ppn, setPpn] = useState('11');
  const [dpAmount, setDpAmount] = useState('');
  const [dpMethod, setDpMethod] = useState('');
  const [costs, setCosts] = useState<OrderCost[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const isEdit = !!editingOrder;
  // DP hanya bisa diisi di form selama belum ada pembayaran; setelah itu lewat tombol Bayar
  const hasPayment = isEdit && ((Number(editingOrder.down_payment) || 0) + (Number(editingOrder.pelunasan) || 0)) > 0;

  // Isi form saat dibuka
  useEffect(() => {
    if (!open) return;
    if (editingOrder) {
      setOrderNumber(editingOrder.order_number || '');
      setCustomer(editingOrder.customer_name || '');
      setCustomerId(editingOrder.customer_id || '');
      setTanggal(toDateInputValue(editingOrder.tanggal) || todayDateInput());
      setDeadline(toDateInputValue(editingOrder.estimasi));
      setLokasi(editingOrder.lokasi_pemasangan || '');
      setDesainerId(editingOrder.desainer_id || '');
      setNotes(editingOrder.notes || '');
      const orderItems = editingOrder.order_items || [];
      setItems(orderItems.length > 0 ? orderItems.map(oi => {
        const qty = Number(oi.quantity) || 0;
        const sub = Number(oi.sub_total) || 0;
        const unit = Number(oi.unit_price) || 0;
        const product = products.find(p => p.nama === oi.item_name);
        return {
          key: newKey(),
          produkKode: product?.kode || '',
          nama: oi.item_name || '',
          spesifikasi: oi.description || '',
          panjang: oi.panjang != null ? String(Number(oi.panjang)) : '',
          lebar: oi.lebar != null ? String(Number(oi.lebar)) : '',
          satuan: oi.satuan || 'unit',
          qty: String(qty),
          hargaSatuan: unit ? formatCurrencyInput(unit) : '',
          subTotal: formatCurrencyInput(sub),
          subTotalManual: Math.round(qty * unit) !== Math.round(sub),
        };
      }) : [emptyItem()]);
      setJasaDesain(Number(editingOrder.jasa_desain) ? formatCurrencyInput(Number(editingOrder.jasa_desain)) : '');
      setBiayaLain(Number(editingOrder.biaya_lain) ? formatCurrencyInput(Number(editingOrder.biaya_lain)) : '');
      setDiscount(Number(editingOrder.discount) ? String(Number(editingOrder.discount)) : '');
      setTaxChecked(!!editingOrder.tax_checked);
      setPpn(editingOrder.ppn ? String(Number(editingOrder.ppn)) : '11');
      setDpAmount(Number(editingOrder.down_payment) ? formatCurrencyInput(Number(editingOrder.down_payment)) : '');
      setDpMethod(editingOrder.dp_payment_type || editingOrder.payment_type || '');
      setCosts((costsByOrder[editingOrder.id] || []).map(c => ({ ...c })));
    } else {
      setOrderNumber('');
      generateAdvOrderNumber().then(setOrderNumber).catch(() => setOrderNumber(''));
      setCustomer('');
      setCustomerId('');
      setTanggal(todayDateInput());
      setDeadline('');
      setLokasi('');
      setDesainerId('');
      setNotes('');
      setItems([emptyItem()]);
      setJasaDesain('');
      setBiayaLain('');
      setDiscount('');
      setTaxChecked(false);
      setPpn('11');
      setDpAmount('');
      setDpMethod(paymentTypes.find(pt => pt.type === 'Tunai')?.id || '');
      setCosts([]);
      setTimeout(() => customerInputRef.current?.focus(), 0);
    }
    // costsByOrder sengaja tidak jadi dependency agar refetch tidak menimpa isian yang sedang diedit
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingOrder]);

  // Produk bisa selesai dimuat setelah form edit terbuka: cocokkan ulang item lama ke produknya
  useEffect(() => {
    if (!open || products.length === 0) return;
    setItems(prev => {
      const needsLink = prev.some(it => !it.produkKode && it.nama && products.some(p => p.nama === it.nama));
      if (!needsLink) return prev;
      return prev.map(it => {
        if (it.produkKode || !it.nama) return it;
        const product = products.find(p => p.nama === it.nama);
        return product ? { ...it, produkKode: product.kode } : it;
      });
    });
  }, [open, products]);

  const totals = useMemo(() => calculateAdvTotals({
    itemSubTotals: items.map(itemSubTotal),
    jasaDesain: parseCurrencyInput(jasaDesain || '0'),
    biayaLain: parseCurrencyInput(biayaLain || '0'),
    discountPercent: Number(discount) || 0,
    taxChecked,
    ppnPercent: Number(ppn) || 0,
  }), [items, jasaDesain, biayaLain, discount, taxChecked, ppn]);

  const totalCost = sumCosts(costs);
  const margin = totals.total - totalCost;
  const marginPercent = totals.total > 0 ? (margin / totals.total) * 100 : 0;
  const dp = parseCurrencyInput(dpAmount || '0');

  const updateItem = (key: string, patch: Partial<AdvItemForm>) =>
    setItems(prev => prev.map(it => (it.key === key ? { ...it, ...patch } : it)));

  const updateCost = (index: number, patch: Partial<OrderCost>) =>
    setCosts(prev => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  const handleSave = async () => {
    const filledItems = items.filter(it => it.nama.trim() || it.produkKode);
    if (!customer.trim()) {
      toast({ title: 'Gagal', description: 'Nama customer wajib diisi.', variant: 'destructive' });
      return;
    }
    if (!tanggal) {
      toast({ title: 'Gagal', description: 'Tanggal order wajib diisi.', variant: 'destructive' });
      return;
    }
    if (filledItems.length === 0) {
      toast({ title: 'Gagal', description: 'Tambahkan minimal satu item pekerjaan.', variant: 'destructive' });
      return;
    }
    if (filledItems.some(it => !it.produkKode)) {
      toast({ title: 'Gagal', description: 'Setiap item pekerjaan harus dipilih dari produk Master Data.', variant: 'destructive' });
      return;
    }
    if (filledItems.some(it => !(itemSubTotal(it) > 0))) {
      toast({ title: 'Gagal', description: 'Setiap item pekerjaan harus punya harga/subtotal.', variant: 'destructive' });
      return;
    }
    if (filledItems.some(it => !((parseInt(it.qty) || 0) > 0))) {
      toast({ title: 'Gagal', description: 'Qty item harus bilangan bulat lebih dari 0. Untuk luasan desimal, isi subtotal manual.', variant: 'destructive' });
      return;
    }
    if (!hasPayment && dp > 0) {
      if (dp > totals.total) {
        toast({ title: 'Gagal', description: 'DP tidak boleh melebihi total.', variant: 'destructive' });
        return;
      }
      if (!dpMethod) {
        toast({ title: 'Gagal', description: 'Pilih metode pembayaran DP.', variant: 'destructive' });
        return;
      }
    }

    setIsSaving(true);
    try {
      let resolvedCustomerId: string | null = customerId || null;
      if (!resolvedCustomerId) {
        try {
          const result = await findOrCreateCustomerByName(customer);
          resolvedCustomerId = result?.id || null;
          if (result?.created) queryClient.invalidateQueries({ queryKey: ['customers'] });
        } catch (error) {
          console.error('Gagal menyimpan customer baru otomatis:', error);
        }
      }

      const orderData: Record<string, unknown> = {
        divisi: 'advertising',
        customer_id: resolvedCustomerId,
        customer_name: customer.trim(),
        tanggal,
        estimasi: deadline || null,
        lokasi_pemasangan: lokasi.trim() || null,
        desainer_id: desainerId || null,
        notes: notes.trim(),
        jasa_desain: parseCurrencyInput(jasaDesain || '0'),
        biaya_lain: parseCurrencyInput(biayaLain || '0'),
        sub_total: totals.itemsTotal,
        discount: Number(discount) || 0,
        discount_type: 'percent',
        ppn: taxChecked ? (Number(ppn) || 0) : null,
        tax_checked: taxChecked,
        total_amount: totals.total,
      };

      // DP baru (order baru, atau order lama yang belum ada pembayaran)
      if (!hasPayment && dp > 0) {
        const shift = await fetchActiveShift();
        Object.assign(orderData, {
          down_payment: dp,
          payment_type: dpMethod,
          dp_payment_type: dpMethod,
          dp_payment_date: new Date().toISOString(),
          dp_shift_id: shift?.id || null,
          shift_id: shift?.id || null,
        });
      }

      const orderItems = filledItems.map(it => ({
        item_name: it.nama.trim(),
        description: it.spesifikasi.trim() || null,
        panjang: it.panjang ? parseFloat(it.panjang.replace(',', '.')) || null : null,
        lebar: it.lebar ? parseFloat(it.lebar.replace(',', '.')) || null : null,
        satuan: it.satuan || null,
        quantity: parseInt(it.qty) || 1,
        unit_price: parseCurrencyInput(it.hargaSatuan || '0'),
        sub_total: itemSubTotal(it),
        bahan: null,
        finishing: null,
      }));

      let orderId: string;
      if (isEdit) {
        await updateOrder({ orderId: editingOrder.id, orderData: orderData as unknown as OrderPayload, items: orderItems as unknown as OrderItemsPayload });
        orderId = editingOrder.id;
      } else {
        const created = await createOrder({
          orderData: {
            ...orderData,
            order_number: orderNumber || await generateAdvOrderNumber(),
            adv_stage: 'survei',
            waktu: new Date().toTimeString().slice(0, 5),
          } as unknown as OrderPayload,
          items: orderItems as unknown as OrderItemsPayload,
        }) as { id: string };
        orderId = created.id;
      }

      if (canViewCost) {
        await saveCosts(orderId, costs);
      }

      toast({ title: 'Tersimpan', description: `Order ${orderNumber} berhasil disimpan.` });
      onSaved?.();
      onClose();
    } catch (error) {
      console.error('Gagal menyimpan order advertising:', error);
      toast({
        title: 'Gagal',
        description: `Order gagal disimpan. ${error instanceof Error ? error.message : ''}`,
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !isSaving) onClose(); }}>
      <DialogContent
        className="max-w-6xl h-[92vh] p-0 flex flex-col"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="px-4 py-3 border-b flex-shrink-0">
          <DialogTitle className="text-lg font-bold">
            {isEdit ? 'Edit' : 'Order Baru'} Advertising {orderNumber && <span className="text-purple-700">{orderNumber}</span>}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-6">
            {/* Info proyek */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CustomerAutocomplete
                customer={customer}
                customerId={customerId}
                onFieldChange={(field, value) => (field === 'customer' ? setCustomer(value) : setCustomerId(value))}
                isEditMode={isEdit}
                inputRef={customerInputRef}
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="adv-tanggal" className="text-sm">Tanggal Order</Label>
                  <Input id="adv-tanggal" type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} className="mt-1 h-8" />
                </div>
                <div>
                  <Label htmlFor="adv-deadline" className="text-sm">Deadline</Label>
                  <Input id="adv-deadline" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} className="mt-1 h-8" />
                </div>
              </div>
              <div>
                <Label htmlFor="adv-lokasi" className="text-sm">Lokasi Pemasangan</Label>
                <Input id="adv-lokasi" value={lokasi} onChange={e => setLokasi(e.target.value)} placeholder="Alamat / titik pemasangan" className="mt-1 h-8" />
              </div>
              <div>
                <Label className="text-sm">PIC / Desainer</Label>
                <Select value={desainerId || 'none'} onValueChange={v => setDesainerId(v === 'none' ? '' : v)}>
                  <SelectTrigger className="mt-1 h-8"><SelectValue placeholder="Pilih desainer" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">- Belum ditentukan -</SelectItem>
                    {employees.map(emp => <SelectItem key={emp.id} value={emp.id}>{emp.nama}</SelectItem>)}
                    {/* Desainer lama yang kini tidak aktif tetap tampil agar pilihan di order tidak hilang */}
                    {desainerId && !employees.some(emp => emp.id === desainerId) && editingOrder?.desainer?.id === desainerId && (
                      <SelectItem value={desainerId}>{editingOrder.desainer.nama}</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            </section>

            {/* Item pekerjaan */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Item Pekerjaan</h3>
                <Button type="button" size="sm" variant="outline" onClick={() => setItems(prev => [...prev, emptyItem()])}>
                  <Plus className="w-4 h-4 mr-1" /> Tambah Item
                </Button>
              </div>
              {items.map((item, index) => (
                <div key={item.key} className="border rounded-lg p-3 space-y-2 bg-gray-50/50">
                  <div className="flex gap-2 items-start">
                    <span className="text-sm text-gray-500 pt-2 w-6">{index + 1}.</span>
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div>
                        <Button
                          type="button"
                          variant="outline"
                          aria-label="Pilih produk"
                          className={`h-8 w-full justify-start font-normal truncate ${item.produkKode ? '' : 'text-gray-500'}`}
                          onClick={() => setProductPickerFor(item.key)}
                        >
                          {item.produkKode ? item.nama : 'Pilih produk dari Master Data...'}
                        </Button>
                        {!item.produkKode && item.nama && (
                          <p className="text-xs text-amber-700 mt-0.5">"{item.nama}" belum ada di Master Data — pilih produknya.</p>
                        )}
                      </div>
                      <div className="grid grid-cols-[1fr_1fr_1fr] gap-2">
                        <Input aria-label="Panjang" placeholder="P (cm)" value={item.panjang} onChange={e => updateItem(item.key, { panjang: e.target.value })} className="h-8" />
                        <Input aria-label="Lebar" placeholder="L (cm)" value={item.lebar} onChange={e => updateItem(item.key, { lebar: e.target.value })} className="h-8" />
                        <Select value={item.satuan} onValueChange={v => updateItem(item.key, { satuan: v })}>
                          <SelectTrigger className="h-8" aria-label="Satuan"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ADV_SATUAN_OPTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <Button
                      type="button" variant="ghost" size="icon" className="h-8 w-8 text-red-600"
                      onClick={() => setItems(prev => (prev.length > 1 ? prev.filter(it => it.key !== item.key) : [emptyItem()]))}
                      aria-label="Hapus item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                  <div className="pl-8 pr-10 space-y-2">
                    <Textarea
                      aria-label="Spesifikasi"
                      placeholder="Spesifikasi: bahan, rangka, lampu, finishing, dll."
                      value={item.spesifikasi}
                      onChange={e => updateItem(item.key, { spesifikasi: e.target.value })}
                      className="min-h-[56px] text-sm"
                    />
                    <div className="grid grid-cols-[80px_1fr_1fr] gap-2 items-center">
                      <Input
                        aria-label="Qty" placeholder="Qty" inputMode="numeric"
                        value={item.qty}
                        onChange={e => updateItem(item.key, { qty: e.target.value.replace(/[^0-9]/g, '') })}
                        className="h-8"
                      />
                      <Input
                        aria-label="Harga satuan" placeholder="Harga satuan"
                        value={item.hargaSatuan}
                        disabled={item.subTotalManual}
                        onChange={e => updateItem(item.key, { hargaSatuan: formatCurrencyInput(parseCurrencyInput(e.target.value)) })}
                        className="h-8"
                      />
                      <div className="flex items-center gap-2">
                        {item.subTotalManual ? (
                          <Input
                            aria-label="Subtotal manual" placeholder="Subtotal"
                            value={item.subTotal}
                            onChange={e => updateItem(item.key, { subTotal: formatCurrencyInput(parseCurrencyInput(e.target.value)) })}
                            className="h-8"
                          />
                        ) : (
                          <span className="text-sm font-semibold flex-1 text-right">{formatRupiah(itemSubTotal(item))}</span>
                        )}
                        <label className="flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap cursor-pointer">
                          <Checkbox
                            checked={item.subTotalManual}
                            onCheckedChange={(checked) => updateItem(item.key, {
                              subTotalManual: !!checked,
                              subTotal: checked ? formatCurrencyInput(itemSubTotal(item)) : item.subTotal,
                            })}
                          />
                          Subtotal manual
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Biaya, diskon, pajak, DP */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="adv-jasa" className="text-sm">Jasa Desain</Label>
                    <Input id="adv-jasa" value={jasaDesain} onChange={e => setJasaDesain(formatCurrencyInput(parseCurrencyInput(e.target.value)))} placeholder="0" className="mt-1 h-8" />
                  </div>
                  <div>
                    <Label htmlFor="adv-biaya" className="text-sm">Biaya Lain</Label>
                    <Input id="adv-biaya" value={biayaLain} onChange={e => setBiayaLain(formatCurrencyInput(parseCurrencyInput(e.target.value)))} placeholder="0" className="mt-1 h-8" />
                  </div>
                  <div>
                    <Label htmlFor="adv-diskon" className="text-sm">Diskon (%)</Label>
                    <Input id="adv-diskon" type="number" min={0} max={100} value={discount} onChange={e => setDiscount(e.target.value)} placeholder="0" className="mt-1 h-8" />
                  </div>
                  <div>
                    <Label className="text-sm flex items-center gap-2">
                      <Checkbox checked={taxChecked} onCheckedChange={c => setTaxChecked(!!c)} /> PPN (%)
                    </Label>
                    <Input type="number" min={0} value={ppn} disabled={!taxChecked} onChange={e => setPpn(e.target.value)} className="mt-1 h-8" aria-label="Persen PPN" />
                  </div>
                </div>

                <div className="border-t pt-3">
                  <p className="text-sm font-semibold mb-2">Uang Muka (DP)</p>
                  {hasPayment ? (
                    <p className="text-sm text-gray-600">
                      Sudah ada pembayaran {formatRupiah((Number(editingOrder.down_payment) || 0) + (Number(editingOrder.pelunasan) || 0))}.
                      Pembayaran berikutnya lewat tombol <b>Bayar</b> di kartu proyek.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-3">
                      <Input aria-label="Nominal DP" value={dpAmount} onChange={e => setDpAmount(formatCurrencyInput(parseCurrencyInput(e.target.value)))} placeholder="0 (opsional)" className="h-8" />
                      <Select value={dpMethod} onValueChange={setDpMethod}>
                        <SelectTrigger className="h-8" aria-label="Metode DP"><SelectValue placeholder="Metode DP" /></SelectTrigger>
                        <SelectContent>
                          {paymentTypes.map(pt => <SelectItem key={pt.id} value={pt.id}>{pt.payment_method}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="adv-notes" className="text-sm">Catatan</Label>
                  <Textarea id="adv-notes" value={notes} onChange={e => setNotes(e.target.value)} className="mt-1 min-h-[56px] text-sm" />
                </div>
              </div>

              {/* Ringkasan */}
              <div className="space-y-3">
                <div className="border rounded-lg p-3 space-y-1 text-sm">
                  <div className="flex justify-between"><span>Subtotal item</span><span>{formatRupiah(totals.itemsTotal)}</span></div>
                  {totals.extras > 0 && <div className="flex justify-between"><span>Jasa desain + biaya lain</span><span>{formatRupiah(totals.extras)}</span></div>}
                  {totals.discountAmount > 0 && <div className="flex justify-between"><span>Diskon</span><span>- {formatRupiah(totals.discountAmount)}</span></div>}
                  {totals.taxAmount > 0 && <div className="flex justify-between"><span>PPN</span><span>{formatRupiah(totals.taxAmount)}</span></div>}
                  <div className="flex justify-between font-bold text-base border-t pt-1"><span>Total</span><span>{formatRupiah(totals.total)}</span></div>
                  {!hasPayment && dp > 0 && (
                    <div className="flex justify-between text-gray-600"><span>Sisa setelah DP</span><span>{formatRupiah(Math.max(0, totals.total - dp))}</span></div>
                  )}
                </div>

                {/* Rincian biaya internal */}
                {canViewCost && (
                  <div className="border rounded-lg p-3 space-y-2 border-amber-200 bg-amber-50/40">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">Rincian Biaya (internal)</p>
                      <Button type="button" size="sm" variant="outline" className="h-7"
                        onClick={() => setCosts(prev => [...prev, { kategori: COST_CATEGORIES[0], keterangan: '', jumlah: 0 }])}>
                        <Plus className="w-3 h-3 mr-1" /> Biaya
                      </Button>
                    </div>
                    {costs.length === 0 && <p className="text-xs text-gray-500">Belum ada rincian biaya. Tidak tercetak di dokumen customer.</p>}
                    {costs.map((cost, i) => (
                      <div key={i} className="grid grid-cols-[130px_1fr_110px_28px] gap-2 items-center">
                        <Select value={cost.kategori} onValueChange={v => updateCost(i, { kategori: v })}>
                          <SelectTrigger className="h-8 text-xs" aria-label="Kategori biaya"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {COST_CATEGORIES.map(k => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <Input aria-label="Keterangan biaya" placeholder="Keterangan" value={cost.keterangan || ''} onChange={e => updateCost(i, { keterangan: e.target.value })} className="h-8 text-xs" />
                        <Input aria-label="Jumlah biaya" placeholder="0" value={cost.jumlah ? formatCurrencyInput(cost.jumlah) : ''} onChange={e => updateCost(i, { jumlah: parseCurrencyInput(e.target.value) })} className="h-8 text-xs" />
                        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-red-600" aria-label="Hapus biaya"
                          onClick={() => setCosts(prev => prev.filter((_, idx) => idx !== i))}>
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    ))}
                    <div className="border-t pt-2 text-sm space-y-1">
                      <div className="flex justify-between"><span>Total HPP</span><span>{formatRupiah(totalCost)}</span></div>
                      <div className={`flex justify-between font-bold ${margin < 0 ? 'text-red-600' : 'text-green-700'}`}>
                        <span>Margin</span>
                        <span>{formatRupiah(margin)} ({marginPercent.toFixed(1)}%)</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </ScrollArea>

        <ProductSelectionModal
          open={productPickerFor !== null}
          onClose={() => setProductPickerFor(null)}
          title="Pilih Produk"
          filterType="all"
          onSelectProduct={(product: Product) => {
            if (!productPickerFor) return;
            const current = items.find(it => it.key === productPickerFor);
            updateItem(productPickerFor, {
              produkKode: product.kode,
              nama: product.nama,
              // Harga tetap manual; harga jual master hanya jadi isian awal bila harga masih kosong/0
              ...(current && !(parseCurrencyInput(current.hargaSatuan || '0') > 0) && Number(product.harga_jual) > 0
                ? { hargaSatuan: formatCurrencyInput(Number(product.harga_jual)) }
                : {}),
            });
            setProductPickerFor(null);
          }}
        />

        <div className="border-t px-4 py-3 flex justify-end gap-2 flex-shrink-0">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>Batal</Button>
          <Button type="button" onClick={handleSave} disabled={isSaving} className="bg-purple-600 hover:bg-purple-700 text-white">
            {isSaving && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
            Simpan Order
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
