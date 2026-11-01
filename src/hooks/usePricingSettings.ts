import { databaseService } from '@/services/databaseService';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DEFAULT_PRICING_ROUNDING, PricingRoundingSettings } from '@/services/productPricing';

const SETTINGS_TABLE = 'app_settings';
const SETTING_KEY = 'pricing_rounding';

interface AppSettingRow {
  id: string;
  key: string;
  value: string | null;
}

// Pastikan nilai dari database selalu lengkap dan bertipe benar; field yang hilang/invalid pakai default
const normalizeSettings = (raw: Partial<PricingRoundingSettings> | null | undefined): PricingRoundingSettings => {
  const mode = raw?.mode === 'up' || raw?.mode === 'down' || raw?.mode === 'nearest' ? raw.mode : DEFAULT_PRICING_ROUNDING.mode;
  const multiple = Number(raw?.multiple);
  const minUnitPrice = Number(raw?.minUnitPrice);
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : DEFAULT_PRICING_ROUNDING.enabled,
    multiple: Number.isFinite(multiple) && multiple > 0 ? multiple : DEFAULT_PRICING_ROUNDING.multiple,
    mode,
    minUnitPrice: Number.isFinite(minUnitPrice) && minUnitPrice >= 0 ? minUnitPrice : DEFAULT_PRICING_ROUNDING.minUnitPrice,
  };
};

const fetchSettingRow = async (): Promise<AppSettingRow | null> => {
  await databaseService.initialize();
  const rows = await databaseService.query<AppSettingRow>(SETTINGS_TABLE, {
    where: { key: SETTING_KEY },
    limit: 1,
  });
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
};

/**
 * Pengaturan pembulatan harga (produk tidak dikunci), disimpan di server agar
 * semua komputer kasir memakai aturan yang sama.
 */
export const usePricingSettings = () => {
  const queryClient = useQueryClient();

  const { data: settings = DEFAULT_PRICING_ROUNDING, isLoading } = useQuery({
    queryKey: ['appSettings', SETTING_KEY],
    queryFn: async () => {
      try {
        const row = await fetchSettingRow();
        if (!row?.value) return DEFAULT_PRICING_ROUNDING;
        return normalizeSettings(JSON.parse(row.value));
      } catch (error) {
        // Tabel belum ada / database tidak tersedia: pakai perilaku default
        console.error('usePricingSettings: gagal memuat pengaturan, pakai default:', error);
        return DEFAULT_PRICING_ROUNDING;
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (newSettings: PricingRoundingSettings) => {
      const value = JSON.stringify(normalizeSettings(newSettings));
      const existing = await fetchSettingRow();
      if (existing) {
        await databaseService.update(SETTINGS_TABLE, existing.id, { value, updated_at: new Date().toISOString() });
      } else {
        await databaseService.create(SETTINGS_TABLE, {
          id: crypto.randomUUID(), // ID eksplisit untuk kompatibilitas SQLite
          key: SETTING_KEY,
          value,
        } as Omit<AppSettingRow, 'id'>);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appSettings', SETTING_KEY] });
    },
  });

  return {
    settings,
    isLoading,
    saveSettings: saveMutation.mutateAsync,
    isSaving: saveMutation.isPending,
  };
};
