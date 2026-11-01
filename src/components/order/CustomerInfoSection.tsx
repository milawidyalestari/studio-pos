import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { useCustomers } from '@/hooks/useCustomers';
import CustomerModal from '@/components/CustomerModal';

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
  const { customers, isLoading } = useCustomers();
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  // Index item yang disorot lewat keyboard (ArrowUp/ArrowDown); -1 = belum ada
  const [activeIndex, setActiveIndex] = useState(-1);
  // Warna hover hanya aktif setelah mouse benar-benar digerakkan di atas daftar.
  // Tanpa ini, item yang kebetulan muncul di bawah kursor yang diam langsung tampak tersorot saat mengetik.
  const [isPointerActive, setIsPointerActive] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const handleCustomerSelect = (customerId: string) => {
    const selectedCustomer = customers?.find(c => c.id === customerId);
    if (selectedCustomer) {
      onFormDataChange('customerId', customerId);
      onFormDataChange('customer', selectedCustomer.nama);
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  const handleCustomerInputChange = (value: string) => {
    onFormDataChange('customer', value);
    // Clear customer ID when manually typing
    onFormDataChange('customerId', '');
    // Only show dropdown if input is focused and has content
    setShowDropdown(isInputFocused && value.length > 0);
  };

  // Show dropdown only when input is focused and has content, or when creating new order with empty input
  React.useEffect(() => {
    if (!isEditMode && formData.customer.length === 0) {
      setShowDropdown(true);
    } else if (isEditMode) {
      setShowDropdown(isInputFocused && formData.customer.length > 0);
    }
  }, [formData.customer, isInputFocused, isEditMode]);

  const handleCustomerCreated = (newCustomer: { id: string; nama: string }) => {
    onFormDataChange('customer', newCustomer.nama);
    onFormDataChange('customerId', newCustomer.id);
    setShowCustomerModal(false);
  };

  // Pencocokan nama: abaikan huruf besar/kecil dan spasi di awal/akhir
  const normalizeName = (name: string | null | undefined) => (name || '').trim().toLowerCase();
  const query = normalizeName(formData.customer);

  const filteredCustomers = customers?.filter(customer => 
    normalizeName(customer.nama).includes(query)
  ) || [];

  // Nama yang muncul lebih dari sekali ditampilkan dengan kode agar bisa dibedakan
  const duplicateNames = new Set(
    filteredCustomers
      .map(c => normalizeName(c.nama))
      .filter((name, i, all) => all.indexOf(name) !== i)
  );

  // Sorotan keyboard di-reset setiap kali teks berubah atau dropdown ditutup
  React.useEffect(() => {
    setActiveIndex(-1);
    setIsPointerActive(false);
  }, [formData.customer, showDropdown]);

  // Pastikan item yang disorot keyboard tetap terlihat di dalam dropdown yang bisa di-scroll
  React.useEffect(() => {
    if (activeIndex < 0 || !dropdownRef.current) return;
    const activeEl = dropdownRef.current.children[activeIndex] as HTMLElement | undefined;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const handleCustomerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        e.preventDefault();
        if (!showDropdown) {
          setShowDropdown(true);
          return;
        }
        if (filteredCustomers.length === 0) return;
        setIsPointerActive(false); // keyboard mengambil alih sorotan
        const last = filteredCustomers.length - 1;
        setActiveIndex(prev => {
          if (e.key === 'ArrowDown') return prev >= last ? 0 : prev + 1;
          return prev <= 0 ? last : prev - 1;
        });
        return;
      }
      case 'Enter': {
        // 1. Item yang sedang disorot keyboard
        if (showDropdown && activeIndex >= 0 && filteredCustomers[activeIndex]) {
          e.preventDefault();
          handleCustomerSelect(filteredCustomers[activeIndex].id);
          return;
        }

        // 2. Tepat satu customer dengan nama yang sama persis. Jika ada beberapa,
        //    jangan pilih sembarangan: biarkan dropdown terbuka agar pengguna memilih.
        if (query && !formData.customerId) {
          const exactMatches = (customers || []).filter(c => normalizeName(c.nama) === query);
          if (exactMatches.length === 1) {
            e.preventDefault();
            handleCustomerSelect(exactMatches[0].id);
            return;
          }
          if (exactMatches.length > 1) {
            e.preventDefault();
            setShowDropdown(true);
            return;
          }
        }

        // 3. Dropdown terbuka tanpa pilihan: jangan sampai Enter men-submit form (cetak nota)
        if (showDropdown) {
          e.preventDefault();
        }
        return;
      }
      case 'Escape':
        if (showDropdown) {
          e.preventDefault();
          setShowDropdown(false);
        }
        return;
    }
  };

  return (
    <>
      <div className="mb-4">
        <div className="flex gap-2 mb-2">
          <div className="flex-1 relative">
            <div className="flex items-center justify-between mb-1">
              <Label htmlFor="customer" className="text-sm font-medium">Customer</Label>
              {rightHeaderExtra}
            </div>
            <Input
              id="customer"
              ref={inputRef}
              value={formData.customer}
              onChange={(e) => handleCustomerInputChange(e.target.value)}
              onKeyDown={handleCustomerKeyDown}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => {
                setIsInputFocused(false);
                setTimeout(() => setShowDropdown(false), 200);
              }}
              placeholder="Masukkan nama customer"
              className="mt-1 h-8"
              autoComplete="off"
              role="combobox"
              aria-expanded={showDropdown}
              aria-controls="customer-listbox"
              aria-activedescendant={activeIndex >= 0 ? `customer-option-${activeIndex}` : undefined}
            />
            
            {/* Dropdown for customer suggestions */}
            {showDropdown && (
              <div ref={dropdownRef} id="customer-listbox" role="listbox" onMouseMove={() => setIsPointerActive(true)} className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                {filteredCustomers.length > 0 ? (
                  filteredCustomers.map((customer, index) => (
                    <div
                      key={customer.id}
                      id={`customer-option-${index}`}
                      role="option"
                      aria-selected={index === activeIndex}
                      className={`px-3 py-2 cursor-pointer text-sm ${
                        index === activeIndex
                          ? 'bg-[#0050C8] text-white' // dipilih lewat keyboard
                          : isPointerActive
                            ? 'text-gray-900 hover:bg-blue-50 hover:text-[#0050C8]' // hover mouse
                            : 'text-gray-900'
                      }`}
                      onMouseDown={() => handleCustomerSelect(customer.id)}
                    >
                      {customer.nama} ({customer.level})
                      {duplicateNames.has(normalizeName(customer.nama)) && customer.kode && ` · ${customer.kode}`}
                    </div>
                  ))
                ) : (
                  <div key="no-customers" className="px-3 py-2 text-sm text-gray-500">
                    {formData.customer.length > 0 ? 'No customers found' : 'Select a customer'}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-col items-center justify-end">
            {rightActionExtra}
            <Button 
              type="button" 
              size="sm" 
              className="bg-[#0050C8] hover:bg-[#003a9b] h-8 mt-1"
              onClick={() => setShowCustomerModal(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        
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

      <CustomerModal
        open={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        onCustomerCreated={handleCustomerCreated}
      />
    </>
  );
};

export default CustomerInfoSection;
