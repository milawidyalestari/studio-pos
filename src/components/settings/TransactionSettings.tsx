import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Receipt, FolderOpen } from 'lucide-react';
import { usePricingSettings } from '@/hooks/usePricingSettings';
import { PricingRoundingSettings, RoundingMode, roundPrice } from '@/services/productPricing';

const formatRupiah = (value: number) => `Rp ${value.toLocaleString('id-ID')}`;

// Contoh nilai untuk pratinjau pembulatan
const ROUNDING_PREVIEW_VALUES = [12350, 12650];

export const TransactionSettings = () => {
  const { toast } = useToast();
  const { settings: savedPricingRounding, saveSettings: savePricingRounding, isSaving: isSavingPricing } = usePricingSettings();
  
  // State untuk setiap pengaturan transaksi
  const [enableUserLogin, setEnableUserLogin] = useState(true);
  const [updateMasterPrice, setUpdateMasterPrice] = useState(true);
  const [allowEditPrice, setAllowEditPrice] = useState(true);
  const [allowEditDiscount, setAllowEditDiscount] = useState(false);
  const [linkAllTransactionsWithCash, setLinkAllTransactionsWithCash] = useState(true);
  const [allowMinusStock, setAllowMinusStock] = useState(false);
  const [showAllDataOnMasterDataChange, setShowAllDataOnMasterDataChange] = useState(true);
  const [enableAdminAuth, setEnableAdminAuth] = useState(true);
  const [enablePhotoImage, setEnablePhotoImage] = useState(false);
  const [uploadPath, setUploadPath] = useState('C:\\Upload Files (x86)\\Software Percetakan\\_Joto\\');
  // Pembulatan harga (produk tidak dikunci) - disimpan di server, berlaku untuk semua komputer
  const [roundingEnabled, setRoundingEnabled] = useState(savedPricingRounding.enabled);
  const [roundingMultiple, setRoundingMultiple] = useState(String(savedPricingRounding.multiple));
  const [roundingMode, setRoundingMode] = useState<RoundingMode>(savedPricingRounding.mode);
  const [minUnitPrice, setMinUnitPrice] = useState(String(savedPricingRounding.minUnitPrice));
  const [minimalDimensionRounding, setMinimalDimensionRounding] = useState('0');
  const [monitorStatusOrder, setMonitorStatusOrder] = useState('No Order terlamai');
  const [checkMemberExpiry, setCheckMemberExpiry] = useState(false);

  // Load settings dari localStorage
  useEffect(() => {
    const savedEnableUserLogin = localStorage.getItem('transaction_enableUserLogin');
    const savedUpdateMasterPrice = localStorage.getItem('transaction_updateMasterPrice');
    const savedAllowEditPrice = localStorage.getItem('transaction_allowEditPrice');
    const savedAllowEditDiscount = localStorage.getItem('transaction_allowEditDiscount');
    const savedLinkAllTransactionsWithCash = localStorage.getItem('transaction_linkAllTransactionsWithCash');
    const savedAllowMinusStock = localStorage.getItem('transaction_allowMinusStock');
    const savedShowAllDataOnMasterDataChange = localStorage.getItem('transaction_showAllDataOnMasterDataChange');
    const savedEnableAdminAuth = localStorage.getItem('transaction_enableAdminAuth');
    const savedEnablePhotoImage = localStorage.getItem('transaction_enablePhotoImage');
    const savedUploadPath = localStorage.getItem('transaction_uploadPath');
    const savedMinimalDimensionRounding = localStorage.getItem('transaction_minimalDimensionRounding');
    const savedMonitorStatusOrder = localStorage.getItem('transaction_monitorStatusOrder');
    const savedCheckMemberExpiry = localStorage.getItem('transaction_checkMemberExpiry');
    
    if (savedEnableUserLogin !== null) setEnableUserLogin(savedEnableUserLogin === 'true');
    if (savedUpdateMasterPrice !== null) setUpdateMasterPrice(savedUpdateMasterPrice === 'true');
    if (savedAllowEditPrice !== null) setAllowEditPrice(savedAllowEditPrice === 'true');
    if (savedAllowEditDiscount !== null) setAllowEditDiscount(savedAllowEditDiscount === 'true');
    if (savedLinkAllTransactionsWithCash !== null) setLinkAllTransactionsWithCash(savedLinkAllTransactionsWithCash === 'true');
    if (savedAllowMinusStock !== null) setAllowMinusStock(savedAllowMinusStock === 'true');
    if (savedShowAllDataOnMasterDataChange !== null) setShowAllDataOnMasterDataChange(savedShowAllDataOnMasterDataChange === 'true');
    if (savedEnableAdminAuth !== null) setEnableAdminAuth(savedEnableAdminAuth === 'true');
    if (savedEnablePhotoImage !== null) setEnablePhotoImage(savedEnablePhotoImage === 'true');
    if (savedUploadPath) setUploadPath(savedUploadPath);
    if (savedMinimalDimensionRounding) setMinimalDimensionRounding(savedMinimalDimensionRounding);
    if (savedMonitorStatusOrder) setMonitorStatusOrder(savedMonitorStatusOrder);
    if (savedCheckMemberExpiry !== null) setCheckMemberExpiry(savedCheckMemberExpiry === 'true');
  }, []);

  // Isi form pembulatan dengan nilai dari server setelah selesai dimuat
  useEffect(() => {
    setRoundingEnabled(savedPricingRounding.enabled);
    setRoundingMultiple(String(savedPricingRounding.multiple));
    setRoundingMode(savedPricingRounding.mode);
    setMinUnitPrice(String(savedPricingRounding.minUnitPrice));
  }, [savedPricingRounding]);

  const pricingRoundingDraft: PricingRoundingSettings = {
    enabled: roundingEnabled,
    multiple: Number(roundingMultiple) || 0,
    mode: roundingMode,
    minUnitPrice: Number(minUnitPrice) || 0,
  };

  const handleBrowseFolder = async () => {
    // Check if running in Electron
    const electronWindow = window as Window & { electron?: { selectFolder?: () => Promise<string> } };
    if (electronWindow.electron && electronWindow.electron.selectFolder) {
      try {
        const folderPath = await electronWindow.electron.selectFolder();
        if (folderPath) {
          setUploadPath(folderPath);
          toast({
            title: "Berhasil",
            description: "Folder berhasil dipilih.",
          });
        }
      } catch (error) {
        console.error('Failed to select folder:', error);
        toast({
          title: "Error",
          description: "Gagal memilih folder.",
          variant: "destructive",
        });
      }
    } else {
      toast({
        title: "Info",
        description: "Fitur pemilihan folder hanya tersedia di aplikasi desktop.",
      });
    }
  };

  const handleSaveAll = async () => {
    if (roundingEnabled && !(Number(roundingMultiple) > 0)) {
      toast({
        title: "Gagal",
        description: "Kelipatan pembulatan harus lebih dari 0.",
        variant: "destructive",
      });
      return;
    }
    if (!(Number(minUnitPrice) >= 0)) {
      toast({
        title: "Gagal",
        description: "Harga minimum per unit tidak boleh negatif.",
        variant: "destructive",
      });
      return;
    }

    // Save all transaction settings to localStorage
    localStorage.setItem('transaction_enableUserLogin', enableUserLogin.toString());
    localStorage.setItem('transaction_updateMasterPrice', updateMasterPrice.toString());
    localStorage.setItem('transaction_allowEditPrice', allowEditPrice.toString());
    localStorage.setItem('transaction_allowEditDiscount', allowEditDiscount.toString());
    localStorage.setItem('transaction_linkAllTransactionsWithCash', linkAllTransactionsWithCash.toString());
    localStorage.setItem('transaction_allowMinusStock', allowMinusStock.toString());
    localStorage.setItem('transaction_showAllDataOnMasterDataChange', showAllDataOnMasterDataChange.toString());
    localStorage.setItem('transaction_enableAdminAuth', enableAdminAuth.toString());
    localStorage.setItem('transaction_enablePhotoImage', enablePhotoImage.toString());
    localStorage.setItem('transaction_uploadPath', uploadPath);
    localStorage.setItem('transaction_minimalDimensionRounding', minimalDimensionRounding);
    localStorage.setItem('transaction_monitorStatusOrder', monitorStatusOrder);
    localStorage.setItem('transaction_checkMemberExpiry', checkMemberExpiry.toString());

    // Pembulatan harga disimpan ke server agar sama di semua komputer
    try {
      await savePricingRounding(pricingRoundingDraft);
    } catch (error) {
      console.error('Gagal menyimpan pengaturan pembulatan harga:', error);
      toast({
        title: "Gagal",
        description: "Pengaturan pembulatan harga gagal disimpan ke server. Pengaturan lain sudah tersimpan.",
        variant: "destructive",
      });
      return;
    }
    
    toast({
      title: "Berhasil",
      description: "Semua pengaturan transaksi berhasil disimpan.",
    });
  };

  return (
    <div className="space-y-6">
      {/* Card: Pengaturan Transaksi */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-primary" />
            <CardTitle>Pengaturan Transaksi</CardTitle>
          </div>
          <CardDescription>
            Konfigurasi pengaturan untuk proses transaksi dan pembelian
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Checkbox Settings */}
          <div className="space-y-4">
            {/* Aktifkan User Login */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="enable-user-login" 
                checked={enableUserLogin}
                onCheckedChange={(checked) => setEnableUserLogin(checked as boolean)}
              />
              <Label htmlFor="enable-user-login" className="cursor-pointer">
                Aktifkan User Login
              </Label>
            </div>

            {/* Update Harga Master saat Transaksi Pembelian */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="update-master-price" 
                checked={updateMasterPrice}
                onCheckedChange={(checked) => setUpdateMasterPrice(checked as boolean)}
              />
              <Label htmlFor="update-master-price" className="cursor-pointer">
                Update Harga Master saat Transaksi Pembelian
              </Label>
            </div>

            {/* Izinkan user bisa edit harga jual */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="allow-edit-price" 
                checked={allowEditPrice}
                onCheckedChange={(checked) => setAllowEditPrice(checked as boolean)}
              />
              <Label htmlFor="allow-edit-price" className="cursor-pointer">
                Izinkan user bisa edit harga jual
              </Label>
            </div>

            {/* Izinkan user bisa edit diskon penjualan */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="allow-edit-discount" 
                checked={allowEditDiscount}
                onCheckedChange={(checked) => setAllowEditDiscount(checked as boolean)}
              />
              <Label htmlFor="allow-edit-discount" className="cursor-pointer">
                Izinkan user bisa edit diskon penjualan
              </Label>
            </div>

            {/* Hubungkan Semua Transaksi dengan Transaksi Kas */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="link-transactions-cash" 
                checked={linkAllTransactionsWithCash}
                onCheckedChange={(checked) => setLinkAllTransactionsWithCash(checked as boolean)}
              />
              <Label htmlFor="link-transactions-cash" className="cursor-pointer">
                Hubungkan Semua Transaksi dengan Transaksi Kas
              </Label>
            </div>

            {/* Izinkan stok minus saat penjualan */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="allow-minus-stock" 
                checked={allowMinusStock}
                onCheckedChange={(checked) => setAllowMinusStock(checked as boolean)}
              />
              <Label htmlFor="allow-minus-stock" className="cursor-pointer">
                Izinkan stok minus saat penjualan
              </Label>
            </div>

            {/* Tampilkan Semua Data ketika membuka Master Data */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="show-all-data" 
                checked={showAllDataOnMasterDataChange}
                onCheckedChange={(checked) => setShowAllDataOnMasterDataChange(checked as boolean)}
              />
              <Label htmlFor="show-all-data" className="cursor-pointer">
                Tampilkan Semua Data ketika membuka Master Data
              </Label>
            </div>

            {/* Aktifkan Otentikasi Admin untuk Edit/Hapus Transaksi */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="enable-admin-auth" 
                checked={enableAdminAuth}
                onCheckedChange={(checked) => setEnableAdminAuth(checked as boolean)}
              />
              <Label htmlFor="enable-admin-auth" className="cursor-pointer">
                Aktifkan Otentikasi Admin untuk Edit/Hapus Transaksi
              </Label>
            </div>

            {/* Aktifkan Foto/Gambar Barang */}
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="enable-photo-image" 
                checked={enablePhotoImage}
                onCheckedChange={(checked) => setEnablePhotoImage(checked as boolean)}
              />
              <Label htmlFor="enable-photo-image" className="cursor-pointer">
                Aktifkan Foto/Gambar Barang
              </Label>
            </div>
          </div>

          {/* Upload Path */}
          <div className="space-y-2 pt-4 border-t">
            <Label htmlFor="upload-path">Lokasi Upload Files (x86)\Software Percetakan\_Joto\</Label>
            <div className="flex gap-2">
              <Input
                id="upload-path"
                value={uploadPath}
                onChange={(e) => setUploadPath(e.target.value)}
                placeholder="C:\Upload Files (x86)\Software Percetakan\_Joto\"
                className="flex-1"
              />
              <Button 
                variant="outline" 
                onClick={handleBrowseFolder}
                className="shrink-0"
              >
                <FolderOpen className="h-4 w-4 mr-2" />
                ...
              </Button>
            </div>
          </div>

          {/* Pembulatan Harga (produk yang harganya tidak dikunci) */}
          <div className="space-y-4 pt-4 border-t">
            <div>
              <Label className="text-base">Pembulatan Harga</Label>
              <p className="text-sm text-muted-foreground">
                Berlaku untuk produk yang harganya tidak dikunci. Produk dengan harga dikunci tidak pernah dibulatkan,
                dan biaya finishing tidak ikut dibulatkan. Disimpan di server sehingga berlaku untuk semua komputer.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="enable-price-rounding"
                checked={roundingEnabled}
                onCheckedChange={(checked) => setRoundingEnabled(checked as boolean)}
              />
              <Label htmlFor="enable-price-rounding" className="cursor-pointer">
                Aktifkan pembulatan harga
              </Label>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="rounding-multiple">Kelipatan Pembulatan</Label>
                <Input
                  id="rounding-multiple"
                  type="number"
                  min={1}
                  value={roundingMultiple}
                  onChange={(e) => setRoundingMultiple(e.target.value)}
                  placeholder="1000"
                  disabled={!roundingEnabled}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="rounding-mode">Arah Pembulatan</Label>
                <Select value={roundingMode} onValueChange={(value) => setRoundingMode(value as RoundingMode)} disabled={!roundingEnabled}>
                  <SelectTrigger id="rounding-mode">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nearest">Terdekat</SelectItem>
                    <SelectItem value="up">Selalu ke atas</SelectItem>
                    <SelectItem value="down">Selalu ke bawah</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="min-unit-price">Harga Minimum per Unit</Label>
                <Input
                  id="min-unit-price"
                  type="number"
                  min={0}
                  value={minUnitPrice}
                  onChange={(e) => setMinUnitPrice(e.target.value)}
                  placeholder="10000"
                />
                <p className="text-xs text-muted-foreground">Isi 0 untuk tanpa harga minimum. Tidak berlaku untuk produk dengan harga dikunci.</p>
              </div>
            </div>

            <div className="text-sm text-muted-foreground">
              Contoh:{' '}
              {ROUNDING_PREVIEW_VALUES.map((value, i) => (
                <span key={value}>
                  {i > 0 && ', '}
                  {formatRupiah(value)} → <span className="font-medium text-foreground">{formatRupiah(roundPrice(value, pricingRoundingDraft))}</span>
                </span>
              ))}
            </div>
          </div>

          {/* Pembulatan Dimensi Minimal */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t">

            <div className="space-y-2">
              <Label htmlFor="dimension-rounding">Pembulatan Dimensi Minimal</Label>
              <Input
                id="dimension-rounding"
                type="number"
                value={minimalDimensionRounding}
                onChange={(e) => setMinimalDimensionRounding(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          {/* Urutan Status Monitor */}
          <div className="space-y-2 pt-4 border-t">
            <Label htmlFor="monitor-status">Urutan Status Monitor</Label>
            <Select value={monitorStatusOrder} onValueChange={setMonitorStatusOrder}>
              <SelectTrigger id="monitor-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="No Order terlamai">No Order terlamai</SelectItem>
                <SelectItem value="No Order terbaru">No Order terbaru</SelectItem>
                <SelectItem value="Deadline terdekat">Deadline terdekat</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Cek Masa Aktif Member */}
          <div className="flex items-center space-x-2 pt-4 border-t">
            <Checkbox 
              id="check-member-expiry" 
              checked={checkMemberExpiry}
              onCheckedChange={(checked) => setCheckMemberExpiry(checked as boolean)}
            />
            <Label htmlFor="check-member-expiry" className="cursor-pointer">
              Cek Masa Aktif Member
            </Label>
          </div>
        </CardContent>
      </Card>

      {/* Tombol Simpan */}
      <div className="flex justify-end pt-4">
        <Button onClick={handleSaveAll} size="lg" className="px-8" disabled={isSavingPricing}>
          {isSavingPricing ? 'Menyimpan...' : 'Simpan Pengaturan Transaksi'}
        </Button>
      </div>
    </div>
  );
};
