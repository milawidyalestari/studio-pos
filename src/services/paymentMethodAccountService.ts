/**
 * Payment Method Account Service
 * 
 * Service untuk mengelola mapping tipe pembayaran ke akun akuntansi
 */

import { databaseService } from '@/services/databaseService';

// Helper to get database API
const getDB = () => {
  if (typeof window !== 'undefined' && window.electronAPI?.database) {
    return window.electronAPI.database;
  }
  return null;
};

export interface PaymentMethodAccount {
  id: string;
  payment_method: string;
  account_id: string;
  account_code: string;
  account_name: string;
  is_active: boolean;
  description?: string;
  account_type?: string;
  parent_account_id?: string;
  
  // Debit account details
  debit_account_id?: string;
  debit_account_code?: string;
  debit_account_name?: string;
  debit_account_type?: string;
  
  // Credit account details
  credit_account_id?: string;
  credit_account_code?: string;
  credit_account_name?: string;
  credit_account_type?: string;
  
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentMethodAccountData {
  payment_method: string;
  debit_account_code: string;
  credit_account_code: string;
  description?: string;
}

export interface UpdatePaymentMethodAccountData {
  debit_account_code: string;
  credit_account_code: string;
  description?: string;
}

export class PaymentMethodAccountService {
  
  /**
   * Get all payment method accounts
   */
  async getPaymentMethodAccounts(): Promise<{ data: PaymentMethodAccount[] | null; error: any }> {
    try {
      const db = getDB();
      if (!db) {
        return { data: null, error: new Error('Database not available') };
      }

      // Query payment_types table instead of payment_method_accounts
      const paymentTypes = await db.query('payment_types', {});
      
      if (!paymentTypes || !Array.isArray(paymentTypes)) {
        return { data: [], error: null };
      }

      // Get account details for each payment type
      const data = await Promise.all(paymentTypes.map(async (pt: any) => {
        if (!pt.account_id) {
          return null;
        }

        const accounts = await db.query('chart_of_accounts', {
          where: { id: pt.account_id }
        });

        const account = accounts?.[0];
        if (!account) {
          return null;
        }

        return {
          id: pt.id,
          payment_method: pt.payment_method || pt.type,
          account_id: account.id,
          account_code: account.account_code,
          account_name: account.account_name,
          account_type: account.account_type,
          is_active: true,
          created_at: pt.created_at || new Date().toISOString(),
          updated_at: pt.updated_at || new Date().toISOString()
        };
      }));

      // Filter out nulls and sort by payment_method
      const filtered = data.filter(Boolean) as PaymentMethodAccount[];
      filtered.sort((a, b) => a.payment_method.localeCompare(b.payment_method));

      return { data: filtered, error: null };
    } catch (error) {
      console.error('Error in getPaymentMethodAccounts:', error);
      return { data: null, error };
    }
  }

