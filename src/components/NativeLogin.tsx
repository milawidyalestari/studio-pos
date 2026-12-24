import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, ArrowRight, Loader2, AlertCircle, Lock, UserRound, Database } from 'lucide-react';
import { nativeDatabaseService } from '@/services/nativeDatabaseService';
import { authService } from '@/services/authService';
import { APP_CONFIG } from '@/utils/constants';
import { AuthShell, AuthCard, BrandHeader, AuthFooter } from './auth/AuthShell';

interface User {
  id: string;
  username: string;
  password: string;
  email: string;
  role: string;
  full_name: string;
  is_active: boolean;
}

interface NativeLoginProps {
  onLoginSuccess: (user: User) => void;
  onSetupRequired?: () => void;
  onResetSetup?: () => void;
}

export const NativeLogin: React.FC<NativeLoginProps> = ({
  onLoginSuccess,
  onSetupRequired,
  onResetSetup
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFirstRun, setIsFirstRun] = useState(false);

  useEffect(() => {
    checkFirstRun();
  }, []);

  const checkFirstRun = async () => {
    try {
      const detectionResult = await nativeDatabaseService.detectDatabase();
      setIsFirstRun(detectionResult.isFirstRun);

      if (detectionResult.isFirstRun && onSetupRequired) {
        onSetupRequired();
      }
    } catch (error) {
      console.error('Failed to check first run:', error);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      setError('Masukkan username dan password');
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Use authService for universal authentication
      console.log('🔐 Attempting login with authService...');
      const result = await authService.login({ username, password });

      if (!result.success) {
        setError(result.error || 'Username atau password salah');
        return;
      }

      if (!result.user) {
        setError('Data pengguna tidak ditemukan');
        return;
      }

      // Store current user in session
      authService.saveUser(result.user);
      onLoginSuccess(result.user);
    } catch (error) {
      console.error('Login failed:', error);
      setError('Login gagal. Silakan coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };



  const handleResetSetup = () => {
    // Clear all setup-related localStorage data
    localStorage.removeItem('database_setup_completed');
    localStorage.removeItem('database_setup_date');
    localStorage.removeItem('database_setup_skipped');
    localStorage.removeItem('database_config');

    // Call the reset callback if provided
    if (onResetSetup) {
      onResetSetup();
    }
  };

  if (isFirstRun) {
    return (
      <AuthShell transparent>
        <AuthCard>
          <BrandHeader />

          <div className="mb-5 text-center">
            <h2 className="text-[17px] font-bold text-slate-900">Selamat datang di {APP_CONFIG.APP_NAME}</h2>
            <p className="mt-1 text-[13px] text-slate-500">
              Sepertinya ini pertama kalinya aplikasi dijalankan di komputer ini.
            </p>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#0050C8]" />
            <p className="text-[13px] leading-relaxed text-slate-700">
              Lakukan setup database terlebih dahulu sebelum login.
            </p>
          </div>

          {onSetupRequired && (
            <Button
              onClick={onSetupRequired}
              className="mt-5 h-12 w-full rounded-xl text-[15px] font-bold shadow-[0_10px_22px_rgba(0,80,200,0.3)]"
            >
              Mulai Setup
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          )}

          <AuthFooter />
        </AuthCard>
      </AuthShell>
    );
  }

  return (
    <AuthShell transparent>
      <AuthCard>
        <BrandHeader />

        <div className="mb-5 text-center">
          <h2 className="text-[17px] font-bold text-slate-900">Masuk ke akun Anda</h2>
          <p className="mt-1 text-[13px] text-slate-500">
            Masukkan kredensial Anda untuk mengakses aplikasi
          </p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          {/* Username */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="username" className="text-[13px] font-semibold text-slate-700">
              Username
            </label>
            <div className="relative flex items-center">
              <UserRound className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <Input
                id="username"
                type="text"
                placeholder="Masukkan username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                autoFocus
                required
                className="h-12 rounded-xl border-slate-200 bg-white pl-10 text-sm"
              />
            </div>
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-[13px] font-semibold text-slate-700">
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                required
                className="h-12 rounded-xl border-slate-200 bg-white pl-10 pr-12 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Pesan error */}
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Tombol masuk */}
          <Button
            type="submit"
            disabled={isLoading}
            className="mt-1 h-12 w-full rounded-xl text-[15px] font-bold shadow-[0_10px_22px_rgba(0,80,200,0.3)]"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                Masuk
                <ArrowRight className="ml-2 h-5 w-5" />
              </>
            )}
          </Button>
        </form>

        <AuthFooter />
      </AuthCard>
    </AuthShell>
  );
};

export default NativeLogin;
