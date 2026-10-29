import { useState, useCallback, useEffect } from 'react';

export interface Shift {
    id: string;
    user_id: string;
    user_name?: string; // Added for printable report
    start_time: string;
    end_time: string | null;
    starting_cash: number;
    current_cash_sales: number;
    payment_breakdown: Record<string, number>;
    expense_breakdown: Record<string, number>;
    expected_ending_cash: number;
    actual_ending_cash: number | null;
    status: 'open' | 'closed';
    notes: string | null;
}

export function useShift() {
    const [activeShift, setActiveShift] = useState<Shift | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const getCurrentUser = () => {
        try {
            const userStr = sessionStorage.getItem('current_user') || localStorage.getItem('azuro_user');
            if (userStr) {
                return JSON.parse(userStr);
            }
            return null;
        } catch (error) {
            return null;
        }
    };

    const user = getCurrentUser();

    const fetchActiveShift = useCallback(async (): Promise<Shift | null> => {
        if (!user?.id) {
            setActiveShift(null);
            setIsLoading(false);
            return null;
        }

        try {
            setIsLoading(true);
            setError(null);

            // Prevent errors if electronAPI is not available
            if (!(window as any).electronAPI || !(window as any).electronAPI.shift) {
                console.warn('Electron API or Shift API not available');
                setIsLoading(false);
                return null;
            }

            const res = await (window as any).electronAPI.shift.getActive(user.id);

            if (res.error) throw new Error(res.error);

            setActiveShift(res.data || null);
            return res.data || null;
        } catch (err: any) {
            setError(err.message || 'Gagal memuat data shift');
            console.error('Error fetching shift:', err);
            return null;
        } finally {
            setIsLoading(false);
        }
    }, [user?.id]); // Only re-create if user.id changes

    useEffect(() => {
        fetchActiveShift();
    }, [fetchActiveShift]);

    const openShift = async (startingCash: number) => {
        if (!user?.id) return { success: false, error: 'User not logged in' };

        if (!(window as any).electronAPI?.shift) {
            return { success: false, error: 'Shift API tidak tersedia.' };
        }

        try {
            const res = await (window as any).electronAPI.shift.open(user.id, startingCash);
            if (res.error) return { success: false, error: res.error };
            await fetchActiveShift();
            return { success: true, data: res.data };
        } catch (err: any) {
            return { success: false, error: err.message };
        }
    };

    const closeShift = async (actualCash: number, expectedCash: number, notes: string) => {
        if (!activeShift) return { success: false, error: 'Tidak ada shift aktif' };

        const activeShiftData = (window as any).electronAPI?.shift
            ? activeShift
            : activeShift; // Typeguard check

        if (!(window as any).electronAPI?.shift) {
            return { success: false, error: 'Shift API tidak tersedia.' };
        }

        try {
            const res = await (window as any).electronAPI.shift.close(activeShiftData.id, actualCash, expectedCash, notes);
            if (res.error) return { success: false, error: res.error };
            setActiveShift(null);
            return { success: true, data: res.data };
        } catch (err: any) {
            return { success: false, error: err.message };
        }
    };

    return { activeShift, isLoading, error, fetchActiveShift, openShift, closeShift };
}
