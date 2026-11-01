import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Expense, ExpenseInsert, EXPENSE_CATEGORIES, generateExpenseCode } from '@/hooks/useExpenses';
import { usePaymentTypes } from '@/hooks/usePaymentTypes';
import { Loader2 } from 'lucide-react';

interface ExpenseFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: ExpenseInsert) => void;
    editingExpense?: Expense | null;
    isSubmitting?: boolean;
}

const ExpenseFormModal: React.FC<ExpenseFormModalProps> = ({
    isOpen,
    onClose,
    onSubmit,
    editingExpense,
    isSubmitting = false,
}) => {
    const [formData, setFormData] = useState({
        expense_code: '',
        category: '',
        description: '',
        amount: '',
        expense_date: new Date().toISOString().slice(0, 10),
        payment_method: '',
        recipient: '',
        notes: '',
    });
    const [isLoadingCode, setIsLoadingCode] = useState(false);

    // Fetch payment types from database
    const { data: paymentTypes = [], isLoading: paymentTypesLoading } = usePaymentTypes();

    // Generate expense code when modal opens for new expense
    useEffect(() => {
        const initializeForm = async () => {
            if (isOpen && !editingExpense) {
                setIsLoadingCode(true);
                const code = await generateExpenseCode();
                setFormData({
                    expense_code: code,
                    category: '',
                    description: '',
                    amount: '',
                    expense_date: new Date().toISOString().slice(0, 10),
                    payment_method: '',
                    recipient: '',
                    notes: '',
                });
                setIsLoadingCode(false);
            } else if (isOpen && editingExpense) {
                setFormData({
                    expense_code: editingExpense.expense_code,
                    category: editingExpense.category,
                    description: editingExpense.description || '',
                    amount: String(editingExpense.amount),
                    expense_date: editingExpense.expense_date,
                    payment_method: editingExpense.payment_method || 'cash',
                    recipient: editingExpense.recipient || '',
                    notes: editingExpense.notes || '',
                });
            }
        };

        initializeForm();
    }, [isOpen, editingExpense]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.category || !formData.amount) {
            alert('Kategori dan Jumlah harus diisi!');
            return;
        }

        const expenseData: ExpenseInsert = {
            expense_code: formData.expense_code,
            category: formData.category,
            description: formData.description || undefined,
            amount: parseFloat(formData.amount),
            expense_date: formData.expense_date,
            payment_method: formData.payment_method || undefined,
            recipient: formData.recipient || undefined,
            notes: formData.notes || undefined,
        };

        onSubmit(expenseData);
    };

    const formatCurrency = (value: string) => {
        // Remove non-numeric characters except decimal
        const numericValue = value.replace(/[^\d]/g, '');
        if (!numericValue) return '';

        // Format with thousand separators
        return new Intl.NumberFormat('id-ID').format(parseInt(numericValue));
    };

    const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value.replace(/[^\d]/g, '');
        setFormData({ ...formData, amount: rawValue });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>
                        {editingExpense ? 'Edit Pengeluaran' : 'Tambah Pengeluaran'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Expense Code */}
                    <div className="space-y-2">
                        <Label htmlFor="expense_code">Kode Pengeluaran</Label>
                        <Input
                            id="expense_code"
                            value={isLoadingCode ? 'Generating...' : formData.expense_code}
                            disabled
                            className="bg-gray-100"
                        />
                    </div>

                    {/* Category */}
                    <div className="space-y-2">
                        <Label htmlFor="category">Kategori *</Label>
                        <Select
                            value={formData.category}
                            onValueChange={(value) => setFormData({ ...formData, category: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih kategori" />
                            </SelectTrigger>
                            <SelectContent>
                                {EXPENSE_CATEGORIES.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.name}>
                                        {cat.name} - {cat.description}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Amount */}
                    <div className="space-y-2">
                        <Label htmlFor="amount">Jumlah *</Label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">Rp</span>
                            <Input
                                id="amount"
                                value={formatCurrency(formData.amount)}
                                onChange={handleAmountChange}
                                className="pl-10"
                                placeholder="0"
                            />
                        </div>
                    </div>

                    {/* Date */}
                    <div className="space-y-2">
                        <Label htmlFor="expense_date">Tanggal</Label>
                        <Input
                            id="expense_date"
                            type="date"
                            value={formData.expense_date}
                            onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                        />
                    </div>

                    {/* Description */}
                    <div className="space-y-2">
                        <Label htmlFor="description">Deskripsi</Label>
                        <Input
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Keterangan pengeluaran"
                        />
                    </div>

                    {/* Payment Method */}
                    <div className="space-y-2">
                        <Label htmlFor="payment_method">Metode Pembayaran</Label>
                        <Select
                            value={formData.payment_method}
                            onValueChange={(value) => setFormData({ ...formData, payment_method: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder={paymentTypesLoading ? 'Loading...' : 'Pilih metode'} />
                            </SelectTrigger>
                            <SelectContent>
                                {paymentTypes.map((pt) => (
                                    <SelectItem key={pt.id} value={pt.payment_method}>
                                        {pt.payment_method}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {/* Recipient */}
                    <div className="space-y-2">
                        <Label htmlFor="recipient">Penerima</Label>
                        <Input
                            id="recipient"
                            value={formData.recipient}
                            onChange={(e) => setFormData({ ...formData, recipient: e.target.value })}
                            placeholder="Nama penerima pembayaran"
                        />
                    </div>

                    {/* Notes */}
                    <div className="space-y-2">
                        <Label htmlFor="notes">Catatan</Label>
                        <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="Catatan tambahan (opsional)"
                            rows={2}
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={isSubmitting || isLoadingCode}>
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Menyimpan...
                                </>
                            ) : (
                                editingExpense ? 'Update' : 'Simpan'
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default ExpenseFormModal;
