import React, { useEffect, useContext, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useHasAccess, RoleAccessContext } from '@/context/RoleAccessContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';

// Definisi route dengan permission mapping
const routePermissions = [
  { path: '/dashboard', permission: { menu: 'Dashboard', action: 'view_stats' } },
  { path: '/orderan', permission: { menu: 'Orderan', action: 'view_orders' } },
  { path: '/transaction', permission: { menu: 'Transaction', action: 'view_transactions' } },
  { path: '/cashier', permission: { menu: 'Transaction', action: 'view_transactions' } },
  { path: '/inventory', permission: { menu: 'Inventory', action: 'view_inventory' } },
  { path: '/suppliers', permission: { menu: 'Master Data', action: 'view_suppliers' } },
  { path: '/report', permission: { menu: 'Report', action: 'view_reports' } },
  { path: '/master-data', permission: { menu: 'Master Data', action: 'view_products' } },
  { path: '/settings', permission: { menu: 'Settings', action: 'view_settings' } },
];

interface AutoRedirectProps {
  children: React.ReactNode;
}

export const AutoRedirect: React.FC<AutoRedirectProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const hasAccess = useHasAccess();
  const { userRole, permissions } = useContext(RoleAccessContext);
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    // Hanya redirect jika sedang di root path "/"
    if (location.pathname === '/' && !isRedirecting) {
      setIsRedirecting(true);

      // Get user from localStorage
      const userStr = localStorage.getItem('azuro_user');
      if (!userStr) {
        // Navigate to login using React Router (routes are now flat)
        navigate('/home', { replace: true });
        return;
      }

      const user = JSON.parse(userStr);
      const role = user.role || userRole;

      console.log('🔄 AutoRedirect: Checking access for role:', role);
      console.log('📋 Current userRole from context:', userRole);
      console.log('📋 Current permissions:', permissions);

      // Administrator always goes to dashboard - no delay needed
      if (role === 'Administrator') {
        console.log('✅ Administrator - redirecting to dashboard');
        // Use setTimeout to avoid navigation during render
        setTimeout(() => {
          navigate('/dashboard', { replace: true });
        }, 50);
        return;
      }

      // For non-admin, wait for permissions to be loaded
      // Check if permissions are loaded (userRole should match)
      if (userRole && userRole === role && permissions.length > 0) {
        console.log('🔍 Permissions loaded, checking accessible routes...');

        const firstAccessibleRoute = routePermissions.find(route => {
          const access = hasAccess(route.permission.menu, route.permission.action);
          console.log(`  - ${route.path}: ${access ? '✅' : '❌'}`);
          return access;
        });

        if (firstAccessibleRoute) {
          console.log('✅ Redirecting to:', firstAccessibleRoute.path);
          setTimeout(() => {
            navigate(firstAccessibleRoute.path, { replace: true });
          }, 50);
        } else {
          console.log('❌ No accessible routes found - redirecting to no-access page');
          setTimeout(() => {
            navigate('/no-access', { replace: true });
          }, 50);
        }
      } else if (userRole && userRole === role && permissions.length === 0) {
        // Permissions not loaded yet for non-admin, wait a bit
        console.log('⏳ Waiting for permissions to load...');
        setTimeout(() => {
          setIsRedirecting(false); // Reset to trigger useEffect again
        }, 200);
      }
    }

    // Reset isRedirecting when path changes away from root
    if (location.pathname !== '/' && isRedirecting) {
      setIsRedirecting(false);
    }
  }, [location.pathname, navigate, userRole, permissions, isRedirecting, hasAccess]);

  // Jika sedang di root path, show loading
  if (location.pathname === '/') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Mengarahkan ke halaman yang tersedia...</p>
        </div>
      </div>
    );
  }

  // Jika bukan root path, render children normal
  return <>{children}</>;
};

// Komponen khusus untuk "No Access"
export const NoAccessPage: React.FC = () => {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      console.log('🔄 Starting logout process...');

      // Clear user data only (preserve database config)
      localStorage.removeItem('azuro_user');
      sessionStorage.clear();
      console.log('✅ User data cleared (database config preserved)');

      // Small delay to ensure storage is cleared
      await new Promise(resolve => setTimeout(resolve, 50));

      // Force page reload to login to avoid RequireAuth conflict
      window.location.hash = '/home';
      window.location.reload();

    } catch (error) {
      console.error('❌ Error during logout:', error);
      // Fallback - force reload to login
      window.location.hash = '/home';
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center max-w-md">
        <div className="text-red-500 text-6xl mb-4">🚫</div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">Tidak Ada Akses</h2>
        <p className="text-gray-600 mb-4">
          Anda tidak memiliki izin untuk mengakses halaman apapun dalam sistem ini.
          Silakan hubungi administrator untuk mendapatkan akses.
        </p>
        <button
          onClick={handleLogout}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Logout
        </button>
      </div>
    </div>
  );
};
