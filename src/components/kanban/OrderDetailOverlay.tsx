import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { useMaterials } from '@/hooks/useMaterials';
import { useOrderStatus } from '@/hooks/useOrderStatus';
import { ChevronDown } from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface OrderDetailOverlayProps {
    isOpen: boolean;
    onClose: () => void;
    order: any;
    onDesignerClick?: () => void;
    employees?: any[];
    onSaveSelections?: (designerId: string | null, statusId: string | null, komputer?: string) => void;
}

export const OrderDetailOverlay: React.FC<OrderDetailOverlayProps> = ({
    isOpen,
    onClose,
    order,
    onDesignerClick,
    employees,
    onSaveSelections
}) => {
    const { materials } = useMaterials();
    const { data: statuses } = useOrderStatus();

    const [selectedDesignerId, setSelectedDesignerId] = React.useState<string | null>(null);
    const [selectedStatusId, setSelectedStatusId] = React.useState<string | null>(null);
    const [selectedKomputer, setSelectedKomputer] = React.useState<string>('');

    React.useEffect(() => {
        if (order) {
            setSelectedDesignerId(order.desainer?.id || order.desainer_id || null);
            setSelectedStatusId(order.status_id?.toString() || order.order_statuses?.id?.toString() || null);
            setSelectedKomputer(order.komputer || '');
        } else {
            setSelectedDesignerId(null);
            setSelectedStatusId(null);
            setSelectedKomputer('');
        }
    }, [order]);

    if (!order) return null;

    const originalDesignerId = order.desainer?.id || order.desainer_id || null;
    const originalStatusId = order.status_id?.toString() || order.order_statuses?.id?.toString() || null;
    const originalKomputer = order.komputer || '';
    const hasChanges = selectedDesignerId !== originalDesignerId || selectedStatusId !== originalStatusId || selectedKomputer !== originalKomputer;

    const tglOrder = order.tanggal || order.created_at;
    const waktuOrder = order.waktu;
    const tglOrderDisplay = tglOrder ? format(new Date(tglOrder), 'dd-MM-yyyy') : '-';
    const waktuOrderDisplay = waktuOrder ? waktuOrder.substring(0, 5) : (tglOrder ? format(new Date(tglOrder), 'HH:mm') : '-');

    const deadline = order.estimasi || order.estimatedDate;
    const estimasiWaktu = order.estimasi_waktu;
    const deadlineDisplay = deadline ? format(new Date(deadline), 'dd-MM-yyyy') : '-';
    const estimasiWaktuDisplay = estimasiWaktu ? estimasiWaktu.substring(0, 5) : (deadline ? format(new Date(deadline), 'HH:mm') : '-');

    // Determine payment status
    // Kolom NUMERIC dari PostgreSQL berupa teks; konversi dulu agar tidak tergabung sebagai string
    const totalAmount = Number(order.total_amount) || 0;
    const paidAmount = (Number(order.down_payment) || 0) + (Number(order.pelunasan) || 0);
    const isPaid = paidAmount >= totalAmount && totalAmount > 0;
    const hasDP = !isPaid && (Number(order.down_payment) || 0) > 0;
    const paymentStatusText = isPaid ? 'Lunas' : (hasDP ? 'DP' : 'Belum Lunas');

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent
                className="sm:max-w-[850px] p-0 overflow-hidden"
                onInteractOutside={(e) => e.preventDefault()}
            >
                <DialogHeader className="p-6 pb-2">
                    <DialogTitle className="text-xl flex items-center gap-2">
                        {order.customer_name || order.customer || 'Unknown Customer'} -
                        <span className="text-gray-600 font-medium">{order.order_number || order.nomor_order}</span>
                    </DialogTitle>
                </DialogHeader>

                <div className="p-6 pt-2">
                    <div className="grid grid-cols-[140px_10px_1fr] gap-y-2 mb-6 text-sm font-semibold">
                        <div>Tgl Order</div><div>:</div><div>{tglOrderDisplay}, {waktuOrderDisplay}</div>
                        <div>Deadline</div><div>:</div><div>{deadlineDisplay}, {estimasiWaktuDisplay}</div>
                        <div>Status Pembayaran</div><div>:</div>
                        <div>
                            {paymentStatusText}
                        </div>
                    </div>

                    <h3 className="font-bold mb-3 text-sm">Item :</h3>

                    <div className="border rounded-md overflow-x-auto overflow-y-auto max-h-[300px]">
                        <table className="w-full text-sm min-w-[600px]">
                            <thead className="bg-gray-50 border-b sticky top-0 z-10 shadow-sm shadow-gray-200">
                                <tr>
                                    <th className="py-2 px-3 text-left border-r font-bold w-[30%] bg-gray-50">Deskripsi</th>
                                    <th className="py-2 px-3 text-left border-r font-bold w-[20%] bg-gray-50">Bahan</th>
                                    <th className="py-0 px-0 text-center border-r font-bold w-[20%] bg-gray-50 p-0 text-gray-900 border-b-0 m-0">
                                        <div className="border-b py-1 h-[28px] overflow-hidden">Ukuran</div>
                                        <div className="grid grid-cols-2 text-xs border-t-0 p-0 m-0 h-[26px]">
                                            <div className="border-r py-1 bg-gray-50">lebar (cm)</div>
                                            <div className="py-1 bg-gray-50">Tinggi (cm)</div>
                                        </div>
                                    </th>
                                    <th className="py-2 px-3 text-center border-r font-bold w-[10%] bg-gray-50">Qty</th>
                                    <th className="py-2 px-3 text-left font-bold w-[20%] bg-gray-50">Finishing</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(order.order_items || order.items || []).map((item: any, idx: number) => {
                                    // Handle both joined and raw item structures
                                    const desc = item.nama_item || item.item_name || item.name || '-';
                                    const keterangan = item.keterangan || '';
                                    const description = item.description || '';
                                    const bahan = item.bahan || item.material_id || '-';

                                    const materialObj = materials.find(m => m.kode === bahan || m.id === bahan);
                                    const displayedBahan = materialObj ? materialObj.nama : bahan;

                                    const l = item.ukuran_p || item.panjang || '-';
                                    const t = item.ukuran_l || item.lebar || '-';
                                    const fin = item.finishing || item.finishing_id || '-';
                                    const qty = item.quantity || item.qty || item.jumlah || '-';

                                    return (
                                        <tr key={idx} className="border-b last:border-0 hover:bg-gray-50/50">
                                            <td className="py-2 px-3 border-r align-top text-gray-800">
                                                {description && <div className="text-gray-900 font-medium whitespace-pre-line">{description}</div>}
                                                {keterangan && <div className="text-gray-500 text-xs italic mt-0.5">{keterangan}</div>}
                                            </td>
                                            <td className="py-2 px-3 border-r align-top text-gray-800">{displayedBahan}</td>
                                            <td className="py-0 px-0 border-r align-top relative">
                                                <div className="grid grid-cols-2 h-full absolute inset-0">
                                                    <div className="border-r flex items-center justify-center font-bold text-gray-800">
                                                        {l}
                                                    </div>
                                                    <div className="flex items-center justify-center font-bold text-gray-800">
                                                        {t}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-2 px-3 align-top text-center font-bold text-gray-800 border-r">{qty}</td>
                                            <td className="py-2 px-3 align-top font-bold text-gray-800">{fin}</td>
                                        </tr>
                                    );
                                })}
                                {(!order.order_items || order.order_items.length === 0) && (!order.items || order.items.length === 0) && (
                                    <tr>
                                        <td colSpan={5} className="py-4 text-center text-gray-500">Tidak ada item</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-8 flex justify-end gap-2 items-center flex-wrap">
                        {/* [Designer] [Komputer] [Status] [Simpan] */}

                        {/* Designer dropdown */}
                        {onSaveSelections && employees ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="border-gray-500 text-gray-800 hover:bg-gray-100 flex items-center gap-2">
                                        {employees.find(e => e.id === selectedDesignerId)?.nama || employees.find(e => e.id === (order.desainer?.id || order.desainer_id))?.nama || 'Pilih Designer'} <ChevronDown className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px] max-h-[300px] overflow-y-auto">
                                    {employees.filter(emp => emp.posisi?.toLowerCase().includes('desain') || emp.posisi?.toLowerCase().includes('design')).map((emp) => (
                                        <DropdownMenuItem
                                            key={emp.id}
                                            onClick={() => setSelectedDesignerId(emp.id)}
                                            className="cursor-pointer"
                                        >
                                            {emp.nama}
                                        </DropdownMenuItem>
                                    ))}
                                    {employees.filter(emp => emp.posisi?.toLowerCase().includes('desain') || emp.posisi?.toLowerCase().includes('design')).length === 0 && (
                                        <DropdownMenuItem disabled>
                                            Tidak ada designer
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Button variant="outline" className="w-24 border-gray-500 text-gray-800 hover:bg-gray-100" onClick={() => {
                                if (onDesignerClick) {
                                    onClose();
                                    onDesignerClick();
                                }
                            }}>
                                Designer
                            </Button>
                        )}

                        {onSaveSelections && (
                            <Input
                                value={selectedKomputer}
                                onChange={(e) => setSelectedKomputer(e.target.value)}
                                placeholder="Komputer"
                                className="w-[95px] h-10 border-gray-500 text-gray-800 font-semibold px-2 text-center focus:placeholder-transparent"
                            />
                        )}

                        {/* Status dropdown */}
                        {onSaveSelections && statuses ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" className="border-gray-500 text-gray-800 hover:bg-gray-100 flex items-center gap-2">
                                        <div className="flex items-center gap-1.5">
                                            <span>
                                                {statuses.find(s => s.id.toString() === selectedStatusId)?.name || order.order_statuses?.name || 'Status'}
                                            </span>
                                        </div>
                                        <ChevronDown className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px] max-h-[300px] overflow-y-auto">
                                    {statuses.map((status) => (
                                        <DropdownMenuItem
                                            key={status.id}
                                            onClick={() => setSelectedStatusId(status.id.toString())}
                                            className="cursor-pointer flex items-center gap-2"
                                        >
                                            <div
                                                className="w-2.5 h-2.5 rounded-full"
                                                style={{ backgroundColor: status.color || '#ccc' }}
                                            />
                                            {status.name}
                                        </DropdownMenuItem>
                                    ))}
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : null}

                        {/* Simpan */}
                        {onSaveSelections && (
                            <Button
                                className={hasChanges ? "bg-[#0050C8] hover:bg-[#003a9b] text-white" : "bg-gray-300 text-gray-500 cursor-not-allowed"}
                                disabled={!hasChanges}
                                onClick={() => {
                                    if (hasChanges) {
                                        onSaveSelections(selectedDesignerId, selectedStatusId, selectedKomputer);
                                    }
                                }}
                            >
                                Simpan
                            </Button>
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
