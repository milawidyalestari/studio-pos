import React, { useState, useEffect, useRef } from 'react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Loader2, SearchX, CheckCircle, PackageSearch, Receipt, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, parseCurrencyInput, formatCurrencyInput } from '@/utils/formatters';
import { useToast } from '@/hooks/use-toast';
import { useOrders } from '@/hooks/useOrders';
import { usePaymentTypes } from '@/hooks/usePaymentTypes';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { PrintOverlay } from '@/components/PrintOverlay';
import { useProducts } from '@/hooks/useProducts';
import { getNotaSettings } from '@/utils/notaSettings';
import { databaseService } from '@/services/databaseService';

// Kolom NUMERIC dari PostgreSQL datang sebagai teks (mis. "2000000.00"). Tanpa konversi, '+' menggabungkan
// teks ("2000000.00" + "0.00") sehingga sisa tagihan jadi NaN / nominal tersimpan salah.
const toAmount = (value: unknown) => Number(value) || 0;
const getOrderTotal = (order: { total_amount?: unknown }) => toAmount(order?.total_amount);

// Default stabil: '= []' di destructuring membuat array baru tiap render selama data dimuat,
// sehingga efek yang bergantung pada paymentTypes berjalan terus-menerus
const EMPTY_PAYMENT_TYPES: { id: string; type?: string }[] = [];

interface BayarTagihanModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPaymentComplete: (orderData: any, cashReceived: number) => void;
    activeShiftId: string;
    // Jika diisi, order dengan nomor ini langsung dicari & dipilih saat modal dibuka (mis. dari halaman Advertising)
    initialSearchQuery?: string;
}

