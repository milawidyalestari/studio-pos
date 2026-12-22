import React, { useState } from 'react';
import { X, AlertCircle, FileText, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Shift } from '@/hooks/useShift';
import { printShiftReport } from '@/utils/shiftReportPrint';

interface CloseShiftModalProps {
    isOpen: boolean;
    shift: Shift;
    onClose: () => void;
    onSubmit: (actualCash: number, expectedCash: number, notes: string) => Promise<{ success: boolean; error?: string }>;
}

const fmt = (n: number) =>
    new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(Math.round(Number(n) || 0));

const fmtDate = (d: string | Date) =>
    new Date(d).toLocaleString('id-ID', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });

export const CloseShiftModal: React.FC<CloseShiftModalProps> = ({ isOpen, shift, onClose, onSubmit }) => {
    const [actualCash, setActualCash] = useState<string>('');
    const [notes, setNotes] = useState('');
    const [loading, setLoading] = useState(false);
    const [isPrinting, setIsPrinting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const expectedCash = shift.expected_ending_cash;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const cash = parseFloat(actualCash.replace(/\./g, ''));

        if (isNaN(cash) || cash < 0) {
            setError('Masukkan jumlah fisik uang yang valid');
            return;
        }

        setLoading(true);
        setError(null);

        const res = await onSubmit(cash, expectedCash, notes);
        if (!res.success) {
            setError(res.error || 'Gagal menutup kasir');
            setLoading(false);
        }
    };

    const handleCashChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        if (rawValue === '') {
            setActualCash('');
            return;
        }
        const formattedValue = new Intl.NumberFormat('id-ID').format(parseInt(rawValue, 10));
        setActualCash(formattedValue);
        setError(null);
    };

    // Print shift report
    const handlePrintReport = async () => {
        setIsPrinting(true);
        try {
            const parsedCash = parseFloat(actualCash.replace(/\./g, ''));
            let shiftTransactions;
            if (window.electronAPI?.shift?.getDetail) {
                const detailRes = await window.electronAPI.shift.getDetail(shift.id);
                if (!detailRes.error && detailRes.data?.transactions) {
                    shiftTransactions = detailRes.data.transactions;
                }
            }
            await printShiftReport({
                shift: {
                    ...shift,
                    actual_ending_cash: actualCash && !isNaN(parsedCash) ? parsedCash : shift.actual_ending_cash,
                    notes: notes.trim() ? notes : shift.notes,
                },
                transactions: shiftTransactions,
            });
        } catch (err) {
            console.error('Print shift report error:', err);
            alert('Gagal mencetak laporan shift. Silakan coba lagi.');
        } finally {
            setIsPrinting(false);
        }
    };

    const currentCash = parseFloat(actualCash.replace(/\./g, '')) || 0;
    const difference = currentCash - expectedCash;
    const hasDifference = currentCash > 0 && Math.abs(difference) > 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-blue-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Tutup Kasir</h2>
                        <p className="text-sm text-gray-500 mt-1">Selesaikan shift dan verifikasi saldo laci kasir</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto max-h-[70vh]">
                    {error && (
                        <div className="mb-6 p-3 bg-red-50 text-red-600 rounded-lg flex items-start gap-2 text-sm border border-red-100">
                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="bg-gray-50 rounded-lg p-4 mb-6 border border-gray-200">
                        <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                            <FileText className="w-4 h-4" />
                            Ringkasan Shift
                        </h3>

                        <div className="space-y-2 text-sm">
                            <div className="flex justify-between text-gray-600">
                                <span>Waktu Mulai:</span>
                                <span className="font-medium text-gray-900">
                                    {fmtDate(shift.start_time)}
                                </span>
                            </div>
                            <div className="w-full h-px bg-gray-200 my-1"></div>
                            <div className="flex justify-between text-gray-600">
                                <span>Modal Awal:</span>
                                <span>Rp {fmt(shift.starting_cash)}</span>
                            </div>
                            {shift.payment_breakdown && Object.entries(shift.payment_breakdown).map(([method, amount]) => {
                                let textColorClass = "text-blue-600";
                                const lowerMethod = method.toLowerCase();
                                if (lowerMethod.includes('tunai') || lowerMethod.includes('cash')) textColorClass = "text-green-600";
                                else if (lowerMethod.includes('qris')) textColorClass = "text-blue-600";
                                else if (lowerMethod.includes('transfer')) textColorClass = "text-purple-600";
                                else if (lowerMethod.includes('debit') || lowerMethod.includes('card')) textColorClass = "text-orange-600";

                                return (
                                    <div key={method} className="flex justify-between text-gray-600">
                                        <span>Pemasukan {method}:</span>
                                        <span className={textColorClass}>+ Rp {fmt(amount)}</span>
                                    </div>
                                );
                            })}
                            {!shift.payment_breakdown && (
                                <div className="flex justify-between text-gray-600">
                                    <span>Pemasukan Tunai:</span>
                                    <span className="text-green-600">+ Rp {fmt(shift.current_cash_sales || 0)}</span>
                                </div>
                            )}
                            <div className="w-full h-px bg-gray-200 my-1"></div>
                            <div className="flex justify-between font-semibold text-gray-800 text-sm pt-1 pb-1">
                                <span>Total Pemasukan Shift:</span>
                                <span>Rp {fmt(
                                    shift.payment_breakdown
                                        ? Object.values(shift.payment_breakdown).reduce((a, b) => a + b, 0)
                                        : (shift.current_cash_sales || 0)
                                )}</span>
                            </div>
                            <div className="w-full h-px bg-gray-200 my-1"></div>

                            {/* Pengeluaran breakdown */}
                            {shift.expense_breakdown && Object.keys(shift.expense_breakdown).length > 0 && (
                                <>
                                    <p className="text-xs font-semibold text-red-600 uppercase tracking-wide mt-2 mb-1">Pengeluaran</p>
                                    {Object.entries(shift.expense_breakdown).map(([method, amount]) => {
                                        const textColorClass = "text-red-600";
                                        return (
                                            <div key={`exp-${method}`} className="flex justify-between text-gray-600">
                                                <span>Pengeluaran {method}:</span>
                                                <span className={textColorClass}>- Rp {fmt(amount)}</span>
                                            </div>
                                        );
                                    })}
                                    <div className="flex justify-between font-semibold text-red-700 text-sm pt-1 pb-1">
                                        <span>Total Pengeluaran:</span>
                                        <span>- Rp {fmt(Object.values(shift.expense_breakdown).reduce((a, b) => a + b, 0))}</span>
                                    </div>
                                    <div className="w-full h-px bg-gray-200 my-1"></div>

                                    {/* Net revenue */}
                                    <div className="flex justify-between font-bold text-gray-900 text-sm pt-1 pb-1">
                                        <span>Net Revenue:</span>
                                        <span className="text-blue-700">Rp {fmt(
                                            Object.values(shift.payment_breakdown || {}).reduce((a, b) => a + b, 0)
                                            - Object.values(shift.expense_breakdown).reduce((a, b) => a + b, 0)
                                        )}</span>
                                    </div>
                                    <div className="w-full h-px bg-gray-200 my-1"></div>
                                </>
                            )}

                            <div className="flex justify-between font-semibold text-gray-900 text-base pt-1">
                                <span>Ekspektasi Saldo Laci:</span>
                                <span>Rp {fmt(expectedCash)}</span>
                            </div>
                        </div>
                    </div>

                    <form id="close-shift-form" onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Hitungan Fisik Uang di Laci (Rp)
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="text-gray-500 font-medium h-5 flex items-center">Rp</span>
                                </div>
                                <input
                                    type="text"
                                    required
                                    value={actualCash}
                                    onChange={handleCashChange}
                                    className="w-full pl-10 pr-4 py-3 bg-white border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors font-semibold text-lg"
                                    placeholder="0"
                                    autoFocus
                                />
                            </div>
                        </div>

                        {hasDifference && (
                            <div className={`p-4 rounded-lg border ${difference > 0 ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'
                                }`}>
                                <div className="flex justify-between font-medium">
                                    <span>Selisih:</span>
                                    <span>{difference > 0 ? '+' : '-'} Rp {fmt(Math.abs(difference))}</span>
                                </div>
                                <p className="text-xs mt-1 opacity-80">
                                    {difference > 0
                                        ? 'Uang fisik lebih dari ekspektasi sistem.'
                                        : 'Uang fisik kurang dari ekspektasi sistem.'}
                                </p>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Catatan (Opsional)
                            </label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={3}
                                placeholder={hasDifference ? "Jelaskan mengapa ada selisih uang..." : "Tambahkan catatan penutup shift..."}
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none text-sm"
                            />
                        </div>
                    </form>
                </div>

                <div className="p-6 border-t border-gray-100 flex gap-3 bg-gray-50 mt-auto">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        className="flex-1"
                        disabled={loading}
                    >
                        Batal
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handlePrintReport}
                        disabled={isPrinting || loading}
                        className="flex items-center gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50"
                    >
                        <Printer className="w-4 h-4" />
                        {isPrinting ? 'Mencetak...' : 'Print Laporan'}
                    </Button>
                    <Button
                        type="submit"
                        form="close-shift-form"
                        disabled={loading || !actualCash}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                        {loading ? 'Memproses...' : 'Tutup Kasir Sekarang'}
                    </Button>
                </div>
            </div>
        </div>
    );
};
