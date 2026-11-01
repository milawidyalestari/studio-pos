import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNativeApp } from '@/context/NativeAppContext';

interface AppRouterProps {
  children: React.ReactNode;
}

export const AppRouter: React.FC<AppRouterProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { appState, currentUser } = useNativeApp();

  // Note: "/" route is already configured to show Home page in AppNative.tsx
  // No automatic redirect needed - user will stay on Home after login
  useEffect(() => {
    if (appState === 'ready' && currentUser) {
      console.log('✅ User logged in, staying on current page:', location.pathname);
    }
  }, [appState, currentUser, location.pathname]);

  return <>{children}</>;
};

export default AppRouter;
