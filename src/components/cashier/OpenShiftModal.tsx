import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, DollarSign, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface OpenShiftModalProps {
    isOpen: boolean;
    onOpenShift: (startingCash: number) => Promise<{ success: boolean; error?: string }>;
}

export const OpenShiftModal: React.FC<OpenShiftModalProps> = ({ isOpen, onOpenShift }) => {
    const navigate = useNavigate();
    const [startingCash, setStartingCash] = useState<string>('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const cash = parseFloat(startingCash.replace(/\./g, ''));

        if (isNaN(cash) || cash < 0) {
            setError('Masukkan jumlah yang valid');
            return;
        }

        setLoading(true);
        setError(null);

        const res = await onOpenShift(cash);
        if (!res.success) {
            setError(res.error || 'Gagal membuka kasir');
        }
        setLoading(false);
    };

    const handleBackToHome = () => {
        navigate('/home');
    };

    // Format number to currency format while typing
    const handleCashChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^0-9]/g, '');
        if (rawValue === '') {
            setStartingCash('');
            return;
        }
        const formattedValue = new Intl.NumberFormat('id-ID').format(parseInt(rawValue, 10));
        setStartingCash(formattedValue);
        setError(null);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-blue-50/50">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Buka Kasir</h2>
                        <p className="text-sm text-gray-500 mt-1">Masukkan modal awal uang fisik laci kasir</p>
                    </div>
                    <button
                        onClick={handleBackToHome}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                        title="Kembali ke Dashboard (Batal)"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6">
                    {error && (
                        <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-lg flex items-start gap-2 text-sm border border-red-100">
                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Modal Awal Cash (Rp)
                            </label>
                            <div className="relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="text-gray-500 font-medium h-5 flex items-center">Rp</span>
                                </div>
                                <input
                                    type="text"
                                    required
                                    value={startingCash}
                                    onChange={handleCashChange}
                                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors font-medium text-lg"
                                    placeholder="0"
                                    autoFocus
                                />
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                                Hitung uang pecahan yang ada di laci saat ini dan pastikan jumlahnya sesuai.
                            </p>
                        </div>
                    </div>

                    <div className="mt-8 flex gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleBackToHome}
                            className="flex-1"
                        >
                            Kembali
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading || !startingCash}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                        >
                            {loading ? 'Menyimpan...' : 'Buka Kasir'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};
