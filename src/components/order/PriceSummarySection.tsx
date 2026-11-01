import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCurrency } from '@/services/masterData';
import { Textarea } from '../ui/textarea';
import { usePaymentTypes } from '@/hooks/usePaymentTypes';
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select';

interface PriceSummarySectionProps {
  formData: {
    notes: string | number | readonly string[];
    discount: number;
    discount_type: 'percent' | 'nominal';
    ppn: number;
    payment_method: string;
    paymentType: string;
    jasaDesain: string;
    biayaLain: string;
    downPayment: string;
    pelunasan: string;
    taxChecked: boolean;
  };
  totalPrice: number;
  subtotal: number;
  onFormDataChange: (field: string, value: number | string | boolean) => void;
}

const PriceSummarySection: React.FC<PriceSummarySectionProps> = ({ formData, totalPrice, subtotal, onFormDataChange }) => {
  const { data: paymentTypes, isLoading: paymentTypesLoading, error: paymentTypesError } = usePaymentTypes();

  // Debug: log payment types data
  React.useEffect(() => {
    console.log('Payment types from database:', paymentTypes);
  }, [paymentTypes]);

  // Get all payment types from database (including Cash if it exists)
  const allPaymentTypes = paymentTypes || [];

  // Add Cash as default option if not in database
  const availablePaymentTypes = allPaymentTypes.length > 0
    ? allPaymentTypes
    : [{ id: 'cash', payment_method: 'Cash', code: 'CASH', type: 'Cash' }];

  // Controlled value for payment method (should be ID)
  const selectedPaymentTypeId = formData.paymentType || '';

  // Find the selected payment type for display
  const selectedPaymentType = availablePaymentTypes.find(pt => pt.id === selectedPaymentTypeId);

  // Calculate total including service costs
  const designService = formData.jasaDesain ? Number(formData.jasaDesain) : 0;
  const otherCosts = formData.biayaLain ? Number(formData.biayaLain) : 0;
  const totalWithServices = subtotal + designService + otherCosts;

  // Calculate discount
  const [discountSymbol, setDiscountSymbol] = useState<'%' | '#'>(formData.discount_type === 'nominal' ? '#' : '%');
  const [isDownPaymentEnabled, setIsDownPaymentEnabled] = useState(!!formData.downPayment);
  const [isPelunasanEnabled, setIsPelunasanEnabled] = useState(!!formData.pelunasan);

  // Sync state when formData changes externally (load edit order, reset form, after save)
  React.useEffect(() => {
    setIsDownPaymentEnabled(!!formData.downPayment);
  }, [formData.downPayment]);

  React.useEffect(() => {
    setIsPelunasanEnabled(!!formData.pelunasan);
  }, [formData.pelunasan]);

  React.useEffect(() => {
    if (formData.discount_type) {
        setDiscountSymbol(formData.discount_type === 'nominal' ? '#' : '%');
    }
  }, [formData.discount_type]);

  // Metode pembayaran hanya bisa dipilih jika uang muka atau pelunasan dicentang
  const isPaymentMethodEnabled = isDownPaymentEnabled || isPelunasanEnabled;

  // Uang muka dan pelunasan tidak boleh diisi bersamaan: jika salah satu aktif, yang lain terkunci
  const isDownPaymentLocked = isPelunasanEnabled && !isDownPaymentEnabled;
  const isPelunasanLocked = isDownPaymentEnabled && !isPelunasanEnabled;

  const discountPercent = formData.discount ? Number(formData.discount) : 0;
  const discountAmount = discountSymbol === '%' 
    ? (totalWithServices * discountPercent / 100) 
    : discountPercent;
  const totalAfterDiscount = totalWithServices - discountAmount;

  // Calculate tax (PPN)
  const taxPercent = formData.ppn ? Number(formData.ppn) : 0;
  const isTaxChecked = typeof formData.taxChecked === 'string' ? formData.taxChecked === 'true' : Boolean(formData.taxChecked);
  const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
  const totalAfterTax = totalAfterDiscount + taxAmount;

  // Bulatkan ke integer untuk mata uang IDR (tidak ada sen)
  const roundedTotal = Math.round(totalAfterTax);

  // Calculate remaining amount (Sisa)
  const downPaymentAmount = formData.downPayment ? Number(formData.downPayment) : 0;
  const pelunasanAmount = formData.pelunasan ? Number(formData.pelunasan) : 0;
  const sisa = roundedTotal - (downPaymentAmount + pelunasanAmount);

  // Untuk input PPN dan Discount agar 0 menjadi placeholder
  const ppnValue = String(formData.ppn) === '' || String(formData.ppn) === '0' ? '' : formData.ppn;
  const discountValue = String(formData.discount) === '' || String(formData.discount) === '0' ? '' : formData.discount;

  return (
    <div className="border-t bg-white pl-4 pr-4 pt-2 pb-4 flex-shrink-0">
      <div className="flex justify-between items-center mb-3">
        <span className="text-lg font-semibold">TOTAL</span>
        <span className="text-2xl font-bold text-[#0050C8]">{formatCurrency(roundedTotal)}</span>
      </div>
      {/* 2-column grid layout, compact and aligned */}
      <div className="grid grid-cols-2 gap-6 items-start mb-2">
        {/* Left column: vertical alignment, compact */}
        <div className="flex flex-col gap-2">
          {/* Tax */}
          <div className="flex items-center gap-3">
            <Label className="text-sm font-medium w-16 mr-2">PPN</Label>
            <Checkbox className="ml-0" checked={formData.taxChecked} onCheckedChange={val => onFormDataChange('taxChecked', !!val)} />
            <Input
              value={ppnValue}
              onChange={(e) => {
                const val = e.target.value;
                onFormDataChange('ppn', val === '' ? '' : Number(val));
              }}
              className="h-8 px-2 py-1 flex-1"
              type="number"
              placeholder="0"
            />
            <span className="text-sm ml-1 mr-16">%</span>
          </div>
          {/* Discount */}
          <div className="flex items-center gap-3">
            <Label className="text-sm font-medium w-16">Diskon</Label>
            <span className="w-6" />
            <Input
              value={discountValue}
              onChange={(e) => {
                const val = e.target.value;
                onFormDataChange('discount', val === '' ? '' : Number(val));
              }}
              type="number"
              className="h-8 px-2 py-1 flex-1"
              placeholder="0"
            />
            <span 
              className="text-sm ml-1 mr-16 cursor-pointer hover:text-blue-600 transition-colors select-none font-bold"
              onClick={() => {
                const newSymbol = discountSymbol === '%' ? '#' : '%';
                setDiscountSymbol(newSymbol);
                onFormDataChange('discount_type', newSymbol === '#' ? 'nominal' : 'percent');
              }}
              title="Klik untuk ganti tipe diskon (% / #)"
            >
              {discountSymbol}
            </span>
          </div>
          <div className="flex items-center">
            <Label className="text-sm font-medium w-28">Pembayaran</Label>
            <Select value={selectedPaymentTypeId} onValueChange={val => onFormDataChange('paymentType', val)} disabled={!isPaymentMethodEnabled}>
              <SelectTrigger
                className={`h-8 flex-1 mr-14 ${!isPaymentMethodEnabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
                title={!isPaymentMethodEnabled ? 'Centang Uang Muka atau Pelunasan terlebih dahulu' : undefined}
              >
                <SelectValue placeholder="Pilih Metode">
                  {selectedPaymentType ? selectedPaymentType.payment_method : 'Pilih Metode'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {paymentTypesLoading && <SelectItem value="loading" disabled>Loading...</SelectItem>}
                {paymentTypesError && <SelectItem value="error" disabled>Error loading payment types</SelectItem>}
                {!paymentTypesLoading && !paymentTypesError && availablePaymentTypes.map((paymentType) => (
                  <SelectItem key={paymentType.id} value={paymentType.id}>
                    {paymentType.payment_method}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {/* Right column: label beside input */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <div className="flex items-center w-28 justify-between">
              <Label className="text-sm font-medium">Uang Muka</Label>
              <input
                type="checkbox"
                className={`h-3.5 w-3.5 rounded border-gray-300 ${isDownPaymentLocked ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                checked={isDownPaymentEnabled}
                disabled={isDownPaymentLocked}
                title={isDownPaymentLocked ? 'Kosongkan Pelunasan terlebih dahulu' : undefined}
                onChange={(e) => {
                  const enabled = e.target.checked;
                  setIsDownPaymentEnabled(enabled);
                  if (!enabled) onFormDataChange('downPayment', '');
                }}
              />
            </div>
            <Input
              value={formData.downPayment ? `Rp ${parseFloat(formData.downPayment).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : ''}
              placeholder="Rp 0"
              className="h-8 px-2 py-1 flex-1"
              disabled={!isDownPaymentEnabled}
              onChange={(e) => {
                const rawValue = e.target.value.replace(/[^\d]/g, '');
                onFormDataChange('downPayment', rawValue);
              }}
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center w-28 justify-between">
              <Label className="text-sm font-medium">Pelunasan</Label>
              <input
                type="checkbox"
                className={`h-3.5 w-3.5 rounded border-gray-300 ${isPelunasanLocked ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
                checked={isPelunasanEnabled}
                disabled={isPelunasanLocked}
                onChange={(e) => {
                  setIsPelunasanEnabled(e.target.checked);
                  if (e.target.checked) {
                    onFormDataChange('pelunasan', String(Math.max(0, sisa)));
                  } else {
                    onFormDataChange('pelunasan', '');
                  }
                }}
                title={isPelunasanLocked ? 'Kosongkan Uang Muka terlebih dahulu' : 'Fill sisa'}
              />
            </div>
            <Input
              value={formData.pelunasan ? `Rp ${parseFloat(formData.pelunasan).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : ''}
              placeholder="Rp 0"
              className="h-8 px-2 py-1 flex-1"
              disabled={!isPelunasanEnabled}
              onChange={(e) => {
                const rawValue = e.target.value.replace(/[^\d]/g, '');
                onFormDataChange('pelunasan', rawValue);
              }}
            />
          </div>
          <div className="flex items-center gap-3">
            <Label className="text-sm font-medium w-28">Sisa</Label>
            <Input
              value={sisa <= 0 ? "LUNAS" : formatCurrency(sisa)}
              readOnly
              className={`h-8 px-2 py-1 flex-1 ${sisa <= 0 ? 'bg-green-100 text-green-800 font-semibold' : 'bg-gray-100'}`}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PriceSummarySection;
