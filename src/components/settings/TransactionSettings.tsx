import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Receipt, FolderOpen } from 'lucide-react';

export const TransactionSettings = () => {
  const { toast } = useToast();
  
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
  const [nominalRounding, setNominalRounding] = useState('0');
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
    const savedNominalRounding = localStorage.getItem('transaction_nominalRounding');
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
    if (savedNominalRounding) setNominalRounding(savedNominalRounding);
    if (savedMinimalDimensionRounding) setMinimalDimensionRounding(savedMinimalDimensionRounding);
    if (savedMonitorStatusOrder) setMonitorStatusOrder(savedMonitorStatusOrder);
    if (savedCheckMemberExpiry !== null) setCheckMemberExpiry(savedCheckMemberExpiry === 'true');
  }, []);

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

  const handleSaveAll = () => {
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
    localStorage.setItem('transaction_nominalRounding', nominalRounding);
    localStorage.setItem('transaction_minimalDimensionRounding', minimalDimensionRounding);
    localStorage.setItem('transaction_monitorStatusOrder', monitorStatusOrder);
    localStorage.setItem('transaction_checkMemberExpiry', checkMemberExpiry.toString());
    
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

          {/* Pembulatan Nominal & Dimensi Minimal */}
          <div className="grid grid-cols-2 gap-4 pt-4 border-t">
            <div className="space-y-2">
              <Label htmlFor="nominal-rounding">Pembulatan Nominal</Label>
              <Input
                id="nominal-rounding"
                type="number"
                value={nominalRounding}
                onChange={(e) => setNominalRounding(e.target.value)}
                placeholder="0"
              />
            </div>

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
        <Button onClick={handleSaveAll} size="lg" className="px-8">
          Simpan Pengaturan Transaksi
        </Button>
      </div>
    </div>
  );
};
