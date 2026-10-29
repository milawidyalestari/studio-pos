import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatCurrency } from '@/services/masterData';
import { Employee } from '@/types';

interface ServiceCostSectionFormData {
  notes: string;
  jasaDesain: string;
  biayaLain: string;
  admin: string;
  desainer: string;
  komputer: string;
}

interface ServiceCostSectionProps {
  formData: ServiceCostSectionFormData;
  totalPrice: number;
  onFormDataChange: (field: keyof ServiceCostSectionFormData, value: string) => void;
  designers: Employee[];
  loadingDesigners?: boolean;
  admins: Employee[];
  loadingAdmins?: boolean;
  isEditingItem?: boolean;
  isEditMode?: boolean;
}

const ServiceCostSection = ({ formData, totalPrice, onFormDataChange, designers, loadingDesigners, admins, loadingAdmins, isEditingItem, isEditMode = false }: ServiceCostSectionProps) => {
  const getDisplayValue = (value: string) => {
    if (!value) return '';
    const numericValue = Number(value);
    if (!numericValue || Number.isNaN(numericValue)) {
      return '';
    }
    return formatCurrency(numericValue);
  };

  const handleCurrencyChange = (field: keyof ServiceCostSectionFormData, inputValue: string) => {
    const rawValue = inputValue.replace(/[^\d]/g, '');
    const sanitized = rawValue.replace(/^0+/, '');
    onFormDataChange(field, sanitized);
  };

  return (
    <>
      <div className="grid grid-cols-3 gap-3 mb-3">
        <div>
          <Label htmlFor="jasaDesain" className="text-sm font-medium">Biaya Desain</Label>
          <Input
            id="jasaDesain"
            value={getDisplayValue(formData.jasaDesain)}
            onChange={(e) => handleCurrencyChange('jasaDesain', e.target.value)}
            placeholder="Rp 0"
            className={`mt-1 h-8 ${isEditingItem ? 'bg-gray-100 cursor-not-allowed' : ''}`}
            disabled={isEditingItem}
          />
        </div>
        <div>
          <Label htmlFor="biayaLain" className="text-sm font-medium">Biaya Lain</Label>
          <Input
            id="biayaLain"
            value={getDisplayValue(formData.biayaLain)}
            onChange={(e) => handleCurrencyChange('biayaLain', e.target.value)}
            placeholder="Rp 0"
            className={`mt-1 h-8 ${isEditingItem ? 'bg-gray-100 cursor-not-allowed' : ''}`}
            disabled={isEditingItem}
          />
        </div>
        <div>
          <Label htmlFor="subTotal" className="text-sm font-medium">Sub Total</Label>
          <Input
            id="subTotal"
            value={formatCurrency(totalPrice)}
            readOnly
            className="mt-1 bg-gray-100 h-8"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <Label htmlFor="admin" className="text-sm font-medium">Admin</Label>
          {/* Abaikan value kosong: Radix Select di dalam <form> memicu onValueChange('') saat opsi belum dimuat */}
          <Select value={formData.admin} onValueChange={(value) => { if (value) onFormDataChange('admin', value); }} disabled={isEditingItem}>
            <SelectTrigger className={`mt-1 h-8 ${isEditingItem ? 'bg-gray-100 cursor-not-allowed' : ''}`}>
              <SelectValue placeholder="Pilih Admin" />
            </SelectTrigger>
            <SelectContent>
            {loadingAdmins ? (
                <SelectItem value="loading" disabled>Loading...</SelectItem>
            ) : (
              admins.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>{emp.nama}</SelectItem>
              ))
            )}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="desainer" className="text-sm font-medium">Designer</Label>
          <Select value={formData.desainer} onValueChange={(value) => { if (value) onFormDataChange('desainer', value); }} disabled={isEditingItem}>
            <SelectTrigger className={`mt-1 h-8 ${isEditingItem ? 'bg-gray-100 cursor-not-allowed' : ''}`}>
              <SelectValue placeholder="Pilih Designer" />
            </SelectTrigger>
            <SelectContent>
            {loadingDesigners ? (
                <SelectItem value="loading" disabled>Loading...</SelectItem>
            ) : (
              designers.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>{emp.nama}</SelectItem>
              ))
            )}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="komputer" className="text-sm font-medium">Komputer</Label>
          <Input
            id="komputer"
            value={formData.komputer}
            onChange={(e) => onFormDataChange('komputer', e.target.value)}
            placeholder="Lokasi File"
            className={`mt-1 h-8 ${isEditingItem ? 'bg-gray-100 cursor-not-allowed' : ''}`}
            disabled={isEditingItem}
          />
        </div>
      </div>
    </>
  );
};

export default ServiceCostSection;
