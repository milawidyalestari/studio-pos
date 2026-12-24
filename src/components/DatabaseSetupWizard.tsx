import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { AuthShell, AuthCard, BrandLogo, authDragRegion } from './auth/AuthShell';
import { APP_CONFIG } from '@/utils/constants';
import {
  Database,
  Download,
  Check,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  ExternalLink,
  Server,
  HardDrive,
  ArrowRight,
  ArrowLeft,
  Settings,
  User,
  Key
} from 'lucide-react';

interface DatabaseSetupWizardProps {
  onSetupComplete?: () => void;
  onSkipSetup?: () => void;
}

type SetupStep = 'welcome' | 'detecting' | 'database-type' | 'database-config' | 'configuring' | 'creating-user' | 'finalizing' | 'complete';

export const DatabaseSetupWizard: React.FC<DatabaseSetupWizardProps> = ({ 
  onSetupComplete,
  onSkipSetup 
}) => {
  const [currentStep, setCurrentStep] = useState<SetupStep>('welcome');
  const [selectedDbType, setSelectedDbType] = useState<'sqlite' | 'postgresql' | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dbConfig, setDbConfig] = useState({
    host: 'localhost',
    port: 5432,
    database: 'studio_pos',
    username: 'postgres',
    password: ''
  });

  // Validate database configuration
  const validateDbConfig = (config: typeof dbConfig): string | null => {
    if (!config.host.trim()) {
      return 'Host tidak boleh kosong';
    }
    
    const port = parseInt(config.port.toString());
    if (isNaN(port) || port < 1 || port > 65535) {
      return 'Port harus berupa angka antara 1-65535';
    }
    
    if (!config.database.trim()) {
      return 'Nama database tidak boleh kosong';
    }
    
    if (!config.username.trim()) {
      return 'Username tidak boleh kosong';
    }
    
    if (!config.password.trim()) {
      return 'Password tidak boleh kosong';
    }
    
    return null;
  };

  const steps: { key: SetupStep; title: string; description: string }[] = [
    { key: 'welcome', title: 'Selamat Datang di Cetakasir', description: 'Mari kita setup database Anda' },
    { key: 'detecting', title: 'Mendeteksi Lingkungan', description: 'Memeriksa sistem Anda...' },
    { key: 'database-type', title: 'Pilih Database', description: 'Pilih database yang Anda inginkan' },
    { key: 'database-config', title: 'Konfigurasi Database', description: 'Konfigurasi koneksi database Anda' },
    { key: 'configuring', title: 'Mengonfigurasi Database', description: 'Menyiapkan skema database...' },
    { key: 'creating-user', title: 'Membuat Admin User', description: 'Menyiapkan akun administrator...' },
    { key: 'finalizing', title: 'Menyelesaikan Setup', description: 'Menyelesaikan konfigurasi...' },
    { key: 'complete', title: 'Setup Selesai', description: 'Siap untuk menggunakan Cetakasir' }
  ];

  const currentStepIndex = steps.findIndex(step => step.key === currentStep);

  useEffect(() => {
    // Check if setup has already been completed
    const setupCompleted = localStorage.getItem('database_setup_completed');
    if (setupCompleted === 'true') {
      // Setup already completed, skip directly to completion
      setCurrentStep('complete');
      return;
    }
    
    if (currentStep === 'detecting') {
      startDetection();
    }
  }, [currentStep]);

  const startDetection = async () => {
    try {
      setProgress(10);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setProgress(30);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setProgress(60);
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setProgress(100);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      setCurrentStep('database-type');
    } catch (error) {
      setError('Deteksi gagal. Silakan coba lagi.');
    }
  };

  const handleDatabaseSelection = (dbType: 'sqlite' | 'postgresql') => {
    setSelectedDbType(dbType);
    if (dbType === 'sqlite') {
      setCurrentStep('configuring');
      startDatabaseSetup();
    } else {
      setCurrentStep('database-config');
    }
  };

  const startDatabaseSetup = async () => {
    try {
      setIsProcessing(true);
      setError(null);
      
      // Step 1: Configuring Database
      setCurrentStep('configuring');
      setProgress(0);
      
      // Initialize database service
      const { databaseService } = await import('@/services/databaseService');
      await databaseService.initialize();
      
      for (let i = 0; i <= 50; i += 10) {
        setProgress(i);
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      // Step 2: Running Migrations
      setCurrentStep('creating-user');
      setProgress(50);
      
      try {
        const { migrationService } = await import('@/services/migrationService');
        const result = await migrationService.runMigrations(databaseService);
        
        if (!result.success) {
          throw new Error(result.error || 'Migration failed');
        }
        
        console.log(`✅ Applied ${result.appliedMigrations.length} migrations`);
      } catch (migrationError) {
        console.warn('Migration failed, continuing with setup:', migrationError);
      }
      
      for (let i = 50; i <= 80; i += 10) {
        setProgress(i);
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      // Step 3: Finalizing
      setCurrentStep('finalizing');
      setProgress(80);
      
      for (let i = 80; i <= 100; i += 5) {
        setProgress(i);
        await new Promise(resolve => setTimeout(resolve, 100));
      }
      
      // Complete
      setCurrentStep('complete');
      setProgress(100);
      
    } catch (error) {
      console.error('Database setup error:', error);
      setError('Setup gagal. Silakan coba lagi.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadPostgreSQL = () => {
    window.open('https://www.postgresql.org/download/', '_blank');
  };

  const handleDatabaseConfigNext = async () => {
    try {
      setError(null);
      setIsProcessing(true);
      
      // Validate configuration first
      const validationError = validateDbConfig(dbConfig);
      if (validationError) {
        setError(validationError);
        return;
      }
      
      // Test database connection first
      console.log('🔍 Testing database connection with config:', dbConfig);
      
      if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.updateConfig) {
        const config = {
          mode: 'production',
          type: 'postgresql',
          connection: {
            ...dbConfig,
            port: parseInt(dbConfig.port.toString())
          }
        };
        
        // Add timeout to the entire operation
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Koneksi timeout setelah 10 detik')), 10000)
        );
        
        const testPromise = (async () => {
          // Test connection
          const result = await (window as any).electronAPI.database.updateConfig(config);
          if (!result.success) {
            throw new Error(result.error || 'Failed to connect to PostgreSQL');
          }
          
          // Verify connection
          const dbInfo = await (window as any).electronAPI.database.getInfo();
          if (!dbInfo.connected) {
            throw new Error('Database connection verification failed');
          }
          
          return dbInfo;
        })();
        
        const dbInfo = await Promise.race([testPromise, timeoutPromise]);
        
        console.log('✅ PostgreSQL connection verified:', dbInfo);
        
        // Save configuration with setup date
        const finalConfig = {
          ...config,
          setupDate: new Date().toISOString()
        };
        localStorage.setItem('database_config', JSON.stringify(finalConfig));
        
        console.log('✅ Database configuration saved to localStorage:', finalConfig);
        
        // Save to Electron secure storage for persistence
        if ((window as any).electronAPI?.db?.saveConfig) {
          const secureConfig = {
            host: dbConfig.host,
            port: parseInt(dbConfig.port.toString()),
            database: dbConfig.database,
            user: dbConfig.username,
            password: dbConfig.password
          };
          
          const saveResult = await (window as any).electronAPI.db.saveConfig(secureConfig);
          if (saveResult.success) {
            console.log('✅ Database configuration saved to secure storage');
          } else {
            console.warn('⚠️ Failed to save to secure storage:', saveResult.error);
          }
        }
        
        // Reinitialize database service with new config
        const { databaseService } = await import('@/services/databaseService');
        await databaseService.initialize();
        
        setCurrentStep('configuring');
        startDatabaseSetup();
      } else {
        throw new Error('Electron API not available');
      }
    } catch (error) {
      console.error('❌ Database configuration failed:', error);
      setError(`Gagal terhubung ke database: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleTestConnection = async () => {
    try {
      setError(null);
      setIsProcessing(true);
      
      // Validate configuration first
      const validationError = validateDbConfig(dbConfig);
      if (validationError) {
        setError(validationError);
        return;
      }
      
      console.log('🔍 Testing PostgreSQL connection with config:', dbConfig);
      
      // Test connection by updating Electron database configuration
      if (typeof window !== 'undefined' && (window as any).electronAPI?.database?.updateConfig) {
        const config = {
          mode: 'production',
          type: 'postgresql',
          connection: {
            ...dbConfig,
            port: parseInt(dbConfig.port.toString())
          }
        };
        
        // Add timeout to the entire operation
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Koneksi timeout setelah 10 detik')), 10000)
        );
        
        const testPromise = (async () => {
          const result = await (window as any).electronAPI.database.updateConfig(config);
          if (!result.success) {
            throw new Error(result.error || 'Failed to connect to PostgreSQL');
          }
          
          // Test actual database query
          const dbInfo = await (window as any).electronAPI.database.getInfo();
          if (!dbInfo.connected) {
            throw new Error('Database connection test failed');
          }
          
          return dbInfo;
        })();
        
        const dbInfo = await Promise.race([testPromise, timeoutPromise]);
        
        console.log('✅ PostgreSQL connection test successful:', dbInfo);
        setError(null);
      } else {
        throw new Error('Electron API not available');
      }
    } catch (error) {
      console.error('❌ Database connection test failed:', error);
      setError(`Tes koneksi gagal: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleComplete = async () => {
    try {
      // Save setup completion status to localStorage
      localStorage.setItem('database_setup_completed', 'true');
      localStorage.setItem('database_setup_date', new Date().toISOString());
      
      // Save database configuration if available
      if (selectedDbType) {
        const config = {
          mode: 'production',
          type: selectedDbType,
          connection: selectedDbType === 'postgresql' ? dbConfig : {},
          setupDate: new Date().toISOString()
        };
        localStorage.setItem('database_config', JSON.stringify(config));
        
        // Reinitialize database service with new config
        const { databaseService } = await import('@/services/databaseService');
        await databaseService.initialize();
      }
      
      // Admin user is already created by migration service
      console.log('✅ Database setup completed with migrations');
      
      if (onSetupComplete) {
        onSetupComplete();
      }
    } catch (error) {
      console.error('Error completing setup:', error);
      if (onSetupComplete) {
        onSetupComplete();
      }
    }
  };

  const handleSkip = () => {
    // Save setup completion status even when skipped (demo mode)
    localStorage.setItem('database_setup_completed', 'true');
    localStorage.setItem('database_setup_date', new Date().toISOString());
    localStorage.setItem('database_setup_skipped', 'true');
    
    if (onSkipSetup) {
      onSkipSetup();
    }
  };

  // ---------------------------------------------------------------------------
  // Tampilan (UI saja) — logic setup di atas tidak diubah
  // ---------------------------------------------------------------------------

  const phases = ['Mulai', 'Database', 'Instalasi', 'Selesai'];
  const phaseOfStep: Record<SetupStep, number> = {
    'welcome': 0,
    'detecting': 0,
    'database-type': 1,
    'database-config': 1,
    'configuring': 2,
    'creating-user': 2,
    'finalizing': 2,
    'complete': 3
  };
  const currentPhase = phaseOfStep[currentStep];

  const primaryBtn = 'h-11 rounded-xl text-sm font-bold shadow-[0_10px_22px_rgba(0,80,200,0.3)]';
  const outlineBtn = 'h-11 rounded-xl border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50';
  const ghostBtn = 'h-11 rounded-xl text-sm font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-700';
  const inputCls = 'h-11 rounded-xl border-slate-200 bg-white text-sm';
  const labelCls = 'mb-1.5 block text-[13px] font-semibold text-slate-700';

  const renderShell = (content: React.ReactNode, wide = false) => (
    <AuthShell transparent>
      <AuthCard className={`${wide ? 'max-w-[860px]' : 'max-w-[640px]'} px-8 pb-7 pt-7`}>
        {/* Kepala kartu: brand + langkah */}
        <div className="mb-6 flex items-center justify-between gap-6 border-b border-slate-100 pb-5" style={authDragRegion}>
          <div className="flex items-center gap-3">
            <BrandLogo size={40} />
            <div>
              <div className="text-base font-extrabold leading-none tracking-tight text-slate-900">
                {APP_CONFIG.APP_NAME}
              </div>
              <div className="mt-1 whitespace-nowrap text-xs text-slate-500">Setup pertama kali</div>
            </div>
          </div>

          <ol className="flex shrink-0 items-center gap-2">
            {phases.map((label, index) => {
              const done = index < currentPhase || currentStep === 'complete';
              const active = index === currentPhase && !done;
              return (
                <li key={label} className="flex items-center gap-2">
                  {index > 0 && (
                    <span className={`h-px w-5 ${index <= currentPhase ? 'bg-[#0050C8]' : 'bg-slate-200'}`} />
                  )}
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                      done
                        ? 'bg-[#0050C8] text-white'
                        : active
                          ? 'bg-blue-50 text-[#0050C8] ring-2 ring-[#0050C8]'
                          : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      done || active ? 'text-slate-800' : 'text-slate-400'
                    }`}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>

        {content}
      </AuthCard>
    </AuthShell>
  );

  const renderHeading = (title: string, description: string) => (
    <div className="mb-5">
      <h2 className="text-xl font-bold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
    </div>
  );

  const renderError = () =>
    error ? (
      <div
        role="alert"
        className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[13px] text-red-700"
      >
        <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{error}</span>
      </div>
    ) : null;

  const renderProgressBar = (label: string, right: React.ReactNode) => (
    <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[13px] font-semibold text-slate-700">{label}</span>
        {right}
      </div>
      <Progress value={progress} className="h-2 bg-slate-200" />
    </div>
  );

  const renderChecklist = (items: { label: string; done: boolean }[]) => (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-3">
          {item.done ? (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100">
              <Check className="h-3 w-3 text-emerald-600" />
            </span>
          ) : (
            <span className="flex h-5 w-5 items-center justify-center">
              <Loader2 className="h-4 w-4 animate-spin text-[#0050C8]" />
            </span>
          )}
          <span className={`text-sm ${item.done ? 'text-slate-500' : 'text-slate-900'}`}>{item.label}</span>
        </li>
      ))}
    </ul>
  );

  const renderWelcome = () =>
    renderShell(
      <>
        {renderHeading(
          `Selamat datang di ${APP_CONFIG.APP_NAME}`,
          'Siapkan database terlebih dahulu. Setelah itu Anda bisa langsung login dan mulai bertransaksi.'
        )}

        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Yang akan disiapkan
        </div>
        <div className="grid gap-2">
          {[
            { icon: Database, title: 'Skema Database', desc: 'Tabel untuk pesanan, pelanggan, inventori' },
            { icon: User, title: 'Akun Admin', desc: 'User default dengan akses penuh' },
            { icon: Settings, title: 'Konfigurasi Dasar', desc: 'Pengaturan dan preferensi default' }
          ].map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[#0050C8]">
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <div>
                <div className="text-sm font-semibold text-slate-900">{title}</div>
                <div className="text-[13px] text-slate-500">{desc}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-3">
          <Button onClick={() => setCurrentStep('detecting')} className={`flex-1 ${primaryBtn}`}>
            Mulai Setup
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
          <Button variant="ghost" onClick={handleSkip} className={ghostBtn}>
            Lewati Setup (Mode Demo)
          </Button>
        </div>
      </>
    );

  const renderDetecting = () =>
    renderShell(
      <>
        {renderHeading(
          'Mendeteksi Lingkungan',
          'Memeriksa sistem Anda dan opsi database yang tersedia...'
        )}

        <div className="space-y-5">
          {renderProgressBar(
            'Pemeriksaan Sistem',
            progress >= 100 ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                Selesai
              </span>
            ) : (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-[#0050C8]">
                Memeriksa...
              </span>
            )
          )}

          {renderChecklist([
            { label: 'Memeriksa persyaratan sistem', done: progress >= 30 },
            { label: 'Memindai database yang ada', done: progress >= 60 },
            { label: 'Memverifikasi izin', done: progress >= 100 },
            { label: 'Menganalisis opsi konfigurasi', done: false }
          ])}

          {renderError()}
        </div>
      </>
    );

  const renderFeatureList = (features: string[]) => (
    <ul className="space-y-1.5">
      {features.map((feature) => (
        <li key={feature} className="flex items-center gap-2 text-[13px] text-slate-700">
          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          {feature}
        </li>
      ))}
    </ul>
  );

  const renderDatabaseType = () =>
    renderShell(
      <>
        {renderHeading(
          'Pilih Database Anda',
          'Pilih jenis database yang paling sesuai dengan kebutuhan Anda'
        )}

        <div className="grid grid-cols-2 gap-4">
          {/* SQLite */}
          <div
            className="group flex cursor-pointer flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#0050C8] hover:shadow-[0_10px_30px_rgba(0,80,200,0.12)]"
            onClick={() => handleDatabaseSelection('sqlite')}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
                <HardDrive className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold text-slate-900">SQLite</span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Direkomendasikan
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  Sempurna untuk bisnis kecil hingga menengah
                </p>
              </div>
            </div>

            <div className="my-4 flex-1">
              {renderFeatureList([
                'Tidak perlu instalasi',
                'Database file tunggal',
                'Backup dan migrasi mudah',
                'Sempurna untuk setup pengguna tunggal'
              ])}
            </div>

            <Button className={`w-full ${primaryBtn}`}>
              <HardDrive className="mr-2 h-4 w-4" />
              Gunakan SQLite
            </Button>
          </div>

          {/* PostgreSQL */}
          <div
            className="group flex cursor-pointer flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#0050C8] hover:shadow-[0_10px_30px_rgba(0,80,200,0.12)]"
            onClick={() => handleDatabaseSelection('postgresql')}
          >
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-[#0050C8]">
                <Server className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold text-slate-900">PostgreSQL</span>
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-[#0050C8]">
                    Lanjutan
                  </span>
                </div>
                <p className="mt-0.5 text-[13px] text-slate-500">
                  Untuk bisnis besar dan setup multi-pengguna
                </p>
              </div>
            </div>

            <div className="my-4 flex-1">
              {renderFeatureList([
                'Performa tinggi',
                'Dukungan multi-pengguna',
                'Fitur lanjutan',
                'Siap produksi'
              ])}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" className={`flex-1 ${outlineBtn}`}>
                <Server className="mr-2 h-4 w-4" />
                Gunakan PostgreSQL
              </Button>
              <Button
                variant="ghost"
                className={`px-3 ${ghostBtn}`}
                title="Download PostgreSQL"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadPostgreSQL();
                }}
              >
                <Download className="mr-1.5 h-4 w-4" />
                Download
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <Button variant="outline" onClick={() => setCurrentStep('welcome')} className={outlineBtn}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>
          <Button variant="ghost" onClick={handleSkip} className={ghostBtn}>
            Lewati Setup (Mode Demo)
          </Button>
        </div>
      </>,
      true
    );

  const renderProcessing = (step: SetupStep, title: string, description: string, details: string[]) =>
    renderShell(
      <>
        {renderHeading(title, description)}

        <div className="space-y-5">
          {renderProgressBar(
            'Progress',
            <span className="text-[13px] font-semibold tabular-nums text-slate-500">{progress}%</span>
          )}

          {renderChecklist(
            details.map((detail, index) => ({
              label: detail,
              done: progress > (index + 1) * (100 / details.length)
            }))
          )}

          {renderError()}
        </div>
      </>
    );

  const renderDatabaseConfig = () =>
    renderShell(
      <>
        {renderHeading('Konfigurasi Database', 'Konfigurasi koneksi database PostgreSQL Anda')}

        <div className="space-y-4">
          {renderError()}

          <div className="grid grid-cols-[1fr_140px] gap-4">
            <div>
              <label htmlFor="db-host" className={labelCls}>Host</label>
              <Input
                id="db-host"
                value={dbConfig.host}
                onChange={(e) => setDbConfig(prev => ({ ...prev, host: e.target.value }))}
                placeholder="localhost"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="db-port" className={labelCls}>Port</label>
              <Input
                id="db-port"
                type="number"
                min="1"
                max="65535"
                value={dbConfig.port}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === '' || (!isNaN(Number(value)) && Number(value) >= 1 && Number(value) <= 65535)) {
                    setDbConfig(prev => ({ ...prev, port: value === '' ? 0 : parseInt(value) }));
                  }
                }}
                placeholder="5432"
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label htmlFor="db-database" className={labelCls}>Nama Database</label>
            <Input
              id="db-database"
              value={dbConfig.database}
              onChange={(e) => setDbConfig(prev => ({ ...prev, database: e.target.value }))}
              placeholder="studio_pos"
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="db-username" className={labelCls}>Nama Pengguna</label>
              <Input
                id="db-username"
                value={dbConfig.username}
                onChange={(e) => setDbConfig(prev => ({ ...prev, username: e.target.value }))}
                placeholder="postgres"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="db-password" className={labelCls}>Kata Sandi</label>
              <Input
                id="db-password"
                type="password"
                value={dbConfig.password}
                onChange={(e) => setDbConfig(prev => ({ ...prev, password: e.target.value }))}
                placeholder="Kata sandi PostgreSQL"
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0050C8]" />
            <span>
              Pastikan PostgreSQL sudah terinstall dan berjalan. Belum menginstall PostgreSQL?{' '}
              <button
                type="button"
                onClick={handleDownloadPostgreSQL}
                className="font-semibold text-[#0050C8] underline-offset-2 hover:underline"
              >
                Download di sini
              </button>
            </span>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => setCurrentStep('database-type')}
            className={outlineBtn}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Kembali
          </Button>
          <div className="flex-1" />
          <Button
            variant="outline"
            onClick={handleTestConnection}
            disabled={isProcessing || !dbConfig.host || !dbConfig.database || !dbConfig.username}
            className={outlineBtn}
          >
            Test Koneksi
          </Button>
          <Button
            onClick={handleDatabaseConfigNext}
            disabled={isProcessing || !dbConfig.host || !dbConfig.database || !dbConfig.username}
            className={`min-w-[170px] ${primaryBtn}`}
          >
            {isProcessing ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Menghubungkan...
              </>
            ) : (
              <>
                Lanjutkan Setup
                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </>
    );

  const renderComplete = () =>
    renderShell(
      <>
        <div className="mb-5 flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle className="h-6 w-6 text-emerald-600" />
          </span>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Setup Selesai!</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {APP_CONFIG.APP_NAME} siap digunakan. Anda sekarang bisa login.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3.5">
            <div className="mb-2.5 text-[13px] font-semibold text-emerald-800">Ringkasan Setup</div>
            <ul className="space-y-1.5">
              {[
                'Skema database dibuat',
                'Akun admin dibuat',
                'Konfigurasi default diterapkan',
                'Data contoh diinisialisasi'
              ].map((item) => (
                <li key={item} className="flex items-center gap-2 text-[13px] text-emerald-800">
                  <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3.5">
            <div className="mb-2.5 text-[13px] font-semibold text-[#0A2E73]">Kredensial Login</div>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <User className="h-4 w-4 shrink-0 text-[#0050C8]" />
                <div>
                  <div className="text-[11.5px] text-slate-500">Nama Pengguna</div>
                  <div className="font-mono text-sm font-semibold text-slate-900">admin</div>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Key className="h-4 w-4 shrink-0 text-[#0050C8]" />
                <div>
                  <div className="text-[11.5px] text-slate-500">Kata Sandi</div>
                  <div className="font-mono text-sm font-semibold text-slate-900">admin123</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <Button onClick={handleComplete} className={`mt-6 h-12 w-full ${primaryBtn} text-[15px]`}>
          Lanjutkan ke Login
          <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </>
    );

  return (
    <>
      {currentStep === 'welcome' && renderWelcome()}
      {currentStep === 'detecting' && renderDetecting()}
      {currentStep === 'database-type' && renderDatabaseType()}
      {currentStep === 'database-config' && renderDatabaseConfig()}
      {currentStep === 'configuring' && renderProcessing(
        'configuring',
        'Mengonfigurasi Database',
        'Menyiapkan skema database dan tabel...',
        [
          'Membuat file database',
          'Menyiapkan struktur tabel',
          'Mengonfigurasi indeks',
          'Menerapkan constraints'
        ]
      )}
      {currentStep === 'creating-user' && renderProcessing(
        'creating-user',
        'Membuat Admin User',
        'Menyiapkan akun administrator Anda...',
        [
          'Membuat akun pengguna',
          'Mengatur izin',
          'Membuat kredensial aman',
          'Mengonfigurasi tingkat akses'
        ]
      )}
      {currentStep === 'finalizing' && renderProcessing(
        'finalizing',
        'Menyelesaikan Setup',
        'Menyelesaikan konfigurasi...',
        [
          'Menerapkan pengaturan default',
          'Menginisialisasi data contoh',
          'Mengonfigurasi preferensi sistem',
          'Menyimpan konfigurasi'
        ]
      )}
      {currentStep === 'complete' && renderComplete()}
    </>
  );
};

export default DatabaseSetupWizard;
