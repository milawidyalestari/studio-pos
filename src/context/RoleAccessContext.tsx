import React, { createContext, useContext, useState, useEffect } from 'react';
import { databaseService } from '@/services/databaseService';

interface Permission {
  menu: string;
  action: string;
  allowed: boolean;
}

interface RoleAccessContextType {
  permissions: Permission[];
  userRole: string;
  refresh: (role: string) => Promise<void>;
}

export const RoleAccessContext = createContext<RoleAccessContextType>({ permissions: [], userRole: '', refresh: async () => {} });

export function RoleAccessProvider({ children }: { children: React.ReactNode }) {
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [userRole, setUserRole] = useState('');

  // Fetch permissions saat login atau role berubah
  const refresh = async (role: string) => {
    console.log('🔄 Refreshing permissions for role:', role);
    setUserRole(role);
    
    // For Administrator, give full access without database check
    if (role === 'Administrator') {
      console.log('✅ Administrator role - full access granted');
      setPermissions([]); // Empty array, but hasAccess will handle this
      return;
    }
    
    try {
      // Use databaseService instead of supabase directly
      const data = await databaseService.query('role_permissions', {
        select: 'menu, action, allowed',
        where: { role: role, allowed: true }
      });
      
      console.log(`✅ Loaded ${data?.length || 0} permissions for role: ${role}`, data);
      setPermissions((data || []) as Permission[]);
      
    } catch (error) {
      console.error('❌ Fatal error in refresh:', error);
      
      // For non-admin roles, deny all access on error (security first)
      // User should configure permissions properly in database
      console.warn(`⚠️ No permissions found for role: ${role}. Access denied.`);
      setPermissions([]);
    }
  };

  // Tambahkan efek untuk inisialisasi dari localStorage saat mount
  React.useEffect(() => {
    const userStr = localStorage.getItem('azuro_user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.role) {
          refresh(user.role);
        }
      } catch (error) {
        console.error('Error parsing user from localStorage:', error);
        // Clear invalid data
        setPermissions([]);
        setUserRole('');
      }
    } else {
      // No user found - clear permissions
      console.log('⚠️ No user found in localStorage, clearing permissions');
      setPermissions([]);
      setUserRole('');
    }
  }, []);

  return (
    <RoleAccessContext.Provider value={{ permissions, userRole, refresh }}>
      {children}
    </RoleAccessContext.Provider>
  );
}

export function useHasAccess() {
  const { permissions, userRole } = useContext(RoleAccessContext);
  return (menu: string, action: string) => {
    // Administrator always has access (even if permissions array is empty due to DB error)
    if (userRole === 'Administrator') {
      return true;
    }
    
    // If no permissions loaded (database error), deny access for non-admin
    if (permissions.length === 0) {
      return false;
    }
    
    // Check specific permission
    const hasPermission = permissions.some(
      (perm) => perm.menu === menu && perm.action === action && perm.allowed
    );
    
    return hasPermission;
  };
} 