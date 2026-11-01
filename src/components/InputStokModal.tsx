import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { useMaterials } from '@/hooks/useMaterials';
import { databaseService } from '@/services/databaseService';
import { useToast } from '@/hooks/use-toast';
import dayjs from 'dayjs';

interface InputStokModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const InputStokModal: React.FC<InputStokModalProps> = ({ open, onClose, onSuccess }) => {
  const { toast } = useToast();
  const { materials, refetch } = useMaterials();
  const [inputStokForm, setInputStokForm] = useState({ 
    materialId: '', 
    stok_masuk: '', 
    stok_opname: '' 
  });
  const [inputStokMode, setInputStokMode] = useState<'input' | 'usage'>('input');
  const [inputStokLoading, setInputStokLoading] = useState(false);
  const [inputStokError, setInputStokError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInputStokError(null);
    setInputStokLoading(true);

    if (!inputStokForm.materialId) {
      setInputStokError('Bahan/Material wajib dipilih');
      setInputStokLoading(false);
      return;
    }

    const material = materials.find(m => m.id === inputStokForm.materialId);
    if (!material) {
      setInputStokLoading(false);
      return;
    }

    const jumlah = parseInt(inputStokForm.stok_masuk) || 0;
    const stokOpname = inputStokForm.stok_opname !== '' ? parseInt(inputStokForm.stok_opname) : null;
    let newStokAkhir = material.stok_akhir || 0;
    const updatePayload: Record<string, number> = {};

    if (stokOpname !== null) {
      updatePayload.stok_opname = stokOpname;
      if (inputStokMode === 'input') {
        newStokAkhir = stokOpname + jumlah;
        updatePayload.stok_masuk = (material.stok_masuk || 0) + jumlah;
      } else if (inputStokMode === 'usage') {
        newStokAkhir = stokOpname - jumlah;
        updatePayload.stok_keluar = (material.stok_keluar || 0) + jumlah;
      } else {
        newStokAkhir = stokOpname;
      }
      updatePayload.stok_akhir = newStokAkhir;
    } else {
      if (inputStokMode === 'input') {
        newStokAkhir += jumlah;
        updatePayload.stok_masuk = (material.stok_masuk || 0) + jumlah;
      } else if (inputStokMode === 'usage') {
        newStokAkhir -= jumlah;
        updatePayload.stok_keluar = (material.stok_keluar || 0) + jumlah;
      }
      updatePayload.stok_akhir = newStokAkhir;
    }

    try {
      await databaseService.update('materials', material.id, updatePayload);

      // Catat mutasi stok
      if (inputStokMode === 'input') {
        await databaseService.create('inventory_movements', {
          material_id: material.id,
          tanggal: dayjs().toISOString(),
          tipe_mutasi: 'stok_masuk',
          jumlah: jumlah,
          keterangan: `Input stok masuk${stokOpname !== null ? ` (opname: ${stokOpname})` : ''}`,
          user_id: null,
        });
      } else if (inputStokMode === 'usage') {
        await databaseService.create('inventory_movements', {
          material_id: material.id,
          tanggal: dayjs().toISOString(),
          tipe_mutasi: 'stok_keluar',
          jumlah: jumlah,
          keterangan: `Penggunaan stok${stokOpname !== null ? ` (opname: ${stokOpname})` : ''}`,
          user_id: null,
        });
      }

      toast({ 
        title: 'Berhasil', 
        description: `Stok ${inputStokMode === 'input' ? 'masuk' : 'keluar'} berhasil dicatat` 
      });

      setInputStokLoading(false);
      setInputStokForm({ materialId: '', stok_masuk: '', stok_opname: '' });
      setInputStokMode('input');
      refetch();
      
      if (onSuccess) {
        onSuccess();
      }
      
      onClose();
    } catch (error) {
      console.error('Error updating stock:', error);
      toast({ 
        title: 'Error', 
        description: 'Gagal mengupdate stok', 
        variant: 'destructive' 
      });
      setInputStokLoading(false);
    }
  };

  const handleClose = () => {
    setInputStokForm({ materialId: '', stok_masuk: '', stok_opname: '' });
    setInputStokMode('input');
    setInputStokError(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Input Stok Masuk & Penggunaan</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Pilih Bahan/Material</Label>
            <Select
              value={inputStokForm.materialId}
              onValueChange={value => setInputStokForm(prev => ({ ...prev, materialId: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Pilih bahan..." />
              </SelectTrigger>
              <SelectContent>
                {materials.map(m => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.nama} ({m.kode})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {inputStokError && <p className="text-red-500 text-sm">{inputStokError}</p>}
          </div>

          <div className="space-y-2">
            <Label>Mode</Label>
            <RadioGroup value={inputStokMode} onValueChange={(val: 'input' | 'usage') => setInputStokMode(val)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="input" id="mode-input" />
                <Label htmlFor="mode-input" className="font-normal cursor-pointer">
                  Stok Masuk
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="usage" id="mode-usage" />
                <Label htmlFor="mode-usage" className="font-normal cursor-pointer">
                  Penggunaan Stok
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label>Jumlah {inputStokMode === 'input' ? 'Masuk' : 'Keluar'}</Label>
            <Input
              type="number"
              value={inputStokForm.stok_masuk}
              onChange={e => setInputStokForm(prev => ({ ...prev, stok_masuk: e.target.value }))}
              placeholder="0"
              min="0"
            />
          </div>

          <div className="space-y-2">
            <Label>Stok Opname (Opsional)</Label>
            <Input
              type="number"
              value={inputStokForm.stok_opname}
              onChange={e => setInputStokForm(prev => ({ ...prev, stok_opname: e.target.value }))}
              placeholder="Kosongkan jika tidak ada"
              min="0"
            />
            <p className="text-xs text-gray-500">
              Isi jika ingin set stok opname sebagai basis perhitungan
            </p>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Batal
            </Button>
            <Button type="submit" disabled={inputStokLoading} className="bg-green-600 hover:bg-green-700">
              {inputStokLoading ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default InputStokModal;
