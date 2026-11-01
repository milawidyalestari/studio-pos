import React, { useState } from 'react';
import { Pause, PlayCircle, Trash2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/formatters';

export interface HeldTransaction {
    id: string; // timestamp-based unique ID
    label: string; // "Hold 1", "Hold 2", or custom
    customerName: string;
    cart: {
        kode: string;
        nama: string;
        hargaJual: number;
        qty: number;
        isPriceEditable: boolean;
        manualTotal?: number;
    }[];
    paymentMethod: string;
    discountType: 'percent' | 'nominal';
    discountValue: string;
    includePPN: boolean;
    total: number;
    heldAt: string; // ISO timestamp
}

const HOLD_STORAGE_KEY = 'cashier_held_transactions';

export function loadHeldTransactions(): HeldTransaction[] {
    try {
        const raw = localStorage.getItem(HOLD_STORAGE_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

export function saveHeldTransactions(transactions: HeldTransaction[]) {
    localStorage.setItem(HOLD_STORAGE_KEY, JSON.stringify(transactions));
}

interface HoldTransactionPanelProps {
    isOpen: boolean;
    onClose: () => void;
    onRestore: (held: HeldTransaction) => void;
    onDelete: (id: string) => void;
    heldTransactions: HeldTransaction[];
}

export const HoldTransactionPanel: React.FC<HoldTransactionPanelProps> = ({
    isOpen,
    onClose,
    onRestore,
    onDelete,
    heldTransactions,
}) => {
    if (!isOpen) return null;

    const formatTime = (iso: string) => {
        return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="px-5 py-4 border-b flex items-center justify-between bg-amber-50">
                    <div className="flex items-center gap-2">
                        <Pause className="w-5 h-5 text-amber-600" />
                        <h2 className="font-bold text-gray-900 text-lg">Transaksi yang Di-Hold</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                    >✕</button>
                </div>

                {/* List */}
                <div className="overflow-y-auto max-h-[60vh] p-4 space-y-3">
                    {heldTransactions.length === 0 ? (
                        <div className="text-center py-10 text-gray-400">
                            <Pause className="w-10 h-10 mx-auto mb-2 opacity-30" />
                            <p className="text-sm">Belum ada transaksi yang di-hold</p>
                        </div>
                    ) : (
                        heldTransactions.map((held) => (
                            <div
                                key={held.id}
                                className="border border-gray-200 rounded-lg p-3 hover:border-amber-300 hover:bg-amber-50/30 transition-colors"
                            >
                                <div className="flex items-start justify-between gap-2 mb-2">
                                    <div>
                                        <p className="font-semibold text-gray-900">{held.label}</p>
                                        {held.customerName && (
                                            <p className="text-xs text-gray-500">👤 {held.customerName}</p>
                                        )}
                                        <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                                            <Clock className="w-3 h-3" /> {formatTime(held.heldAt)}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-blue-700">{formatCurrency(held.total)}</p>
                                        <p className="text-xs text-gray-400">{held.cart.length} item</p>
                                    </div>
                                </div>

                                {/* Items preview */}
                                <div className="text-xs text-gray-500 mb-3 space-y-0.5 max-h-16 overflow-hidden">
                                    {held.cart.slice(0, 3).map((item, i) => (
                                        <div key={i} className="truncate">
                                            {item.qty}× {item.nama}
                                        </div>
                                    ))}
                                    {held.cart.length > 3 && (
                                        <div className="text-gray-400">+{held.cart.length - 3} item lainnya...</div>
                                    )}
                                </div>

                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        className="flex-1 bg-amber-500 hover:bg-amber-600 text-white gap-1"
                                        onClick={() => { onRestore(held); onClose(); }}
                                    >
                                        <PlayCircle className="w-3.5 h-3.5" />
                                        Muat Kembali
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="text-red-500 hover:bg-red-50 border-red-200 px-2"
                                        onClick={() => onDelete(held.id)}
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </Button>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                <div className="px-4 py-3 border-t bg-gray-50">
                    <Button variant="outline" className="w-full" onClick={onClose}>Tutup</Button>
                </div>
            </div>
        </div>
    );
};
