import { useQuery } from '@tanstack/react-query';

export interface ShiftHistoryItem {
    id: string;
    user_id: string;
    username: string;
    full_name: string;
    start_time: string;
    end_time: string | null;
    starting_cash: number;
    actual_ending_cash: number | null;
    expected_ending_cash: number;
    status: 'open' | 'closed';
    notes: string | null;
}

export function useShiftHistory() {
    return useQuery({
        queryKey: ['shiftHistory'],
        queryFn: async () => {
            if (!window.electronAPI?.shift) {
                throw new Error('Shift API tidak tersedia');
            }

            const res = await window.electronAPI.shift.getHistory();
            if (res.error) throw new Error(res.error);

            return (res.data || []) as ShiftHistoryItem[];
        },
        refetchInterval: 30000, // Refetch every 30 seconds
    });
}
