import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { databaseService } from '@/services/databaseService';
import { useToast } from '@/hooks/use-toast';

export interface Expense {
    id: string;
    expense_code: string;
    category: string;
    description: string | null;
    amount: number;
    expense_date: string;
    payment_method: string | null;
    recipient: string | null;
    notes: string | null;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

export interface ExpenseInsert {
    expense_code: string;
    category: string;
    description?: string;
    amount: number;
    expense_date: string;
    payment_method?: string;
    recipient?: string;
    notes?: string;
    created_by?: string;
}

export interface ExpenseUpdate {
    category?: string;
    description?: string;
    amount?: number;
    expense_date?: string;
    payment_method?: string;
    recipient?: string;
    notes?: string;
}

// Default expense categories
export const EXPENSE_CATEGORIES = [
    { id: 'atk', name: 'ATK', description: 'Alat Tulis Kantor' },
    { id: 'listrik', name: 'Listrik', description: 'Tagihan listrik' },
    { id: 'air', name: 'Air', description: 'Tagihan air PDAM' },
    { id: 'internet', name: 'Internet', description: 'Tagihan internet' },
    { id: 'gaji', name: 'Gaji', description: 'Gaji karyawan' },
    { id: 'operasional', name: 'Operasional', description: 'Biaya operasional lainnya' },
    { id: 'maintenance', name: 'Maintenance', description: 'Perawatan mesin/peralatan' },
    { id: 'bahan_baku', name: 'Bahan Baku', description: 'Pembelian bahan produksi' },
    { id: 'transport', name: 'Transport', description: 'Biaya transportasi' },
    { id: 'lainnya', name: 'Lainnya', description: 'Pengeluaran lain-lain' },
];

// Helper function to generate expense code
export const generateExpenseCode = async (): Promise<string> => {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `EXP-${dateStr}`;

    try {
        await databaseService.initialize();

        // Get today's expenses to find the next sequence number
        const todayExpenses = await databaseService.query<Expense>('expenses', {
            orderBy: { column: 'created_at', direction: 'desc' }
        });

        // Filter expenses from today
        const expensesToday = todayExpenses.filter(exp =>
            exp.expense_code.startsWith(prefix)
        );

        const nextNum = expensesToday.length + 1;
        return `${prefix}-${String(nextNum).padStart(3, '0')}`;
    } catch (error) {
        console.error('Error generating expense code:', error);
        return `${prefix}-001`;
    }
};

export const useExpenses = () => {
    const { toast } = useToast();
    const queryClient = useQueryClient();

    // Fetch all expenses
    const { data: expenses = [], isLoading, refetch } = useQuery({
        queryKey: ['expenses'],
        queryFn: async () => {
            try {
                await databaseService.initialize();
                const data = await databaseService.query<Expense>('expenses', {
                    orderBy: { column: 'expense_date', direction: 'desc' }
                });
                return data;
            } catch (error) {
                console.error('Error fetching expenses:', error);
                return [];
            }
        },
    });

    // Create expense mutation
    const createExpenseMutation = useMutation({
        mutationFn: async (expenseData: ExpenseInsert) => {
            await databaseService.initialize();
            const result = await databaseService.create('expenses', expenseData);
            return result;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardData'] });
            toast({
                title: 'Berhasil',
                description: 'Pengeluaran berhasil ditambahkan',
            });
        },
        onError: (error) => {
            console.error('Error creating expense:', error);
            toast({
                title: 'Error',
                description: 'Gagal menambahkan pengeluaran',
                variant: 'destructive',
            });
        },
    });

    // Update expense mutation
    const updateExpenseMutation = useMutation({
        mutationFn: async ({ id, data }: { id: string; data: ExpenseUpdate }) => {
            await databaseService.initialize();
            const result = await databaseService.update('expenses', id, {
                ...data,
                updated_at: new Date().toISOString(),
            });
            return result;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardData'] });
            toast({
                title: 'Berhasil',
                description: 'Pengeluaran berhasil diperbarui',
            });
        },
        onError: (error) => {
            console.error('Error updating expense:', error);
            toast({
                title: 'Error',
                description: 'Gagal memperbarui pengeluaran',
                variant: 'destructive',
            });
        },
    });

    // Delete expense mutation
    const deleteExpenseMutation = useMutation({
        mutationFn: async (id: string) => {
            await databaseService.initialize();
            await databaseService.delete('expenses', id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['expenses'] });
            queryClient.invalidateQueries({ queryKey: ['dashboardData'] });
            toast({
                title: 'Berhasil',
                description: 'Pengeluaran berhasil dihapus',
            });
        },
        onError: (error) => {
            console.error('Error deleting expense:', error);
            toast({
                title: 'Error',
                description: 'Gagal menghapus pengeluaran',
                variant: 'destructive',
            });
        },
    });

