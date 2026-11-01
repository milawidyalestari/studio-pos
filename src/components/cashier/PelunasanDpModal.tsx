import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, PackageSearch, RefreshCw, ArrowLeft, Receipt } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCurrency, parseCurrencyInput, formatCurrencyInput } from '@/utils/formatters';
import { useToast } from '@/hooks/use-toast';
import { useTransactionMaster } from '@/hooks/useTransactionMaster';
import { cashierTransactionElectronService } from '@/services/cashierTransactionElectronService';
import { CashierTransaction } from '@/types/cashierTransaction';

interface PaymentTypeOption {
    id: string;
    payment_method: string;
    type?: string;
}

export interface PelunasanDpResult {
    printData: Record<string, unknown>; // data untuk PrintOverlay (nota kasir tahap pelunasan)
    printNota: boolean;
    isTunai: boolean;
    change: number;
}

interface PelunasanDpModalProps {
    isOpen: boolean;
    onClose: () => void;
    paymentTypes: PaymentTypeOption[];
    activeShiftId: string | null;
    cashierName: string;
    createTransaction: ReturnType<typeof useTransactionMaster>['createTransaction'];
    onComplete: (result: PelunasanDpResult) => void;
}

const formatDate = (value?: string) =>
    value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-';

/**
 * Overlay pelunasan untuk transaksi kasir yang dibayar DP (uang muka).
 * Pelunasan disimpan sebagai baris cashier_transaction baru (payment_stage = 'pelunasan')
 * dengan metode bayar sendiri, lalu baris DP ditandai lunas (sisa_tagihan = 0).
 */