export const BayarTagihanModal: React.FC<BayarTagihanModalProps> = ({
    isOpen,
    onClose,
    onPaymentComplete,
    activeShiftId,
    initialSearchQuery
}) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [foundOrder, setFoundOrder] = useState<any>(null);
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [hasSearched, setHasSearched] = useState(false);

    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentType, setPaymentType] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const uangDiterimaRef = useRef<HTMLInputElement>(null);
    const presetRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const isSavingRef = useRef(false);

    const [printNotaAfterPayment, setPrintNotaAfterPayment] = useState(true);
    const [printOverlayState, setPrintOverlayState] = useState<{ isOpen: boolean; data: any }>({ isOpen: false, data: null });

    const { orders, updateOrder, refetch, isFetching } = useOrders({ enableAutoRefresh: false });
    const { data: products = [] } = useProducts();
    const { data: paymentTypes = EMPTY_PAYMENT_TYPES as NonNullable<ReturnType<typeof usePaymentTypes>['data']>, isLoading: isLoadingPaymentTypes } = usePaymentTypes();
    const { toast } = useToast();

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setSearchQuery('');
            setFoundOrder(null);
            setSearchResults([]);
            setHasSearched(false);
            setPaymentAmount('');
            setPrintOverlayState({ isOpen: false, data: null });

            // Set default payment method to "Tunai"
            if (paymentTypes.length > 0) {
                const tunaiType = paymentTypes.find(t => t.type === 'Tunai');
                if (tunaiType) setPaymentType(tunaiType.id);
            } else {
                setPaymentType('');
            }

            // Auto-focus search input
            setTimeout(() => {
                if (searchInputRef.current) {
                    searchInputRef.current.focus();
                }
            }, 100);
        }
    }, [isOpen, paymentTypes]);

    const handleSearch = async (e?: React.FormEvent, queryOverride?: string) => {
        if (e) e.preventDefault();
        const searchText = queryOverride ?? searchQuery;

        if (!searchText.trim()) {
            toast({
                title: "Pencarian Kosong",
                description: "Masukkan nomor order atau nama pelanggan",
                variant: "destructive"
            });
            return;
        }

        setIsSearching(true);
        setHasSearched(true);
        setFoundOrder(null);
        setSearchResults([]);
        setPaymentAmount('');
        setPaymentType('');

        try {
            // Auto reload fetching the very latest orders
            const { data } = await refetch();
            const latestOrders = data || orders;

            if (!latestOrders) {
                throw new Error("Data order tidak tersedia");
            }

            // Look for orders matching the query (exact match for order number or partial match for customer name)
            const query = searchText.toLowerCase().trim();
            const matches = latestOrders.filter(order => {
                const anyOrder = order as any;
                // Skip finished (taken) or canceled orders
                const statusName = order.order_statuses?.name?.toLowerCase() || '';
                if (statusName === 'selesai-diambil' || statusName === 'batal' || statusName === 'canceled' || statusName === 'cancelled') {
                    return false;
                }

                return (
                    order.order_number?.toLowerCase() === query ||
                    anyOrder.nomor_order?.toLowerCase() === query ||
                    order.customer_name?.toLowerCase().includes(query)
                );
            });

            if (matches.length === 1) {
                handleSelectOrder(matches[0]);
            } else if (matches.length > 1) {
                setSearchResults(matches);
            } else {
                toast({
                    title: "Order Tidak Ditemukan",
                    description: "Tidak ada orderan aktif yang cocok dengan pencarian",
                    variant: "destructive"
                });
            }
        } catch (error) {
            console.error("Error searching order:", error);
            toast({
                title: "Pencarian Gagal",
                description: "Terjadi kesalahan saat mencari orderan",
                variant: "destructive"
            });
        } finally {
            setIsSearching(false);
        }
    };

    // Buka langsung ke order tertentu. Ikut jalan ulang setelah metode bayar selesai dimuat, karena
    // efek reset di atas (yang mengosongkan pilihan) juga jalan ulang saat paymentTypes berubah.
    useEffect(() => {
        if (isOpen && initialSearchQuery) {
            setSearchQuery(initialSearchQuery);
            handleSearch(undefined, initialSearchQuery);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, initialSearchQuery, paymentTypes.length]);

    const handleSelectOrder = (order: any) => {
        setFoundOrder(order);
        setSearchResults([]);

        // Default payment amount to remaining balance if it's not fully paid
        const total = getOrderTotal(order);
        const paid = toAmount(order.down_payment) + toAmount(order.pelunasan);
        const remaining = total - paid;

        if (remaining > 0) {
            setPaymentAmount(formatCurrencyInput(remaining.toString()));
        } else {
            setPaymentAmount('');
        }
    };

    const executePaymentSave = async (amountToPay: number, orderDataArg?: any, isPrintFlow: boolean = false) => {
        if (isSavingRef.current) return false;
        if (!isPrintFlow) setIsProcessing(true);

        isSavingRef.current = true;

        const order = orderDataArg || foundOrder;
        if (!order) {
            console.error("No order data to save payment!");
            if (!isPrintFlow) setIsProcessing(false);
            return false;
        }

        try {
            const totalAmount = getOrderTotal(order);
            const currentPaid = toAmount(order.down_payment) + toAmount(order.pelunasan);
            const remainingBalance = totalAmount - currentPaid;
            const actualStoredPayment = Math.min(amountToPay, remainingBalance);
            const changeAmount = amountToPay > remainingBalance ? amountToPay - remainingBalance : 0;

            // Jika belum ada pembayaran sama sekali (DP = 0) DAN dibayar lunas penuh → masuk pelunasan
            // Jika belum ada pembayaran sama sekali DAN hanya bayar sebagian → masuk uang muka (DP)
            // Jika sudah ada DP sebelumnya → sisanya masuk pelunasan
            const hasNoPreviousPayment = toAmount(order.down_payment) === 0 && toAmount(order.pelunasan) === 0;
            const isFullPayment = (currentPaid + actualStoredPayment) >= totalAmount;
            const isFirstTimePartial = hasNoPreviousPayment && !isFullPayment;

            const now = new Date().toISOString();
            const updateData: any = {
                shift_id: activeShiftId,
                updated_at: now
            };

            if (isFirstTimePartial) {
                updateData.down_payment = toAmount(order.down_payment) + actualStoredPayment;
                updateData.dp_payment_type = paymentType || null;
                updateData.dp_payment_date = now;
                updateData.dp_shift_id = activeShiftId;
            } else {
                updateData.pelunasan = toAmount(order.pelunasan) + actualStoredPayment;
                updateData.payment_type = paymentType || null;
                updateData.pelunasan_payment_date = now;
                updateData.pelunasan_shift_id = activeShiftId;
            }

            await updateOrder({
                orderId: order.id,
                orderData: updateData
            });

            if (isFullPayment && order.order_items && order.order_items.length > 0) {
                for (const item of order.order_items) {
                    try {
                        await databaseService.update('order_items', item.id, { is_paid: true, remaining_payment: 0 } as any);
                    } catch (e) {
                        console.error('Error updating order_item is_paid in BayarTagihanModal:', e);
                    }
                }
            }

            toast({
                title: "Pembayaran Berhasil",
                description: `Berhasil memproses pembayaran sejumlah ${formatCurrency(actualStoredPayment)}`,
                className: "bg-green-50 border-green-200"
            });

            onPaymentComplete({
                ...order,
                ...updateData,
                _change_amount: changeAmount,
                _tendered_amount: amountToPay
            }, amountToPay);

            if (!isPrintFlow) {
                onClose();
            }
            return true;
        } catch (error: any) {
            console.error("Failed to process payment:", error);
            toast({
                title: "Pembayaran Gagal",
                description: error.message || "Terjadi kesalahan sistem",
                variant: "destructive"
            });
            return false;
        } finally {
            if (!isPrintFlow) setIsProcessing(false);
            isSavingRef.current = false;
        }
    };

    const handleProcessPayment = async () => {
        if (printOverlayState.isOpen) {
            console.log('Print overlay is open, ignoring Bayar trigger');
            return;
        }

        if (!foundOrder) return;

        const amountToPay = parseCurrencyInput(paymentAmount);
        if (amountToPay <= 0) {
            toast({
                title: "Nominal Tidak Valid",
                description: "Masukkan nominal pembayaran yang valid",
                variant: "destructive"
            });
            return;
        }

        if (printNotaAfterPayment) {
            // Do not save to DB yet, just prepare data for print overlay Preview
            setPrintOverlayState({
                isOpen: true,
                data: { ...foundOrder, _amountToPay: amountToPay }
            });
        } else {
            // Direct payment save
            const success = await executePaymentSave(amountToPay, foundOrder, false);
            if (success) {
                // Trigger cash drawer: kirim ESC/POS command char(27)+"p"+char(0)+char(25)+char(250)
                // langsung ke printer sebagai raw bytes via Windows Spooler API
                try {
                    if ((window as any).electronAPI?.cashdrawer?.openViaPrinter) {
                        // Coba ambil nama printer: dari settings, atau dari daftar printer Electron
                        const notaSettingsFull = getNotaSettings();
                        let printerName = notaSettingsFull.printer?.notaPrinter || '';

                        // Jika setting printer kosong, ambil dari Electron printer list
                        if (!printerName && (window as any).electronAPI?.print?.getPrinters) {
                            try {
                                const printers: any[] = await (window as any).electronAPI.print.getPrinters();
                                // Cari EPSON terlebih dahulu, jangan sembarang default printer
                                let defPrinter = printers.find((p: any) => 
                                   p.name.toLowerCase().includes('epson') || 
                                   p.name.toLowerCase().includes('tm-t82') ||
                                   p.name.toLowerCase().includes('pos')
                                );
                                
                                // Jika tidak ketemu EPSON, baru cari file/print default
                                if (!defPrinter) {
                                   defPrinter = printers.find((p: any) => p.isDefault) || printers[0];
                                }
                                
                                if (defPrinter?.name) {
                                   printerName = defPrinter.name;
                                }
                            } catch (_) {
                                // biar handler yang auto-detect
                            }
                        }

                        // Jika masih kosong, set ke empos t820 sesuai dengan driver hardware
                        if (!printerName) {
                            printerName = 'empos t820';
                        }

                        const result = await (window as any).electronAPI.cashdrawer.openViaPrinter({
                            printerName,
                        });
                        console.log('Cash drawer via printer result:', result);
                    }
                } catch (err) {
                    console.error('Failed to trigger cash drawer via printer', err);
                }
                onClose();
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();

            if (foundOrder && paymentAmount && paymentType) {
                handleProcessPayment();
            } else if (!foundOrder) {
                handleSearch();
            }
        }
    };

    const handlePaymentAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        setPaymentAmount(formatCurrencyInput(rawValue));
    };

    return (
        <>
            <Dialog open={isOpen && !printOverlayState.isOpen} onOpenChange={(open) => !open && !printOverlayState.isOpen && onClose()}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Receipt className="w-5 h-5 text-blue-600" />
                            Bayar Tagihan Orderan
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-6 my-2">
                        {/* Search form */}
                        <form onSubmit={handleSearch} className="flex gap-2">
                            <Input
                                ref={searchInputRef}
                                placeholder="Nomor Order (ORD-xxx) atau Nama..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="flex-1"
                                autoFocus
                            />
                            <Button type="button" onClick={() => refetch()} variant="outline" disabled={isFetching || isSearching} className="px-3" title="Refresh data orderan">
                                <RefreshCw className={`w-4 h-4 text-gray-600 ${isFetching ? 'animate-spin' : ''}`} />
                            </Button>
                            <Button type="submit" disabled={isSearching || isFetching} className="bg-blue-600 hover:bg-blue-700">
                                {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            </Button>
                        </form>

                        {/* Search Results */}
                        {hasSearched && !foundOrder && searchResults.length === 0 && !isSearching && (
                            <div className="flex flex-col items-center justify-center p-6 text-center border border-dashed rounded-lg bg-gray-50">
                                <PackageSearch className="w-8 h-8 text-gray-400 mb-2" />
                                <p className="text-gray-600 font-medium">Orderan tidak ditemukan</p>
                                <p className="text-sm text-gray-500">Pastikan nomor order diketik dengan benar atau cari berdasarkan nama pelanggan.</p>
                            </div>
                        )}

                        {/* Search Results List */}
                        {hasSearched && !foundOrder && searchResults.length > 0 && !isSearching && (
                            <div className="space-y-3 animate-in fade-in slide-in-from-bottom-2">
                                <h4 className="font-semibold text-gray-700">Pilih Orderan ({searchResults.length} hasil ditemukan):</h4>
                                <div className="grid gap-2 max-h-[300px] overflow-y-auto pr-1">
                                    {searchResults.map((order) => {
                                        const total = getOrderTotal(order);
                                        const paid = toAmount(order.down_payment) + toAmount(order.pelunasan);
                                        const remaining = total - paid;
                                        const isPaidOff = remaining <= 0;

                                        return (
                                            <button
                                                key={order.id}
                                                type="button"
                                                onClick={() => handleSelectOrder(order)}
                                                className="w-full text-left p-3 border rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-colors flex justify-between items-center group"
                                            >
                                                <div>
                                                    <div className="font-bold text-gray-900 group-hover:text-blue-700">
                                                        {order.order_number || order.nomor_order}
                                                    </div>
                                                    <div className="text-sm text-gray-600 font-medium">{order.customer_name}</div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="font-bold text-gray-900">{formatCurrency(total)}</div>
                                                    <div className={`text-xs font-semibold ${isPaidOff ? 'text-green-600' : 'text-red-500'}`}>
                                                        {isPaidOff ? 'LUNAS' : `Sisa: ${formatCurrency(remaining)}`}
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {foundOrder && (
                            <div className="border rounded-lg overflow-hidden border-gray-200 shadow-sm animate-in fade-in slide-in-from-bottom-2">
                                <div className="bg-gray-50 p-4 border-b">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-lg text-gray-900">{foundOrder.order_number || foundOrder.nomor_order}</h3>
                                            <p className="text-gray-600">{foundOrder.customer_name}</p>
                                        </div>
                                        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                            {(foundOrder as any).order_statuses?.name || 'Status Unknown'}
                                        </Badge>
                                    </div>
                                </div>

                                <div className="p-4 space-y-3">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Total Biaya:</span>
                                        <span className="font-medium text-gray-900">{formatCurrency(getOrderTotal(foundOrder))}</span>
                                    </div>

                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Sudah Dibayar:</span>
                                        <span className="font-medium text-green-600">
                                            {formatCurrency(toAmount(foundOrder.down_payment) + toAmount(foundOrder.pelunasan))}
                                        </span>
                                    </div>

                                    <div className="border-t pt-2 mt-2 flex justify-between font-bold text-lg">
                                        <span className="text-gray-800">Sisa Tagihan:</span>
                                        <span className="text-red-600">
                                            {formatCurrency(getOrderTotal(foundOrder) - (toAmount(foundOrder.down_payment) + toAmount(foundOrder.pelunasan)))}
                                        </span>
                                    </div>
                                </div>

                                {(getOrderTotal(foundOrder) - (toAmount(foundOrder.down_payment) + toAmount(foundOrder.pelunasan))) > 0 ? (
                                    <div className="p-4 bg-gray-50 border-t">
                                        <label className="block text-sm font-bold text-blue-900 mb-2">
                                            Uang Tunai Diterima (Rp)
                                        </label>
                                        <Input
                                            ref={uangDiterimaRef}
                                            value={paymentAmount}
                                            onChange={handlePaymentAmountChange}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleProcessPayment();
                                                } else if (e.key === 'ArrowDown') {
                                                    e.preventDefault();
                                                    presetRefs.current[0]?.focus();
                                                }
                                            }}
                                            className="text-2xl font-black h-12 border-2 border-black-500 focus-visible:ring-black-600 bg-blue-50"
                                            placeholder="0"
                                        />

                                        {/* Preset Buttons Grid */}
                                        {(() => {
                                            const totalAmount = getOrderTotal(foundOrder);
                                            const currentPaid = toAmount(foundOrder.down_payment) + toAmount(foundOrder.pelunasan);
                                            const remainingBalance = totalAmount - currentPaid;

                                            const presetAmounts = [2000, 5000, 10000, 15000, 20000, 50000, 100000];

                                            return (
                                                <div className="grid grid-cols-4 gap-2 mt-3">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-xs bg-blue-50 text-blue-700 hover:bg-blue-100"
                                                        ref={(el) => { presetRefs.current[0] = el; }}
                                                        onClick={() => {
                                                            setPaymentAmount(formatCurrencyInput(remainingBalance));
                                                        }}
                                                        onKeyDown={(e) => {
                                                            if (e.key === 'ArrowRight') presetRefs.current[1]?.focus();
                                                            if (e.key === 'ArrowDown') presetRefs.current[4]?.focus();
                                                            if (e.key === 'ArrowUp') uangDiterimaRef.current?.focus();
                                                            if (e.key === 'Enter') {
                                                                setPaymentAmount(formatCurrencyInput(remainingBalance));
                                                            }
                                                        }}
                                                    >
                                                        Uang Pas
                                                    </Button>
                                                    {presetAmounts.map((amount, idx) => {
                                                        const index = idx + 1; // 0 is 'Uang Pas'
                                                        return (
                                                            <Button
                                                                key={amount}
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                className="text-xs"
                                                                ref={(el) => { presetRefs.current[index] = el; }}
                                                                onClick={() => {
                                                                    setPaymentAmount(formatCurrencyInput(amount));
                                                                }}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'ArrowRight') presetRefs.current[index + 1]?.focus();
                                                                    if (e.key === 'ArrowLeft') presetRefs.current[index - 1]?.focus();
                                                                    if (e.key === 'ArrowDown') presetRefs.current[index + 4]?.focus();
                                                                    if (e.key === 'ArrowUp') {
                                                                        if (index < 4) uangDiterimaRef.current?.focus();
                                                                        else presetRefs.current[index - 4]?.focus();
                                                                    }
                                                                    if (e.key === 'Enter') {
                                                                        setPaymentAmount(formatCurrencyInput(amount));
                                                                    }
                                                                }}
                                                            >
                                                                {formatCurrency(amount)}
                                                            </Button>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })()}

                                        <label className="block text-sm font-medium text-gray-700 mb-2 mt-4">
                                            Metode Pembayaran
                                        </label>
                                        <Select value={paymentType} onValueChange={setPaymentType}>
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Pilih Metode Pembayaran" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {isLoadingPaymentTypes ? (
                                                    <SelectItem value="loading" disabled>Loading...</SelectItem>
                                                ) : paymentTypes.length === 0 ? (
                                                    <SelectItem value="empty" disabled>Tidak ada metode</SelectItem>
                                                ) : (
                                                    paymentTypes.map(pt => (
                                                        <SelectItem key={pt.id} value={pt.id}>{pt.payment_method}</SelectItem>
                                                    ))
                                                )}
                                            </SelectContent>
                                        </Select>

                                        {parseCurrencyInput(paymentAmount) > (getOrderTotal(foundOrder) - (toAmount(foundOrder.down_payment) + toAmount(foundOrder.pelunasan))) && (
                                            <div className="mt-4 p-3 bg-green-50 rounded-lg border-2 border-green-200 text-center animate-in fade-in zoom-in-95">
                                                <p className="text-xs font-bold text-green-600 uppercase tracking-wider">Kembalian</p>
                                                <p className="text-3xl font-black text-green-700">
                                                    {formatCurrency(parseCurrencyInput(paymentAmount) - (getOrderTotal(foundOrder) - (toAmount(foundOrder.down_payment) + toAmount(foundOrder.pelunasan))))}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="p-4 bg-green-50 border-t flex items-center gap-2 text-green-700 font-medium">
                                        <CheckCircle className="w-5 h-5" />
                                        Orderan ini sudah lunas.
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    <DialogFooter className="flex flex-row items-center justify-between sm:justify-between w-full">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="printNotaTagihan"
                                checked={printNotaAfterPayment}
                                onCheckedChange={(checked) => setPrintNotaAfterPayment(!!checked)}
                            />
                            <label
                                htmlFor="printNotaTagihan"
                                className="text-sm font-medium leading-none cursor-pointer"
                            >
                                Cetak Nota
                            </label>
                        </div>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" onClick={onClose} disabled={isProcessing}>
                                Batal
                            </Button>
                            <Button
                                onClick={handleProcessPayment}
                                disabled={!foundOrder || isProcessing || !paymentAmount || parseCurrencyInput(paymentAmount) <= 0 || !paymentType}
                                className="bg-blue-600 hover:bg-blue-700"
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Memproses...
                                    </>
                                ) : (
                                    'Proses Pembayaran'
                                )}
                            </Button>
                        </div>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Print Overlay */}
            {printOverlayState.isOpen && printOverlayState.data && (
                <PrintOverlay
                    isOpen={printOverlayState.isOpen}
                    onClose={() => {
                        setPrintOverlayState({ isOpen: false, data: null });
                        onClose();
                    }}
                    onPrint={async () => {
                        console.log('Print completed, executing save');
                        if (printOverlayState.data && printOverlayState.data._amountToPay) {
                            await executePaymentSave(printOverlayState.data._amountToPay, printOverlayState.data, true);
                        }
                    }}
                    title="Print Nota"
                    printType="nota"
                    preventCloseOnOutsideClick={true}
                    orderId={printOverlayState.data.id}
                    showPayButton={false}
                    orderData={{
                        orderNumber: printOverlayState.data.order_number || printOverlayState.data.nomor_order,
                        customerName: printOverlayState.data.customer_name,
                        totalAmount: Number(printOverlayState.data.total_amount) || 0,
                        desain: Number(printOverlayState.data.jasa_desain) || 0,
                        biayaLainnya: Number(printOverlayState.data.biaya_lain) || 0,
                        downPayment: Number(printOverlayState.data.down_payment) || 0,
                        pelunasan: Number(printOverlayState.data.pelunasan) || 0,
                        ppn: Number(printOverlayState.data.ppn) || 0,
                        discount: Number(printOverlayState.data.discount) || 0,
                        taxChecked: printOverlayState.data.tax_checked || false,
                        paymentType: printOverlayState.data.payment_type_id || printOverlayState.data.payment_type || '-',
                        estimasi: printOverlayState.data.estimasi,
                        estimasiWaktu: printOverlayState.data.waktu,
                        komputer: printOverlayState.data.admin?.nama,
                        admin: printOverlayState.data.admin?.nama,
                        desainer: printOverlayState.data.desainer?.nama,
                    }}
                    orderList={(printOverlayState.data.order_items || []).map((item: any) => {
                        const product = products?.find(p => p.kode === item.item_name);
                        const displayName = product?.nama || item.item_name;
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
            )}
        </>
    );
};
