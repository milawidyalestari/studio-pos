import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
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
import Advertising from "./pages/Advertising";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import React from 'react';
import { RoleAccessProvider } from '@/context/RoleAccessContext';
import { NativeAppWrapper } from '@/components/NativeAppWrapper';
import { AppRouter } from '@/components/AppRouter';
import { NativeAppProvider } from '@/context/NativeAppContext';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Check if running in Electron
const isElectron = typeof window !== 'undefined' &&
  (window as unknown as { electronAPI?: { app?: { isDev?: boolean } } }).electronAPI?.app?.isDev !== undefined;

// Check if running in development mode
const isDevelopment = process.env.NODE_ENV === 'development';

const App = () => {
  // If running in Electron, use native wrapper with proper flow
  if (isElectron) {
    return (
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <AppProvider>
            <RoleAccessProvider>
              <NativeAppProvider>
                <TooltipProvider>
                  <Toaster />
                  <Sonner />

                  <NativeAppWrapper>
                    <HashRouter>
                      <AppRouter>
                        <Routes>
                          <Route path="/" element={<Navigate to="/home" replace />} />
                          <Route path="/home" element={<Layout><Home /></Layout>} />
                          <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
                          <Route path="/orderan" element={<Layout><Orderan /></Layout>} />
                          <Route path="/transaction" element={<Layout><TransactionPage /></Layout>} />
                          <Route path="/inventory" element={<Layout><Inventory /></Layout>} />
                          <Route path="/report" element={<Layout><Report /></Layout>} />
                          <Route path="/master-data" element={<Layout><MasterData /></Layout>} />
                          <Route path="/settings" element={<Layout><Settings /></Layout>} />
                          <Route path="/cashier" element={<Layout><Cashier /></Layout>} />
                          <Route path="/accounting" element={<Layout><Accounting /></Layout>} />
                          <Route path="/suppliers" element={<Layout><Suppliers /></Layout>} />
                          <Route path="/advertising" element={<Layout><Advertising /></Layout>} />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </AppRouter>
                    </HashRouter>
                  </NativeAppWrapper>
                </TooltipProvider>
              </NativeAppProvider>
            </RoleAccessProvider>
          </AppProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    );
  }

  // For web version, use original App logic
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <RoleAccessProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />

              <HashRouter>
                <Routes>
                  <Route path="/" element={<Navigate to="/home" replace />} />
                  <Route path="/home" element={<Layout><Home /></Layout>} />
                  <Route path="/dashboard" element={<Layout><Dashboard /></Layout>} />
                  <Route path="/orderan" element={<Layout><Orderan /></Layout>} />
                  <Route path="/transaction" element={<Layout><TransactionPage /></Layout>} />
                  <Route path="/inventory" element={<Layout><Inventory /></Layout>} />
                  <Route path="/report" element={<Layout><Report /></Layout>} />
                  <Route path="/master-data" element={<Layout><MasterData /></Layout>} />
                  <Route path="/settings" element={<Layout><Settings /></Layout>} />
                  <Route path="/cashier" element={<Layout><Cashier /></Layout>} />
                  <Route path="/accounting" element={<Layout><Accounting /></Layout>} />
                  <Route path="/suppliers" element={<Layout><Suppliers /></Layout>} />
                  <Route path="/advertising" element={<Layout><Advertising /></Layout>} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </HashRouter>
            </TooltipProvider>
          </RoleAccessProvider>
        </AppProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
