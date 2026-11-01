import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useCustomers } from '@/hooks/useCustomers';
import CustomerModal from '@/components/CustomerModal';

interface CustomerAutocompleteProps {
  customer: string;
  customerId?: string;
  onFieldChange: (field: 'customer' | 'customerId', value: string) => void;
  isEditMode?: boolean;
  rightHeaderExtra?: React.ReactNode;
  rightActionExtra?: React.ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
}

/**
 * Input nama customer dengan daftar autocomplete (navigasi keyboard, Enter memilih nama yang
 * sama persis, tidak memilih sembarangan bila ada nama ganda) dan tombol tambah customer.
 */
const CustomerAutocomplete = ({ customer, customerId, onFieldChange, isEditMode = false, rightHeaderExtra, rightActionExtra, inputRef }: CustomerAutocompleteProps) => {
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
      onFieldChange('customerId', customerId);
      onFieldChange('customer', selectedCustomer.nama);
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  const handleCustomerInputChange = (value: string) => {
    onFieldChange('customer', value);
    // Clear customer ID when manually typing
    onFieldChange('customerId', '');
    // Only show dropdown if input is focused and has content
    setShowDropdown(isInputFocused && value.length > 0);
  };

  // Show dropdown only when input is focused and has content, or when creating new order with empty input
  React.useEffect(() => {
    if (!isEditMode && customer.length === 0) {
      setShowDropdown(true);
    } else if (isEditMode) {
      setShowDropdown(isInputFocused && customer.length > 0);
    }
  }, [customer, isInputFocused, isEditMode]);

  const handleCustomerCreated = (newCustomer: { id: string; nama: string }) => {
    onFieldChange('customer', newCustomer.nama);
    onFieldChange('customerId', newCustomer.id);
    setShowCustomerModal(false);
  };

  // Pencocokan nama: abaikan huruf besar/kecil dan spasi di awal/akhir
  const normalizeName = (name: string | null | undefined) => (name || '').trim().toLowerCase();
  const query = normalizeName(customer);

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
  }, [customer, showDropdown]);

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
        if (query && !customerId) {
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
      <div className="flex gap-2 mb-2">
        <div className="flex-1 relative">
          <div className="flex items-center justify-between mb-1">
            <Label htmlFor="customer" className="text-sm font-medium">Customer</Label>
            {rightHeaderExtra}
          </div>
          <Input
            id="customer"
            ref={inputRef}
            value={customer}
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
                  {customer.length > 0 ? 'No customers found' : 'Select a customer'}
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

      <CustomerModal
        open={showCustomerModal}
        onClose={() => setShowCustomerModal(false)}
        onCustomerCreated={handleCustomerCreated}
      />
    </>
  );
};

export default CustomerAutocomplete;
