/**
 * Secure Database Configuration Component
 * Provides UI for configuring database connection with encrypted password storage
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, Loader2, Database, Lock } from 'lucide-react';

// Type declaration for Electron API
declare global {
  interface Window {
    electronAPI?: {
      db?: {
        saveConfig: (config: DatabaseConfig) => Promise<SaveConfigResult>;
        loadConfig: () => Promise<LoadConfigResult>;
        testConnection: (config: DatabaseConfig) => Promise<TestConnectionResult>;
      };
    };
  }
}

interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

interface SaveConfigResult {
  success: boolean;
  message?: string;
  error?: string;
}

interface LoadConfigResult {
  success: boolean;
  config?: {
    host: string;
    port: number;
    database: string;
    user: string;
    hasPassword: boolean;
  };
  error?: string;
}

interface TestConnectionResult {
  success: boolean;
  message?: string;
  error?: string;
}

interface StatusMessage {
  type: 'success' | 'error' | 'info';
  message: string;
}

const SecureDatabaseSettings: React.FC = () => {
  const [config, setConfig] = useState<DatabaseConfig>({
    host: 'localhost',
    port: 5432,
    database: 'studio_pos',
    user: 'postgres',
    password: ''
  });

  const [status, setStatus] = useState<StatusMessage | null>(null);
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);

  // Check if running in Electron
  const isElectron = typeof window !== 'undefined' && window.electronAPI?.db;

  // Load saved configuration on mount
  useEffect(() => {
    if (isElectron) {
      loadSavedConfig();
    }
  }, [isElectron]);

  const loadSavedConfig = async () => {
    if (!window.electronAPI?.db) return;

    try {
      const result = await window.electronAPI.db.loadConfig();

      if (result.success && result.config) {
        setConfig({
          host: result.config.host,
          port: result.config.port,
          database: result.config.database,
          user: result.config.user,
          password: '' // Don't load password for security
        });

        if (result.config.hasPassword) {
          setStatus({
            type: 'info',
            message: 'Konfigurasi berhasil dimuat. Kata sandi tersimpan'
          });
        }
      }
    } catch (error) {
      console.error('gagal memuat konfigurasi', error);
    }
  };

  const handleInputChange = (field: keyof DatabaseConfig, value: string | number) => {
    setConfig(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear status when user starts typing
    setStatus(null);
  };

  const handleTestConnection = async () => {
    if (!window.electronAPI?.db) {
      setStatus({
        type: 'error',
        message: 'Fitur ini hanya tersedia di aplikasi desktop.'
      });
      return;
    }

    setTestLoading(true);
    setStatus(null);

    try {
      const result = await window.electronAPI.db.testConnection(config);

      setStatus({
        type: result.success ? 'success' : 'error',
        message: result.success ? result.message! : result.error!
      });
    } catch (error: any) {
      setStatus({
        type: 'error',
        message: `Test failed: ${error.message || 'Unknown error'}`
      });
    } finally {
      setTestLoading(false);
    }
  };

  const handleSaveConfiguration = async () => {
    console.log('🔧 handleSaveConfiguration called');

    if (!window.electronAPI?.db) {
      console.error('❌ window.electronAPI.db not available');
      setStatus({
        type: 'error',
        message: 'Fitur ini hanya tersedia di aplikasi desktop.'
      });
      return;
    }

    // Validate inputs
    if (!config.host || !config.database || !config.user || !config.password) {
      console.log('⚠️ Validation failed - missing fields');
      setStatus({
        type: 'error',
        message: 'Harap isi semua bidang. '
      });
      return;
    }

    console.log('📄 Config to save:', {
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      hasPassword: !!config.password
    });

    setLoading(true);
    setStatus(null);

    try {
      console.log('📡 Calling window.electronAPI.db.saveConfig...');
      const result = await window.electronAPI.db.saveConfig(config);
      console.log('📡 saveConfig result:', result);

      if (result.success) {
        setStatus({
          type: 'success',
          message: result.message || 'Konfigurasi berhasil disimpan! Kata sandi disimpan dengan aman.'
        });

        // Clear password field after successful save
        setConfig(prev => ({ ...prev, password: '' }));
      } else {
        setStatus({
          type: 'error',
          message: result.error || 'Failed to save configuration.'
        });
      }
    } catch (error: any) {
      console.error('❌ saveConfig error:', error);
      setStatus({
        type: 'error',
        message: `Save failed: ${error.message || 'Unknown error'}`
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isElectron) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Database Configuration
          </CardTitle>
          <CardDescription>
            This feature is only available in the desktop application.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Konfigurasi Database
        </CardTitle>
        <CardDescription>
          Konfigurasi koneksi database PostgreSQL Anda. Kata sandi Anda akan disimpan dengan aman menggunakan Windows Credential Manager.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Alert */}
        {status && (
          <Alert variant={status.type === 'error' ? 'destructive' : 'default'}>
            <div className="flex items-start gap-2">
              {status.type === 'success' && <CheckCircle2 className="h-5 w-5 text-green-600" />}
              {status.type === 'error' && <XCircle className="h-5 w-5" />}
              {status.type === 'info' && <Lock className="h-5 w-5 text-blue-600" />}
              <AlertDescription>{status.message}</AlertDescription>
            </div>
          </Alert>
        )}

        {/* Configuration Form */}
        <div className="space-y-4">
          {/* Host */}
          <div className="space-y-2">
            <Label htmlFor="host">Host</Label>
            <Input
              id="host"
              type="text"
              placeholder="localhost or IP address"
              value={config.host}
              onChange={(e) => handleInputChange('host', e.target.value)}
              disabled={loading || testLoading}
            />
          </div>

          {/* Port */}
          <div className="space-y-2">
            <Label htmlFor="port">Port</Label>
            <Input
              id="port"
              type="number"
              placeholder="5432"
              value={config.port}
              onChange={(e) => handleInputChange('port', parseInt(e.target.value) || 5432)}
              disabled={loading || testLoading}
            />
          </div>

          {/* Database Name */}
          <div className="space-y-2">
            <Label htmlFor="database">Nama Database</Label>
            <Input
              id="database"
              type="text"
              placeholder="studiopos"
              value={config.database}
              onChange={(e) => handleInputChange('database', e.target.value)}
              disabled={loading || testLoading}
            />
          </div>

          {/* Username */}
          <div className="space-y-2">
            <Label htmlFor="user">Username</Label>
            <Input
              id="user"
              type="text"
              placeholder="postgres"
              value={config.user}
              onChange={(e) => handleInputChange('user', e.target.value)}
              disabled={loading || testLoading}
            />
          </div>

          {/* Password */}
          <div className="space-y-2">
            <Label htmlFor="password" className="flex items-center gap-2">
              Password
              <Lock className="h-3 w-3 text-gray-500" />
            </Label>
            <Input
              id="password"
              type="password"
              placeholder="Masukkan password database"
              value={config.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              disabled={loading || testLoading}
            />
            <p className="text-xs text-gray-500">
              Kata sandi Anda akan disimpan dengan aman menggunakan Windows Credential Manager
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4">
          <Button
            variant="outline"
            onClick={handleTestConnection}
            disabled={loading || testLoading || !config.password}
            className="flex-1"
          >
            {testLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Test Connection
              </>
            )}
          </Button>

          <Button
            onClick={handleSaveConfiguration}
            disabled={loading || testLoading || !config.password}
            className="flex-1 bg-blue-600 hover:bg-blue-700"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Lock className="mr-2 h-4 w-4" />
                Save Configuration
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default SecureDatabaseSettings;
