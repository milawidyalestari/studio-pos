
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { databaseService } from '@/services/databaseService';
import { useToast } from '@/hooks/use-toast';
import type { Database } from '@/integrations/supabase/types';

type Customer = Database['public']['Tables']['customers']['Row'];
type CustomerInsert = Database['public']['Tables']['customers']['Insert'];

// Kode customer berikutnya dengan format CUST0001, CUST0002, ...
export const generateCustomerCode = async (): Promise<string> => {
  try {
    // Get existing customers to find the next available code
    const existingCustomers = await databaseService.query<Customer>('customers', {
      select: 'kode',
      orderBy: { column: 'kode', direction: 'desc' },
      limit: 1
    });

    let nextNumber = 1;
    if (existingCustomers.length > 0) {
      const lastCode = existingCustomers[0].kode;
      if (lastCode && lastCode.startsWith('CUST')) {
        const numberPart = lastCode.replace('CUST', '');
        const lastNumber = parseInt(numberPart, 10);
        if (!isNaN(lastNumber)) {
          nextNumber = lastNumber + 1;
        }
      }
    }

    return `CUST${nextNumber.toString().padStart(4, '0')}`;
  } catch (error) {
    console.error('Error generating customer code:', error);
    // Fallback to timestamp-based code if query fails
    return `CUST${Date.now().toString().slice(-6)}`;
  }
};

// Cari customer berdasarkan nama (abaikan huruf besar/kecil & spasi di tepi); buat baru jika belum ada.
// Mengembalikan id customer dan apakah customer baru dibuat.
export const findOrCreateCustomerByName = async (name: string): Promise<{ id: string; created: boolean } | null> => {
  const customerName = name.trim();
  if (!customerName) return null;

  const existingCustomers = await databaseService.query<{ id: string; nama: string }>('customers', {
    select: 'id, nama'
  });
  const existing = existingCustomers?.find(
    c => c.nama?.trim().toLowerCase() === customerName.toLowerCase()
  );
  if (existing) return { id: existing.id, created: false };

  const newCustomer = await databaseService.create<{ id: string; kode: string; nama: string }>('customers', {
    kode: await generateCustomerCode(),
    nama: customerName,
  });
  return { id: newCustomer.id, created: true };
};

export const useCustomers = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      return await databaseService.query<Customer>('customers', {
        orderBy: { column: 'nama', direction: 'asc' }
      });
    },
  });

  const createCustomerMutation = useMutation({
    mutationFn: async (customerData: CustomerInsert) => {
      return await databaseService.create<Customer>('customers', customerData);
    },
    onSuccess: (newCustomer) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast({
        title: "Customer created successfully",
        description: `${newCustomer.nama} has been added to the database.`,
      });
      return newCustomer;
    },
    onError: (error) => {
      console.error('Error creating customer:', error);
      toast({
        title: "Error creating customer",
        description: "There was an error saving the customer. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateCustomerMutation = useMutation({
    mutationFn: async ({ id, ...updateData }: { id: string } & Partial<CustomerInsert>) => {
      return await databaseService.update<Customer>('customers', id, updateData);
    },
    onSuccess: (updatedCustomer) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast({
        title: "Customer updated successfully",
        description: `${updatedCustomer.nama} has been updated.`,
      });
    },
    onError: (error) => {
      console.error('Error updating customer:', error);
      toast({
        title: "Error updating customer",
        description: "There was an error updating the customer. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteCustomerMutation = useMutation({
    mutationFn: async (id: string) => {
      await databaseService.delete('customers', id);
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast({
        title: "Customer deleted successfully",
        description: "The customer has been removed from the database.",
      });
    },
    onError: (error) => {
      console.error('Error deleting customer:', error);
      toast({
        title: "Error deleting customer",
        description: "There was an error deleting the customer. Please try again.",
        variant: "destructive",
      });
    },
  });

  return {
    customers,
    isLoading,
    createCustomer: createCustomerMutation.mutateAsync,
    updateCustomer: updateCustomerMutation.mutateAsync,
    deleteCustomer: deleteCustomerMutation.mutateAsync,
    isCreatingCustomer: createCustomerMutation.isPending,
    isUpdatingCustomer: updateCustomerMutation.isPending,
    isDeletingCustomer: deleteCustomerMutation.isPending,
  };
};
