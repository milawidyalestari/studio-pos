import React from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import CustomerAutocomplete from './CustomerAutocomplete';

interface CustomerInfoSectionProps {
  formData: {
    customer: string;
    customerId?: string;
    outdoor: boolean;
    laserPrinting: boolean;
    mugNota: boolean;
    tanggal: string;
    waktu: string;
    estimasi: string;
    estimasiWaktu: string;
    createdAt?: string; // Tanggal pembuatan order
  };
  onFormDataChange: (field: string, value: string | boolean) => void;
  isEditMode?: boolean;
  rightHeaderExtra?: React.ReactNode;
  rightActionExtra?: React.ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
}

const CustomerInfoSection = ({ formData, onFormDataChange, isEditMode = false, rightHeaderExtra, rightActionExtra, inputRef }: CustomerInfoSectionProps) => {
  const { customer, customerId } = formData;

  return (
    <>
      <div className="mb-4">
        <CustomerAutocomplete
          customer={customer}
          customerId={customerId}
          onFieldChange={onFormDataChange}
          isEditMode={isEditMode}
          rightHeaderExtra={rightHeaderExtra}
          rightActionExtra={rightActionExtra}
          inputRef={inputRef}
        />

        <div className="flex items-center space-x-6 mb-3">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="outdoor"
              checked={formData.outdoor}
              onCheckedChange={(checked) => onFormDataChange('outdoor', !!checked)}
            />
            <Label htmlFor="outdoor" className="text-sm text-[#0050C8]">Outdoor/Indoor</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="laser"
              checked={formData.laserPrinting}
              onCheckedChange={(checked) => onFormDataChange('laserPrinting', !!checked)}
            />
            <Label htmlFor="laser" className="text-sm text-[#0050C8]">Laser Printing</Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="mug"
              checked={formData.mugNota}
              onCheckedChange={(checked) => onFormDataChange('mugNota', !!checked)}
            />
            <Label htmlFor="mug" className="text-sm text-[#0050C8]">Mug/Nota/Stemple</Label>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div>
            <Label htmlFor="tanggal" className="text-sm font-medium">
              {isEditMode ? 'Tanggal Dibuat' : 'Tanggal Order'}
            </Label>
            {isEditMode && formData.createdAt ? (
              <div key="tanggal-display" className="mt-1 h-8 px-2 py-1 bg-gray-100 border border-gray-300 rounded-md text-sm flex items-center">
                {new Date(formData.createdAt).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: '2-digit',
                  year: '2-digit'
                })}
              </div>
            ) : (
              <Input
                key="tanggal-input"
                id="tanggal"
                type="date"
                value={formData.tanggal}
                onChange={(e) => onFormDataChange('tanggal', e.target.value)}
                className="mt-1 h-8 pl-2"
              />
            )}
          </div>
          <div>
            <Label htmlFor="waktu" className="text-sm font-medium">Jam Order</Label>
            <Input
              id="waktu"
              type="time"
              value={formData.waktu}
              onChange={(e) => onFormDataChange('waktu', e.target.value)}
              className="mt-1 h-8"
            />
          </div>
          <div>
            <Label htmlFor="estimasi" className="text-sm font-medium">Deadline</Label>
            <Input
              id="estimasi"
              type="date"
              value={formData.estimasi}
              onChange={(e) => onFormDataChange('estimasi', e.target.value)}
              className="mt-1 h-8 pl-2"
            />
          </div>
          <div>
            <Label htmlFor="estimasiWaktu" className="text-sm font-medium">Jam Deadline</Label>
            <Input
              id="estimasiWaktu"
              type="time"
              value={formData.estimasiWaktu}
              onChange={(e) => onFormDataChange('estimasiWaktu', e.target.value)}
              className="mt-1 h-8"
            />
          </div>
        </div>
      </div>

    </>
  );
};

export default CustomerInfoSection;
