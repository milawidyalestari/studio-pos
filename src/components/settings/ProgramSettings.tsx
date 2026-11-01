import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Building2, DollarSign, Printer, CreditCard, Upload, X } from 'lucide-react';

export const ProgramSettings = () => {
  const { toast } = useToast();
  
  // State untuk setiap pengaturan
  const [programName, setProgramName] = useState('Azuro');
  const [programLogo, setProgramLogo] = useState<string>('');
  const [currency, setCurrency] = useState('IDR');
  
  // Printer Struk Settings
  const [printerPaperSize, setPrinterPaperSize] = useState('58mm');
  const [printerType, setPrinterType] = useState('Direct');
  const [printerPortType, setPrinterPortType] = useState('USB');
  const [printerPort, setPrinterPort] = useState('');
  
  // Cash Drawer Settings
  const [cashDrawerPort, setCashDrawerPort] = useState('');
  const [cashDrawerCode, setCashDrawerCode] = useState('1B7000C8');
  
  const [printers, setPrinters] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load settings dari localStorage
  useEffect(() => {
    const savedProgramName = localStorage.getItem('programName');
    const savedProgramLogo = localStorage.getItem('programLogo');
    const savedCurrency = localStorage.getItem('currency');
    
    // Printer Settings
    const savedPaperSize = localStorage.getItem('printerPaperSize');
    const savedPrinterType = localStorage.getItem('printerType');
    const savedPortType = localStorage.getItem('printerPortType');
    const savedPrinterPort = localStorage.getItem('printerPort');
    
    // Cash Drawer Settings
    const savedDrawerPort = localStorage.getItem('cashDrawerPort');
    const savedDrawerCode = localStorage.getItem('cashDrawerCode');
    
    if (savedProgramName) setProgramName(savedProgramName);
    if (savedProgramLogo) setProgramLogo(savedProgramLogo);
    if (savedCurrency) setCurrency(savedCurrency);
    
    if (savedPaperSize) setPrinterPaperSize(savedPaperSize);
    if (savedPrinterType) setPrinterType(savedPrinterType);
    if (savedPortType) setPrinterPortType(savedPortType);
    if (savedPrinterPort) setPrinterPort(savedPrinterPort);
    
    if (savedDrawerPort) setCashDrawerPort(savedDrawerPort);
    if (savedDrawerCode) setCashDrawerCode(savedDrawerCode);

    // Load available printers
    loadPrinters();
  }, []);

  const loadPrinters = async () => {
    // Check if running in Electron
    const electronWindow = window as any;
    if (electronWindow.electron) {
      try {
        const availablePrinters = await electronWindow.electron.getPrinters();
        setPrinters(availablePrinters.map((p: { name: string }) => p.name));
      } catch (error) {
        console.error('Failed to load printers:', error);
      }
    } else {
      // Default printers for web version
      setPrinters(['Default Printer', 'Microsoft Print to PDF']);
    }
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Error",
          description: "File harus berupa gambar (PNG, JPG, atau SVG).",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        toast({
          title: "Error",
          description: "Ukuran file maksimal 2MB.",
          variant: "destructive",
        });
        return;
      }

      // Convert to base64
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setProgramLogo(base64String);
        toast({
          title: "Berhasil",
          description: "Logo berhasil diupload.",
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = () => {
    setProgramLogo('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    toast({
      title: "Berhasil",
      description: "Logo berhasil dihapus.",
    });
  };

  const handleSaveAll = () => {
    // Save Program Name & Logo
    localStorage.setItem('programName', programName);
    localStorage.setItem('programLogo', programLogo);
    
    // Save Currency
    localStorage.setItem('currency', currency);
    
    // Save Printer Settings
    localStorage.setItem('printerPaperSize', printerPaperSize);
    localStorage.setItem('printerType', printerType);
    localStorage.setItem('printerPortType', printerPortType);
    localStorage.setItem('printerPort', printerPort);
    
    // Save Cash Drawer Settings
    localStorage.setItem('cashDrawerPort', cashDrawerPort);
    localStorage.setItem('cashDrawerCode', cashDrawerCode);
    
    toast({
      title: "Berhasil",
      description: "Semua pengaturan program berhasil disimpan.",
    });
  };

  const handleTestPrint = async () => {
    toast({
      title: "Test Print",
      description: "Mengirim test print ke printer...",
    });
    
    // TODO: Implement actual print test
    setTimeout(() => {
      toast({
        title: "Test Print Selesai",
        description: "Silakan cek printer Anda.",
      });
    }, 1000);
  };

  const handleTestCashDrawer = async () => {
    toast({
      title: "Test Cash Drawer",
      description: "Mencoba membuka cash drawer...",
    });
    
    // TODO: Implement actual cash drawer open command
    // Send ESC/POS command to open drawer
    setTimeout(() => {
      toast({
        title: "Perintah Terkirim",
        description: "Cash drawer seharusnya terbuka.",
      });
    }, 500);
  };

  return (
    <div className="space-y-6">
      {/* Card 1: Nama Program */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-primary" />
            <CardTitle>Nama Program</CardTitle>
          </div>
          <CardDescription>
            Atur nama aplikasi dan logo yang akan ditampilkan di seluruh sistem
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-6">
            {/* Logo Upload Section */}
            <div className="space-y-2">
              <Label>Logo Aplikasi</Label>
              <div className="flex flex-col items-center gap-3">
                {/* Logo Preview */}
                <div className="w-32 h-32 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50 overflow-hidden">
                  {programLogo ? (
                    <div className="relative w-full h-full">
                      <img 
                        src={programLogo} 
                        alt="Program Logo" 
                        className="w-full h-full object-contain"
                      />
                      <button
                        onClick={handleRemoveLogo}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                        type="button"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-center p-4">
                      <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      <p className="text-xs text-gray-500">Upload Logo</p>
                    </div>
                  )}
                </div>
                
                {/* Upload Button */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                  id="logo-upload"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  type="button"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Pilih Gambar
                </Button>
                <p className="text-xs text-muted-foreground text-center">
                  PNG, JPG, SVG (Max 2MB)
                </p>
              </div>
            </div>

            {/* Nama Program Section */}
            <div className="flex-1 space-y-2">
              <Label htmlFor="program-name">Nama Aplikasi</Label>
              <Input
                id="program-name"
                value={programName}
                onChange={(e) => setProgramName(e.target.value)}
                placeholder="Azuro"
              />
              <p className="text-sm text-muted-foreground">
                Nama ini akan muncul di header, struk, dan nota
              </p>
              
              {/* Preview */}
              <div className="mt-4 p-4 border rounded-lg bg-gray-50">
                <p className="text-xs text-muted-foreground mb-2">Preview:</p>
                <div className="flex items-center gap-3">
                  {programLogo && (
                    <img 
                      src={programLogo} 
                      alt="Logo Preview" 
                      className="h-10 w-10 object-contain"
                    />
                  )}
                  <span className="text-lg font-semibold">{programName || 'Azuro'}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Card 2: Mata Uang */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            <CardTitle>Mata Uang</CardTitle>
          </div>
          <CardDescription>
            Pilih mata uang default untuk transaksi
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="currency">Mata Uang Default</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger id="currency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="IDR">IDR - Rupiah Indonesia</SelectItem>
                <SelectItem value="USD">USD - US Dollar</SelectItem>
                <SelectItem value="EUR">EUR - Euro</SelectItem>
                <SelectItem value="SGD">SGD - Singapore Dollar</SelectItem>
                <SelectItem value="MYR">MYR - Malaysian Ringgit</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Format tampilan akan disesuaikan dengan mata uang yang dipilih
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Card 3: Printer Struk */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Printer className="h-5 w-5 text-primary" />
            <CardTitle>Printer Struk</CardTitle>
          </div>
          <CardDescription>
            Konfigurasi printer untuk mencetak struk transaksi
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Ukuran Kertas */}
            <div className="space-y-2">
              <Label htmlFor="paper-size">Ukuran Kertas</Label>
              <Select value={printerPaperSize} onValueChange={setPrinterPaperSize}>
                <SelectTrigger id="paper-size">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="58mm">58mm</SelectItem>
                  <SelectItem value="80mm">80mm</SelectItem>
                  <SelectItem value="A4">A4</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Jenis Printer */}
            <div className="space-y-2">
              <Label htmlFor="printer-type">Jenis Printer</Label>
              <Select value={printerType} onValueChange={setPrinterType}>
                <SelectTrigger id="printer-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Direct">Direct</SelectItem>
                  <SelectItem value="Custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Jenis Port */}
            <div className="space-y-2">
              <Label htmlFor="port-type">Jenis Port</Label>
              <Select value={printerPortType} onValueChange={setPrinterPortType}>
                <SelectTrigger id="port-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="USB">USB</SelectItem>
                  <SelectItem value="LPT">LPT</SelectItem>
                  <SelectItem value="COM">COM</SelectItem>
                  <SelectItem value="Network">Network</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Port */}
            <div className="space-y-2">
              <Label htmlFor="printer-port">Port</Label>
              <Input
                id="printer-port"
                value={printerPort}
                onChange={(e) => setPrinterPort(e.target.value)}
                placeholder={printerPortType === 'USB' ? 'USB001' : printerPortType === 'LPT' ? 'LPT1' : 'COM1'}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={handleTestPrint}>
              Test Print
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Card 4: Cash Drawer */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            <CardTitle>Cash Drawer</CardTitle>
          </div>
          <CardDescription>
            Konfigurasi cash drawer untuk membuka laci kasir otomatis
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Port */}
            <div className="space-y-2">
              <Label htmlFor="drawer-port">Port</Label>
              <Input
                id="drawer-port"
                value={cashDrawerPort}
                onChange={(e) => setCashDrawerPort(e.target.value)}
                placeholder="COM1 atau USB001"
              />
              <p className="text-xs text-muted-foreground">
                Port koneksi cash drawer
              </p>
            </div>

            {/* Code */}
            <div className="space-y-2">
              <Label htmlFor="drawer-code">Code (Hex)</Label>
              <Input
                id="drawer-code"
                value={cashDrawerCode}
                onChange={(e) => setCashDrawerCode(e.target.value)}
                placeholder="1B7000C8"
                className="font-mono"
              />
              <p className="text-xs text-muted-foreground">
                ESC/POS command code (Hex)
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={handleTestCashDrawer}>
              Test Open
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tombol Simpan Global */}
      <div className="flex justify-end pt-4">
        <Button onClick={handleSaveAll} size="lg" className="px-8">
          Simpan Semua Pengaturan
        </Button>
      </div>
    </div>
  );
};