export const PelunasanDpModal: React.FC<PelunasanDpModalProps> = ({
    isOpen,
    onClose,
    paymentTypes,
    activeShiftId,
    cashierName,
    createTransaction,
    onComplete,
}) => {
    const [dpTransactions, setDpTransactions] = useState<CashierTransaction[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selected, setSelected] = useState<CashierTransaction | null>(null);

    const [paymentMethod, setPaymentMethod] = useState('');
    const [cashReceived, setCashReceived] = useState('');
    const [printNota, setPrintNota] = useState(true);
    const [isProcessing, setIsProcessing] = useState(false);
    const isSavingRef = useRef(false);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const { toast } = useToast();

    const loadDpTransactions = async () => {
        setIsLoading(true);
        try {
            setDpTransactions(await cashierTransactionElectronService.getOutstandingDpTransactions());
        } finally {
            setIsLoading(false);
        }
    };

    // Reset state & muat ulang daftar setiap kali overlay dibuka
    useEffect(() => {
        if (!isOpen) return;
        setSearchQuery('');
        setSelected(null);
        setCashReceived('');
        setPrintNota(true);
        loadDpTransactions();
        setTimeout(() => searchInputRef.current?.focus(), 100);
    }, [isOpen]);

    // Default metode bayar: Tunai
    useEffect(() => {
        if (!isOpen) return;
        const tunai = paymentTypes.find(pt => pt.type === 'Tunai');
        setPaymentMethod(tunai?.id || paymentTypes[0]?.id || '');
    }, [isOpen, paymentTypes]);

    const filteredTransactions = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        if (!query) return dpTransactions;
        return dpTransactions.filter(tx =>
            (tx.transaction_code || '').toLowerCase().includes(query) ||
            (tx.customer_name || '').toLowerCase().includes(query)
        );
    }, [dpTransactions, searchQuery]);

    const selectedPaymentType = paymentTypes.find(pt => pt.id === paymentMethod);
    const isTunai = selectedPaymentType?.type === 'Tunai';
    const remaining = selected ? Number(selected.sisa_tagihan) || 0 : 0;
    const received = isTunai ? parseCurrencyInput(cashReceived || '0') : remaining;
    const change = received - remaining;

    const handleSelect = (tx: CashierTransaction) => {
        setSelected(tx);
        setCashReceived('');
    };

    const handleProcessPelunasan = async () => {
        if (!selected || isSavingRef.current) return;

        if (!activeShiftId) {
            toast({ title: 'Gagal', description: 'Buka shift terlebih dahulu.', variant: 'destructive' });
            return;
        }
        if (!selectedPaymentType) {
            toast({ title: 'Gagal', description: 'Pilih metode pembayaran pelunasan.', variant: 'destructive' });
            return;
        }
        if (isTunai && received < remaining) {
            toast({ title: 'Gagal', description: `Uang diterima kurang: ${formatCurrency(remaining - received)}`, variant: 'destructive' });
            return;
        }

        isSavingRef.current = true;
        setIsProcessing(true);
        const dpCode = selected.transaction_code;
        const customerName = selected.customer_name || 'Guest';
        const totalTagihan = Number(selected.total_tagihan) || (Number(selected.sub_total) + remaining);
        const paymentMethodName = selectedPaymentType.payment_method;

        try {
            // Cegah pelunasan ganda (mis. sudah dilunasi dari komputer lain)
            const existing = await cashierTransactionElectronService.getPelunasanForDp(dpCode);
            if (existing.length > 0) {
                await cashierTransactionElectronService.updateCashierTransaction(selected.id, {
                    sisa_tagihan: 0,
                    ref_transaction_code: existing[0].transaction_code,
                });
                toast({ title: 'Sudah Lunas', description: `Transaksi ${dpCode} sudah dilunasi sebelumnya.`, variant: 'destructive' });
                setSelected(null);
                loadDpTransactions();
                return;
            }

            const master = await createTransaction({
                transaction_type: 'income',
                description: `Pelunasan Kasir: [${customerName}] DP ${dpCode}`,
                amount: remaining,
                currency: 'IDR',
                payment_method: paymentMethodName,
                transaction_date: new Date().toISOString().split('T')[0],
                status: 'completed',
                priority: 'normal',
                notes: JSON.stringify({
                    customer_name: customerName,
                    payment_stage: 'pelunasan',
                    dp_transaction_code: dpCode,
                    total: totalTagihan,
                    amount_paid: remaining,
                    payment_type: selectedPaymentType.type,
                    cash_received: received,
                    change: isTunai ? change : 0,
                    shift_id: activeShiftId,
                }),
            });
            if (!master) throw new Error('Gagal menyimpan transaksi utama');

            const pelunasan = await cashierTransactionElectronService.saveCashierTransaction({
                customer_name: customerName,
                // Produk sudah tercatat di baris DP; dikosongkan agar omzet produk tidak terhitung dua kali
                products: [],
                sub_total: Math.round(remaining),
                uang_diterima: Math.round(received),
                uang_kembalian: Math.round(isTunai ? change : 0),
                ppn: 0,
                discount: 0,
                payment_method: paymentMethodName,
                receipt_printed: printNota,
                shift_id: activeShiftId,
                payment_stage: 'pelunasan',
                total_tagihan: Math.round(totalTagihan),
                sisa_tagihan: 0,
                ref_transaction_code: dpCode,
            });
            if (!pelunasan?.transaction_code) throw new Error('Gagal menyimpan transaksi pelunasan');

            const updatedDp = await cashierTransactionElectronService.updateCashierTransaction(selected.id, {
                sisa_tagihan: 0,
                ref_transaction_code: pelunasan.transaction_code,
            });
            if (!updatedDp) {
                // Pelunasan sudah tercatat; pengecekan pelunasan ganda di atas tetap mencegah pembayaran dua kali
                console.error('Pelunasan tersimpan tetapi status DP gagal diperbarui:', dpCode);
            }

            const products = selected.products || [];
            const printData = {
                orderNumber: dpCode,
                transactionId: dpCode,
                pelunasanCode: pelunasan.transaction_code,
                customerName,
                paymentStage: 'pelunasan',
                totalAmount: totalTagihan,
                subtotal: products.reduce((sum, p) => sum + (Number(p.subtotal) || 0), 0) || totalTagihan,
                discount: Number(selected.discount) || 0,
                ppn: Number(selected.ppn) || 0,
                desain: 0,
                biayaLainnya: 0,
                downPayment: Number(selected.sub_total) || 0,
                pelunasan: remaining,
                amountPaidNow: remaining,
                remaining: 0,
                dpDate: formatDate(selected.created_at),
                dpPaymentMethod: selected.payment_method,
                paymentType: paymentMethod,
                paymentMethod: paymentMethodName,
                cashier: cashierName,
                cashReceived: received,
                taxChecked: (Number(selected.ppn) || 0) > 0,
                cartSnapshot: products.map(p => ({
                    nama: p.name,
                    qty: Number(p.quantity) || 0,
                    hargaJual: Number(p.price) || 0,
                    manualTotal: Number(p.subtotal) || 0,
                })),
            };

            onComplete({ printData, printNota, isTunai, change: isTunai ? change : 0 });
            onClose();
        } catch (error) {
            console.error('Error processing pelunasan DP:', error);
            toast({
                title: 'Gagal',
                description: `Pelunasan gagal disimpan. ${error instanceof Error ? error.message : ''}`,
                variant: 'destructive',
            });
        } finally {
            isSavingRef.current = false;
            setIsProcessing(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isProcessing) onClose(); }}>
            <DialogContent className="sm:max-w-[640px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Receipt className="w-5 h-5 text-purple-600" />
                        Pelunasan DP
                    </DialogTitle>
                    <DialogDescription>
                        Transaksi kasir yang dibayar DP dan masih memiliki sisa tagihan.
                    </DialogDescription>
                </DialogHeader>

                {!selected ? (
                    <div className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                ref={searchInputRef}
                                placeholder="Cari kode transaksi atau nama customer..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="flex-1"
                            />
                            <Button type="button" variant="outline" onClick={loadDpTransactions} disabled={isLoading} title="Muat ulang">
                                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                            </Button>
                        </div>

                        {isLoading ? (
                            <div className="flex justify-center p-6">
                                <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                            </div>
                        ) : filteredTransactions.length === 0 ? (
                            <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed rounded-lg bg-gray-50">
                                <PackageSearch className="w-8 h-8 text-gray-400 mb-2" />
                                <p className="text-gray-600 font-medium">
                                    {dpTransactions.length === 0 ? 'Tidak ada transaksi DP yang belum lunas' : 'Transaksi tidak ditemukan'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid gap-2 max-h-[360px] overflow-y-auto pr-1">
                                {filteredTransactions.map(tx => (
                                    <button
                                        key={tx.id}
                                        type="button"
                                        onClick={() => handleSelect(tx)}
                                        className="text-left border rounded-lg p-3 hover:border-purple-300 hover:bg-purple-50 transition-colors"
                                    >
                                        <div className="flex justify-between items-start gap-3">
                                            <div>
                                                <p className="font-semibold text-sm">{tx.customer_name || 'Guest'}</p>
                                                <p className="text-xs text-gray-500">{tx.transaction_code} · DP {formatDate(tx.created_at)}</p>
                                            </div>
                                            <div className="text-right text-sm">
                                                <p className="text-gray-500 text-xs">Total {formatCurrency(Number(tx.total_tagihan) || 0)}</p>
                                                <p className="font-semibold text-red-600">Sisa {formatCurrency(Number(tx.sisa_tagihan) || 0)}</p>
                                            </div>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <Button type="button" variant="ghost" size="sm" className="-ml-2" onClick={() => setSelected(null)} disabled={isProcessing}>
                            <ArrowLeft className="w-4 h-4 mr-1" /> Kembali ke daftar
                        </Button>

                        <div className="border rounded-lg p-3 space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="font-semibold">{selected.customer_name || 'Guest'}</span>
                                <span className="text-gray-500">{selected.transaction_code}</span>
                            </div>
                            <div className="max-h-[140px] overflow-y-auto space-y-1 text-gray-600">
                                {(selected.products || []).map((p, i) => (
                                    <div key={`${p.id}-${i}`} className="flex justify-between">
                                        <span>{p.name} ({p.quantity}x)</span>
                                        <span>{formatCurrency(Number(p.subtotal) || 0)}</span>
                                    </div>
                                ))}
                            </div>
                            <div className="border-t pt-2 space-y-1">
                                <div className="flex justify-between"><span>Total</span><span>{formatCurrency(Number(selected.total_tagihan) || 0)}</span></div>
                                <div className="flex justify-between text-gray-600">
                                    <span>DP ({formatDate(selected.created_at)}, {selected.payment_method})</span>
                                    <span>{formatCurrency(Number(selected.sub_total) || 0)}</span>
                                </div>
                                <div className="flex justify-between font-bold text-red-600"><span>Sisa Tagihan</span><span>{formatCurrency(remaining)}</span></div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                                <p className="text-sm font-medium mb-1">Metode Pembayaran Pelunasan</p>
                                <Select value={paymentMethod} onValueChange={(value) => { setPaymentMethod(value); setCashReceived(''); }}>
                                    <SelectTrigger className="h-10 text-sm">
                                        <SelectValue placeholder="Metode Pembayaran" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {paymentTypes.map(pt => (
                                            <SelectItem key={pt.id} value={pt.id}>{pt.payment_method}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <p className="text-sm font-medium mb-1">{isTunai ? 'Uang Diterima' : 'Jumlah Pembayaran'}</p>
                                <Input
                                    type="text"
                                    placeholder="0"
                                    value={isTunai ? cashReceived : formatCurrencyInput(remaining)}
                                    readOnly={!isTunai}
                                    onChange={(e) => setCashReceived(formatCurrencyInput(parseCurrencyInput(e.target.value)))}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            handleProcessPelunasan();
                                        }
                                    }}
                                    className="h-10 text-sm"
                                />
                            </div>
                        </div>

                        {isTunai && (
                            <div className="flex items-center justify-between">
                                <Button type="button" variant="outline" size="sm" className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100"
                                    onClick={() => setCashReceived(formatCurrencyInput(remaining))}>
                                    Uang Pas
                                </Button>
                                {cashReceived && (
                                    <span className={`text-sm ${change < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {change < 0 ? `Kurang: ${formatCurrency(Math.abs(change))}` : `Kembalian: ${formatCurrency(change)}`}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="flex items-center justify-end gap-4 pt-2">
                            <div className="flex items-center gap-2">
                                <Checkbox id="printNotaPelunasan" checked={printNota} onCheckedChange={(checked) => setPrintNota(!!checked)} />
                                <label htmlFor="printNotaPelunasan" className="text-sm font-medium cursor-pointer">Cetak Nota Pelunasan</label>
                            </div>
                            <Button
                                type="button"
                                onClick={handleProcessPelunasan}
                                disabled={isProcessing || !paymentMethod}
                                className="bg-green-600 hover:bg-green-700 text-white"
                            >
                                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                                Bayar Pelunasan
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};
