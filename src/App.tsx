
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, useNavigate } from "react-router-dom";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import { AppProvider } from "@/app/providers/AppContext";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Orderan from "./pages/Orderan";
import TransactionPage from "./pages/Transaction";
import Inventory from "./pages/Inventory";
import Report from "./pages/Report";
import MasterData from "./pages/MasterData";
import Settings from "./pages/Settings";
import Cashier from "./pages/Cashier";
import Accounting from "./pages/Accounting";
import Suppliers from "./pages/Suppliers";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Login from './pages/Login';
import React from 'react';
import { RoleAccessProvider } from '@/context/RoleAccessContext';
import { useDatabaseInit } from '@/hooks/use-database-init';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { AutoRedirect, NoAccessPage } from '@/components/AutoRedirect';
import { ROUTES } from '@/utils/constants';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Komponen proteksi route
function RequireAuth({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const isLoggedIn = Boolean(localStorage.getItem('azuro_user'));

  React.useEffect(() => {
    if (!isLoggedIn) {
      // Now we can use navigate() since routes are flat
      navigate('/home', { replace: true });
    }
  }, [isLoggedIn, navigate]);

  if (!isLoggedIn) {
    return null;
  }

  return <>{children}</>;
}

// Database initialization component
function DatabaseInitializer({ children }: { children: React.ReactNode }) {
  const { isInitialized, isInitializing, error, dbInfo } = useDatabaseInit();

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Initializing database...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-md">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Database Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="mt-4 text-gray-600">Setting up database...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {children}
      {/* Database status indicator */}
      {dbInfo && (
        <div className="fixed bottom-4 right-4 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs text-gray-600 shadow-lg">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${dbInfo.isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span>{dbInfo.type} ({dbInfo.mode})</span>
          </div>
        </div>
      )}
    </>
  );
}

const App = () => {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <RoleAccessProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />

              <DatabaseInitializer>
                <HashRouter>
                  <Routes>
                    {/* Home route - login page, tidak memerlukan auth */}
                    <Route path="/home" element={<Login />} />

                    {/* Root redirect to home */}
                    <Route
                      path="/"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Home />
                          </Layout>
                        </RequireAuth>
                      }
                    />

                    {/* Protected routes dengan Layout */}
                    <Route
                      path="/dashboard"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Dashboard />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/orderan"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Orderan />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/transaction"
                      element={
                        <RequireAuth>
                          <Layout>
                            <TransactionPage />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/inventory"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Inventory />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/report"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Report />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/master-data"
                      element={
                        <RequireAuth>
                          <Layout>
                            <MasterData />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Settings />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/cashier"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Cashier />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/accounting"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Accounting />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/suppliers"
                      element={
                        <RequireAuth>
                          <Layout>
                            <Suppliers />
                          </Layout>
                        </RequireAuth>
                      }
                    />
                    <Route
                      path="/no-access"
                      element={
                        <RequireAuth>
                          <Layout>
                            <NoAccessPage />
                          </Layout>
                        </RequireAuth>
                      }
                    />

                    {/* 404 route */}
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </HashRouter>
              </DatabaseInitializer>
            </TooltipProvider>
          </RoleAccessProvider>
        </AppProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