  /**
   * Get payment method account by payment method
   */
  async getPaymentMethodAccount(paymentMethod: string): Promise<{ data: PaymentMethodAccount | null; error: any }> {
    try {
      const { data, error } = await supabase
        .from('v_payment_method_accounts')
        .select('*')
        .eq('payment_method', paymentMethod)
        .eq('is_active', true)
        .single();

      if (error) {
        console.error('Error fetching payment method account:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in getPaymentMethodAccount:', error);
      return { data: null, error };
    }
  }

  /**
   * Create new payment method account mapping
   */
  async createPaymentMethodAccount(data: CreatePaymentMethodAccountData): Promise<{ data: PaymentMethodAccount | null; error: any }> {
    try {
      const { data: result, error } = await supabase.rpc('update_payment_method_account', {
        p_payment_method: data.payment_method,
        p_debit_account_code: data.debit_account_code,
        p_credit_account_code: data.credit_account_code,
        p_description: data.description || null
      });

      if (error) {
        console.error('Error creating payment method account:', error);
        return { data: null, error };
      }

      // Fetch the created record
      const { data: created, error: fetchError } = await this.getPaymentMethodAccount(data.payment_method);
      return { data: created, error: fetchError };
    } catch (error) {
      console.error('Error in createPaymentMethodAccount:', error);
      return { data: null, error };
    }
  }

  /**
   * Update payment method account mapping
   */
  async updatePaymentMethodAccount(paymentMethod: string, data: UpdatePaymentMethodAccountData): Promise<{ data: PaymentMethodAccount | null; error: any }> {
    try {
      const db = getDB();
      if (!db) {
        return { data: null, error: new Error('Database not available') };
      }

      // Get debit account details
      const debitAccounts = await db.query('chart_of_accounts', {
        where: { account_code: data.debit_account_code, is_active: true }
      });
      
      if (!debitAccounts || debitAccounts.length === 0) {
        return { data: null, error: new Error(`Debit account with code ${data.debit_account_code} not found`) };
      }

      // Get credit account details
      const creditAccounts = await db.query('chart_of_accounts', {
        where: { account_code: data.credit_account_code, is_active: true }
      });
      
      if (!creditAccounts || creditAccounts.length === 0) {
        return { data: null, error: new Error(`Credit account with code ${data.credit_account_code} not found`) };
      }

      const debitAccount = debitAccounts[0];
      const creditAccount = creditAccounts[0];

      // Update payment_method_accounts table
      const updateData = {
        debit_account_id: debitAccount.id,
        debit_account_code: debitAccount.account_code,
        debit_account_name: debitAccount.account_name,
        credit_account_id: creditAccount.id,
        credit_account_code: creditAccount.account_code,
        credit_account_name: creditAccount.account_name,
        description: data.description || null,
        updated_at: new Date().toISOString()
      };

      // Get existing record
      const existing = await db.query('payment_method_accounts', {
        where: { payment_method: paymentMethod }
      });

      if (existing && existing.length > 0) {
        // Update existing record
        await db.update('payment_method_accounts', existing[0].id, updateData);
      } else {
        // Create new record
        await db.create('payment_method_accounts', {
          payment_method: paymentMethod,
          ...updateData,
          is_active: true
        });
      }

      // Fetch the updated record
      const updated = await db.query('payment_method_accounts', {
        where: { payment_method: paymentMethod }
      });

      return { data: updated[0] || null, error: null };
    } catch (error) {
      console.error('Error in updatePaymentMethodAccount:', error);
      return { data: null, error };
    }
  }

  /**
   * Toggle active status of payment method account
   */
  async togglePaymentMethodAccountStatus(paymentMethod: string): Promise<{ data: PaymentMethodAccount | null; error: any }> {
    try {
      // First get current status
      const { data: current, error: fetchError } = await this.getPaymentMethodAccount(paymentMethod);
      if (fetchError || !current) {
        return { data: null, error: fetchError || new Error('Payment method not found') };
      }

      // Toggle status
      const { data, error } = await supabase
        .from('payment_method_accounts')
        .update({ 
          is_active: !current.is_active,
          updated_at: new Date().toISOString()
        })
        .eq('payment_method', paymentMethod)
        .select()
        .single();

      if (error) {
        console.error('Error toggling payment method account status:', error);
        return { data: null, error };
      }

      return { data, error: null };
    } catch (error) {
      console.error('Error in togglePaymentMethodAccountStatus:', error);
      return { data: null, error };
    }
  }

  /**
   * Delete payment method account mapping
   */
  async deletePaymentMethodAccount(paymentMethod: string): Promise<{ error: any }> {
    try {
      const { error } = await supabase
        .from('payment_method_accounts')
        .delete()
        .eq('payment_method', paymentMethod);

      if (error) {
        console.error('Error deleting payment method account:', error);
        return { error };
      }

      return { error: null };
    } catch (error) {
      console.error('Error in deletePaymentMethodAccount:', error);
      return { error };
    }
  }

  /**
   * Get available payment methods (not yet mapped)
   */
  async getAvailablePaymentMethods(): Promise<{ data: string[] | null; error: any }> {
    try {
      // Get all possible payment methods from orders
      const { data: orderMethods, error: orderError } = await supabase
        .from('orders')
        .select('payment_type')
        .not('payment_type', 'is', null);

      if (orderError) {
        console.error('Error fetching order payment methods:', orderError);
        return { data: null, error: orderError };
      }

      // Get already mapped payment methods
      const { data: mappedMethods, error: mappedError } = await supabase
        .from('payment_method_accounts')
        .select('payment_method');

      if (mappedError) {
        console.error('Error fetching mapped payment methods:', mappedError);
        return { data: null, error: mappedError };
      }

      // Extract unique payment methods from orders
      const allMethods = new Set(orderMethods?.map(o => o.payment_type).filter(Boolean) || []);
      
      // Remove already mapped methods
      const mappedSet = new Set(mappedMethods?.map(m => m.payment_method) || []);
      const availableMethods = Array.from(allMethods).filter(method => !mappedSet.has(method));

      return { data: availableMethods, error: null };
    } catch (error) {
      console.error('Error in getAvailablePaymentMethods:', error);
      return { data: null, error };
    }
  }

  /**
   * Get debit/credit accounts for specific payment method
   */
  async getDebitCreditAccountsForPaymentMethod(paymentMethod: string): Promise<{ data: { 
    debit_account_id: string; 
    debit_account_code: string; 
    debit_account_name: string;
    credit_account_id: string;
    credit_account_code: string;
    credit_account_name: string;
  } | null; error: any }> {
    try {
      const { data, error } = await supabase.rpc('get_debit_credit_accounts_for_payment_method', {
        p_payment_method: paymentMethod
      });

      if (error) {
        console.error('Error getting debit/credit accounts for payment method:', error);
        return { data: null, error };
      }

      return { data: data?.[0] || null, error: null };
    } catch (error) {
      console.error('Error in getDebitCreditAccountsForPaymentMethod:', error);
      return { data: null, error };
    }
  }

  /**
   * Get account for specific payment method (legacy - for backward compatibility)
   */
  async getAccountForPaymentMethod(paymentMethod: string): Promise<{ data: { account_id: string; account_code: string; account_name: string } | null; error: any }> {
    try {
      const { data, error } = await this.getDebitCreditAccountsForPaymentMethod(paymentMethod);
      
      if (error || !data) {
        return { data: null, error };
      }

      // Return debit account for backward compatibility
      return { 
        data: {
          account_id: data.debit_account_id,
          account_code: data.debit_account_code,
          account_name: data.debit_account_name
        }, 
        error: null 
      };
    } catch (error) {
      console.error('Error in getAccountForPaymentMethod:', error);
      return { data: null, error };
    }
  }
}

// Export singleton instance
export const paymentMethodAccountService = new PaymentMethodAccountService();
