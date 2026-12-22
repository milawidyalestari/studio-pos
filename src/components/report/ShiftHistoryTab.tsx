import React, { useState } from 'react';
import { useShiftHistory } from '@/hooks/useShiftHistory';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search, Loader2, Printer } from 'lucide-react';
import { printShiftReport } from '@/utils/shiftReportPrint';

export const ShiftHistoryTab = () => {
    const { data: shifts = [], isLoading, error } = useShiftHistory();
    const [searchTerm, setSearchTerm] = useState('');
    const [printingShiftId, setPrintingShiftId] = useState<string | null>(null);

    const handleReprintReport = async (shiftId: string) => {
        setPrintingShiftId(shiftId);
        try {
            if (!window.electronAPI?.shift?.getDetail) {
                throw new Error('API detail shift tidak tersedia');
            }
            const detailRes = await window.electronAPI.shift.getDetail(shiftId);
            if (detailRes.error || !detailRes.data) {
                throw new Error(detailRes.error || 'Gagal memuat detail shift');
            }

            await printShiftReport({
                shift: detailRes.data.shift,
                transactions: detailRes.data.transactions,
                isReprint: true,
            });
        } catch (err) {
            console.error('Reprint shift report error:', err);
            alert(err instanceof Error ? `Gagal mencetak ulang laporan shift: ${err.message}` : 'Gagal mencetak ulang laporan shift. Silakan coba lagi.');
        } finally {
            setPrintingShiftId(null);
        }
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-64">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex justify-center items-center h-64 text-red-500">
                <p>Gagal memuat data riwayat shift: {error instanceof Error ? error.message : String(error)}</p>
            </div>
        );
    }

    const filteredShifts = shifts.filter(shift =>
        shift.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        shift.username?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="flex gap-4 mb-6">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                        type="text"
                        placeholder="Cari nama kasir..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-9"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {filteredShifts.length === 0 ? (
                    <div className="text-center py-12 text-gray-500 bg-white rounded-xl border border-dashed border-gray-300">
                        Tidak ada data shift ditemukan
                    </div>
                ) : (
                    filteredShifts.map((shift) => {
                        const isClosed = shift.status === 'closed';
                        const difference = isClosed && shift.actual_ending_cash !== null ? shift.actual_ending_cash - shift.expected_ending_cash : 0;
                        const cashSales = shift.expected_ending_cash - shift.starting_cash;

                        return (
                            <Card key={shift.id} className="overflow-hidden hover:shadow-md transition-shadow">
                                <CardContent className="p-0">
                                    <div className="flex flex-col md:flex-row border-l-4" style={{ borderLeftColor: isClosed ? (difference < 0 ? '#ef4444' : '#10b981') : '#3b82f6' }}>
                                        <div className="p-4 md:w-1/4 bg-gray-50 flex flex-col justify-center border-r border-gray-100">
                                            <div className="flex justify-between items-start mb-2">
                                                <span className="font-semibold text-gray-900">{shift.full_name || shift.username}</span>
                                                <Badge variant={isClosed ? "outline" : "default"} className={isClosed ? "text-gray-600" : "bg-blue-100 text-blue-700 hover:bg-blue-100"}>
                                                    {isClosed ? 'Closed' : 'Active'}
                                                </Badge>
                                            </div>
                                            <div className="text-sm text-gray-500 flex flex-col gap-1 mt-2">
                                                <div>
                                                    <span className="font-medium">Mulai:</span><br />
                                                    {new Date(shift.start_time).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                                </div>
                                                {shift.end_time && (
                                                    <div>
                                                        <span className="font-medium">Selesai:</span><br />
                                                        {new Date(shift.end_time).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="p-4 md:w-3/4 grid grid-cols-2 md:grid-cols-4 gap-4 items-center">
                                            <div>
                                                <p className="text-xs text-gray-500 mb-1">Modal Awal</p>
                                                <p className="font-medium text-gray-900">Rp {new Intl.NumberFormat('id-ID').format(shift.starting_cash)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 mb-1">Pemasukan Tunai</p>
                                                <p className="font-medium text-green-600">+ Rp {new Intl.NumberFormat('id-ID').format(cashSales)}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 mb-1">Saldo laci akhir (Fisik)</p>
                                                <p className="font-medium text-gray-900 bg-gray-100 px-2 py-1 rounded inline-block">
                                                    {isClosed && shift.actual_ending_cash !== null ? `Rp ${new Intl.NumberFormat('id-ID').format(shift.actual_ending_cash)}` : '-'}
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500 mb-1">Selisih (vs Ekspektasi)</p>
                                                {isClosed ? (
                                                    <div className={`font-semibold ${difference > 0 ? 'text-green-600' : difference < 0 ? 'text-red-600' : 'text-gray-600'}`}>
                                                        {difference > 0 ? '+' : ''}Rp {new Intl.NumberFormat('id-ID').format(difference)}
                                                    </div>
                                                ) : (
                                                    <p className="text-gray-400">-</p>
                                                )}
                                            </div>

                                            {shift.notes && (
                                                <div className="col-span-2 md:col-span-4 mt-2 pt-2 border-t border-gray-100">
                                                    <p className="text-xs text-gray-500 mb-1">Catatan</p>
                                                    <p className="text-sm text-gray-700 bg-yellow-50 p-2 rounded italic text-gray-600">
                                                        "{shift.notes}"
                                                    </p>
                                                </div>
                                            )}

                                            {isClosed && (
                                                <div className="col-span-2 md:col-span-4 pt-2 border-t border-gray-100 flex justify-end">
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleReprintReport(shift.id)}
                                                        disabled={printingShiftId !== null}
                                                        className="flex items-center gap-1.5 border-blue-200 text-blue-700 hover:bg-blue-50"
                                                    >
                                                        {printingShiftId === shift.id ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <Printer className="w-4 h-4" />
                                                        )}
                                                        {printingShiftId === shift.id ? 'Mencetak...' : 'Print Laporan'}
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>
        </div>
    );
};
