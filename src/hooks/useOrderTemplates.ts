import { databaseService } from '@/services/databaseService';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export interface OrderTemplateData {
  jasaDesain: string;
  biayaLain: string;
  discount: number;
  ppn: number;
  outdoor: boolean;
  laserPrinting: boolean;
  mugNota: boolean;
  notes: string;
  paymentType: string;
  taxChecked: boolean;
}

export interface OrderTemplateItem {
  bahan: string;
  item: string;
  ukuran: { panjang: string; lebar: string };
  quantity: string;
  finishing: string;
  subTotal: number;
  notes?: string;
}

export interface OrderTemplate {
  id: string;
  name: string;
  formData: OrderTemplateData;
  orderList: OrderTemplateItem[];
}

export const useOrderTemplates = () => {
  const queryClient = useQueryClient();

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['orderTemplates'],
    queryFn: async () => {
      // Internal helper for LS migration
      const getMigratedLSData = () => {
        const oldData = localStorage.getItem('studio_pos_order_templates');
        if (oldData) {
          try {
            const parsed = JSON.parse(oldData);
            if (Array.isArray(parsed) && parsed.length > 0) {
               console.log('useOrderTemplates: Found old templates in localStorage directly:', parsed);
               return parsed.map(t => ({
                  id: t.id || crypto.randomUUID(),
                  name: t.name || 'Untitled Template',
                  formData: t.formData || {},
                  orderList: t.orderList || []
               }));
            }
          } catch (e) {
            console.error('useOrderTemplates: Error parsing old LS data:', e);
          }
        }
        return null;
      };

      try {
        await databaseService.initialize();
        const rawTemplates = await databaseService.query<any>('order_templates');
        
        console.log('useOrderTemplates: rawTemplates from databaseService:', rawTemplates);
        
        // CASE: Table exists but is empty -> Check LS
        if (Array.isArray(rawTemplates) && rawTemplates.length === 0) {
          const lsData = getMigratedLSData();
          if (lsData) return lsData;
          return [];
        }

        // CASE: Table doesn't exist or query failed (non-array return) -> Check LS
        if (!rawTemplates || !Array.isArray(rawTemplates)) {
          const lsData = getMigratedLSData();
          if (lsData) return lsData;
          return [];
        }
        
        return rawTemplates.map((t) => {
          try {
            // Flexible check for both snake_case (SQLite) and camelCase (Old LS)
            let formData = {};
            if (t.formData) {
              formData = typeof t.formData === 'string' ? JSON.parse(t.formData) : t.formData;
            } else if (t.form_data) {
              formData = typeof t.form_data === 'string' ? JSON.parse(t.form_data) : t.form_data;
            }

            let orderList = [];
            if (t.orderList) {
              orderList = typeof t.orderList === 'string' ? JSON.parse(t.orderList) : t.orderList;
            } else if (t.order_list) {
              orderList = typeof t.order_list === 'string' ? JSON.parse(t.order_list) : t.order_list;
            }
            
            return {
              id: t.id || crypto.randomUUID(),
              name: t.name || 'Untitled Template',
              formData,
              orderList,
            };
          } catch (e) {
            console.error('useOrderTemplates: Error parsing individual template:', t, e);
            return null;
          }
        }).filter(Boolean) as OrderTemplate[];
      } catch (error) {
        console.error('useOrderTemplates: Critical error in queryFn, attempting LS fallback:', error);
        const lsData = getMigratedLSData();
        return lsData || [];
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async ({ name, formData, orderList }: { name: string; formData: any; orderList: any[] }) => {
      await databaseService.initialize();
      
      const newTemplate = {
        id: crypto.randomUUID(), // Provide ID for SQLite compatibility
        name,
        form_data: JSON.stringify({
          jasaDesain: formData.jasaDesain || '',
          biayaLain: formData.biayaLain || '',
          discount: formData.discount || 0,
          ppn: formData.ppn || 10,
          outdoor: formData.outdoor || false,
          laserPrinting: formData.laserPrinting || false,
          mugNota: formData.mugNota || false,
          notes: formData.notes || '',
          paymentType: formData.paymentType || '',
          taxChecked: formData.taxChecked || false,
        }),
        order_list: JSON.stringify(orderList.map((item) => ({
          bahan: item.bahan,
          item: item.item,
          ukuran: { ...item.ukuran },
          quantity: item.quantity,
          finishing: item.finishing,
          subTotal: item.subTotal,
          notes: item.notes,
        }))),
      };

      const result = await databaseService.create('order_templates', newTemplate as any);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orderTemplates'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await databaseService.initialize();
      await databaseService.delete('order_templates', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orderTemplates'] });
    },
  });

  return {
    templates,
    isLoading,
    saveTemplate: (name: string, formData: any, orderList: any[]) => saveMutation.mutate({ name, formData, orderList }),
    deleteTemplate: (id: string) => deleteMutation.mutate(id),
  };
};