    return {
        expenses,
        isLoading,
        refetch,
        createExpense: createExpenseMutation.mutate,
        updateExpense: updateExpenseMutation.mutate,
        deleteExpense: deleteExpenseMutation.mutate,
        isCreating: createExpenseMutation.isPending,
        isUpdating: updateExpenseMutation.isPending,
        isDeleting: deleteExpenseMutation.isPending,
    };
};

// Hook to get expenses for a specific date range
export const useExpensesByDateRange = (startDate?: Date, endDate?: Date) => {
    const { data: expenses = [], isLoading } = useQuery({
        queryKey: ['expenses', 'dateRange', startDate?.toISOString(), endDate?.toISOString()],
        queryFn: async () => {
            try {
                await databaseService.initialize();
                const allExpenses = await databaseService.query<Expense>('expenses', {
                    orderBy: { column: 'expense_date', direction: 'desc' }
                });

                if (!startDate && !endDate) return allExpenses;

                return allExpenses.filter(expense => {
                    const expenseDate = new Date(expense.expense_date);
                    if (startDate && expenseDate < startDate) return false;
                    if (endDate && expenseDate > endDate) return false;
                    return true;
                });
            } catch (error) {
                console.error('Error fetching expenses by date range:', error);
                return [];
            }
        },
    });

    return { expenses, isLoading };
};

// Hook to get expense statistics
export const useExpenseStats = (dateRange?: 'today' | 'week' | 'month' | 'year') => {
    const { data: stats, isLoading } = useQuery({
        queryKey: ['expenseStats', dateRange],
        queryFn: async () => {
            try {
                await databaseService.initialize();
                const allExpenses = await databaseService.query<Expense>('expenses', {});

                const now = new Date();
                let filteredExpenses = allExpenses;

                if (dateRange === 'today') {
                    const today = now.toISOString().slice(0, 10);
                    filteredExpenses = allExpenses.filter(e => e.expense_date === today);
                } else if (dateRange === 'week') {
                    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                    filteredExpenses = allExpenses.filter(e => new Date(e.expense_date) >= weekAgo);
                } else if (dateRange === 'month') {
                    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
                    filteredExpenses = allExpenses.filter(e => new Date(e.expense_date) >= monthStart);
                } else if (dateRange === 'year') {
                    const yearStart = new Date(now.getFullYear(), 0, 1);
                    filteredExpenses = allExpenses.filter(e => new Date(e.expense_date) >= yearStart);
                }

                const totalAmount = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
                const byCategory = filteredExpenses.reduce((acc, e) => {
                    acc[e.category] = (acc[e.category] || 0) + Number(e.amount);
                    return acc;
                }, {} as Record<string, number>);

                return {
                    total: totalAmount,
                    count: filteredExpenses.length,
                    byCategory,
                };
            } catch (error) {
                console.error('Error fetching expense stats:', error);
                return { total: 0, count: 0, byCategory: {} };
            }
        },
    });

    return { stats, isLoading };
};
