import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, AlertCircle, Database, HardDrive, Cloud, Loader2 } from 'lucide-react';
import { AuthShell, AuthCard, BrandLogo, authDragRegion } from './auth/AuthShell';
import { APP_CONFIG } from '@/utils/constants';
import { nativeDatabaseService, DatabaseDetectionResult } from '@/services/nativeDatabaseService';

interface NativeDatabaseStatusProps {
  onSetupComplete?: () => void;
}

export const NativeDatabaseStatus: React.FC<NativeDatabaseStatusProps> = ({ onSetupComplete }) => {
  const [detectionResult, setDetectionResult] = useState<DatabaseDetectionResult | null>(null);
  const [isDetecting, setIsDetecting] = useState(true);
  const [isSettingUp, setIsSettingUp] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    detectDatabase();
  }, []);

  const detectDatabase = async () => {
    try {
      setIsDetecting(true);
      setError(null);
      
      const result = await nativeDatabaseService.detectDatabase();
      setDetectionResult(result);
      
      console.log('Database detection result:', result);
    } catch (err) {
      console.error('Database detection failed:', err);
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsDetecting(false);
    }
  };

  const handleSetupFirstRun = async () => {
    try {
      setIsSettingUp(true);
      setError(null);

      await nativeDatabaseService.setupFirstRun({
        createDefaultUser: true,
        createDefaultCategories: true,
        createDefaultTables: true,
        initializeSampleData: true
      });

      // Re-detect after setup
      await detectDatabase();
      
      if (onSetupComplete) {
        onSetupComplete();
      }
    } catch (err) {
      console.error('First run setup failed:', err);
      setError(err instanceof Error ? err.message : 'Setup failed');
    } finally {
      setIsSettingUp(false);
    }
  };

  const getDatabaseIcon = (type: string) => {
    switch (type) {
      case 'postgresql':
        return <Database className="h-4 w-4 text-[#0050C8]" />;
      case 'sqlite':
        return <HardDrive className="h-4 w-4 text-emerald-600" />;
      case 'none':
        return <Cloud className="h-4 w-4 text-slate-400" />;
      default:
        return <Database className="h-4 w-4 text-slate-400" />;
    }
  };

  const getStatusBadge = (result: DatabaseDetectionResult) => {
    if (result.isFirstRun) {
      return <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">Pertama Kali</span>;
    } else if (result.hasDatabase) {
      return <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">Terhubung</span>;
    } else {
      return <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">Tidak Terhubung</span>;
    }
  };

  const renderShell = (content: React.ReactNode, badge?: React.ReactNode) => (
    <AuthShell transparent>
      <AuthCard className="max-w-[560px] px-8 pb-7 pt-7">
        <div className="mb-6 flex items-center justify-between gap-4 border-b border-slate-100 pb-5" style={authDragRegion}>
          <div className="flex items-center gap-3">
            <BrandLogo size={40} />
            <div>
              <div className="text-base font-extrabold leading-none tracking-tight text-slate-900">
                {APP_CONFIG.APP_NAME}
              </div>
              <div className="mt-1 text-xs text-slate-500">Status database</div>
            </div>
          </div>
          {badge}
        </div>
        {content}
      </AuthCard>
    </AuthShell>
  );

  const primaryBtn = 'h-11 rounded-xl text-sm font-bold shadow-[0_10px_22px_rgba(0,80,200,0.3)]';
  const outlineBtn = 'h-11 rounded-xl border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50';
  const rowCls = 'flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm';

  if (isDetecting) {
    return renderShell(
      <div className="py-6 text-center">
        <Loader2 className="mx-auto mb-4 h-8 w-8 animate-spin text-[#0050C8]" />
        <h2 className="text-lg font-bold text-slate-900">Mendeteksi Database</h2>
        <p className="mt-1 text-sm text-slate-500">Memeriksa database yang tersedia di sistem Anda...</p>
      </div>
    );
  }

  if (error) {
    return renderShell(
      <>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900">
          <XCircle className="h-5 w-5 text-red-600" />
          Deteksi Database Gagal
        </h2>
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
        <Button onClick={detectDatabase} variant="outline" className={outlineBtn}>
          Coba Lagi
        </Button>
      </>
    );
  }

  if (!detectionResult) {
    return null;
  }

  return renderShell(
    <>
      <div className="mb-5">
        <h2 className="text-xl font-bold tracking-tight text-slate-900">
          {detectionResult.isFirstRun ? `Selamat datang di ${APP_CONFIG.APP_NAME}` : 'Status Database'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {detectionResult.isFirstRun
            ? 'Mari siapkan aplikasi Anda untuk pertama kali.'
            : 'Status koneksi dan konfigurasi database Anda.'}
        </p>
      </div>

      <div className="space-y-2">
        {/* Jenis database */}
        <div className={rowCls}>
          <span className="font-medium text-slate-600">Jenis Database</span>
          <span className="flex items-center gap-2 font-semibold text-slate-900">
            {getDatabaseIcon(detectionResult.databaseType)}
            <span className="capitalize">
              {detectionResult.databaseType === 'none' ? 'Local Storage' : detectionResult.databaseType}
            </span>
          </span>
        </div>

        {/* Status koneksi */}
        <div className={rowCls}>
          <span className="font-medium text-slate-600">Status Koneksi</span>
          <span
            className={`flex items-center gap-2 font-semibold ${
              detectionResult.hasDatabase ? 'text-emerald-700' : 'text-red-600'
            }`}
          >
            {detectionResult.hasDatabase ? <CheckCircle className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {detectionResult.hasDatabase ? 'Terhubung' : 'Tidak Terhubung'}
          </span>
        </div>

        {/* Pertama kali dijalankan */}
        {detectionResult.isFirstRun && (
          <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
            <span className="font-medium text-amber-800">Pertama Kali Dijalankan</span>
            <span className="flex items-center gap-2 font-semibold text-amber-700">
              <AlertCircle className="h-4 w-4" />
              Perlu Setup
            </span>
          </div>
        )}
      </div>

      {/* Perlu setup */}
      {detectionResult.needsSetup && (
        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3.5">
          <h4 className="text-sm font-semibold text-[#0A2E73]">Perlu Setup</h4>
          <p className="mb-3 mt-1 text-[13px] leading-relaxed text-slate-600">
            {APP_CONFIG.APP_NAME} perlu disiapkan untuk pertama kali. Proses ini membuat struktur
            database dan data awal yang diperlukan.
          </p>
          <ul className="space-y-1.5 text-[13px] text-slate-700">
            {[
              'Membuat user admin default (admin/admin123)',
              'Menyiapkan kategori default',
              'Menginisialisasi struktur database',
              'Menambahkan data contoh untuk percobaan'
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <CheckCircle className="h-3.5 w-3.5 shrink-0 text-[#0050C8]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Tombol aksi */}
      <div className="mt-6 flex gap-3">
        {detectionResult.needsSetup ? (
          <Button onClick={handleSetupFirstRun} disabled={isSettingUp} className={`flex-1 ${primaryBtn}`}>
            {isSettingUp ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Menyiapkan...
              </>
            ) : (
              'Setup Aplikasi'
            )}
          </Button>
        ) : (
          <Button onClick={detectDatabase} variant="outline" className={`flex-1 ${outlineBtn}`}>
            Muat Ulang Status
          </Button>
        )}
      </div>

      {/* Pesan sukses */}
      {!detectionResult.needsSetup && detectionResult.hasDatabase && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[13px] text-emerald-800">
          <CheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{APP_CONFIG.APP_NAME} siap digunakan! Anda bisa mulai mengelola bisnis Anda.</span>
        </div>
      )}
    </>,
    getStatusBadge(detectionResult)
  );
};

export default NativeDatabaseStatus;


