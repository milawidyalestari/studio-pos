import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { authService } from '../services/authService';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { X, Printer, FileText, ChevronDown, Loader2, Info } from 'lucide-react';
import { SPKPreview, ReceiptPreview, NotaPreview, CashierNotaPreview, PelunasanPreview } from './print/PrintPreviews';
import { Checkbox } from './ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select';
import { usePrintService } from '../hooks/usePrintService';
import { printService } from '../services/printService';
import { getNotaSettings } from '../utils/notaSettings';
import { getStrukSettings } from '../utils/strukSettings';
import { notaPrintService } from '../services/notaPrintService';
import { PaymentStamp } from './print/PaymentStamp';
import { usePaymentTypes } from '../hooks/usePaymentTypes';

export interface PrintOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onPrint: () => void | Promise<void>;
  title: string;
  orderList?: Array<{
    id: string;
    item: string; // Product name (not code)
    quantity: number;
    subTotal: number;
    finishing?: string; // Add finishing field
    ukuran?: {
      panjang?: string;
      lebar?: string;
    };
    [key: string]: any;
  }>;
  previewContent?: React.ReactNode;
  printType: 'spk' | 'receipt' | 'nota' | 'cashier-nota' | 'pelunasan' | 'other';
  orderData?: {
    orderNumber?: string;
    customerName?: string;
    totalAmount?: number;
    [key: string]: any;
  };
  onCloseAndReopenRequestOrder?: () => void;
  preventCloseOnOutsideClick?: boolean;
  orderId?: string; // Add orderId for updating payment data
  onPaymentSaved?: () => void; // Callback after payment is saved
  showPayButton?: boolean; // Option to hide the Bayar button
}

export const PrintOverlay: React.FC<PrintOverlayProps> = ({
  isOpen,
  onClose,
  onPrint,
  title,
  orderList = [],
  previewContent,
  printType,
  orderData,
  onCloseAndReopenRequestOrder,
  preventCloseOnOutsideClick = false,
  orderId,
  onPaymentSaved,
  showPayButton = true
}) => {
  // Print service hook
  const {
    isPrinting,
    printSettings: servicePrintSettings,
    updatePrintSettings,
    print,
    printerConfigs,
    paperSizes,
    fontTypes,
    densitySettings,
    getAvailablePrinters,
    getSystemPrinters
  } = usePrintService();

  // Payment types hook
  const { data: paymentTypes = [], isLoading: isLoadingPaymentTypes } = usePaymentTypes();

  // Advanced print settings for SPK
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [printSettings, setPrintSettings] = useState({
    destination: "epson-tm-t20",
    paperSize: "80mm-continuous",
    printMode: "esc-pos",
    cutType: "partial",
    feedLines: "3",
    printDensity: "normal",
    characterSet: "cp437",
    fontType: "font-a",
    printSpeed: "normal",
    buzzer: "enabled",
    drawerKick: "disabled",
    copies: "1"
  });
  const [printOptions, setPrintOptions] = useState({
    outdoor: orderData?.outdoor || false,
    indoor: false,
    laserPrinting: orderData?.laserPrinting || false,
    mugNotaStempel: orderData?.mugNota || false,
  });

  // State for nota print status
  const [notaPrintStatus, setNotaPrintStatus] = useState<boolean | null>(null);
  const [isCheckingNotaStatus, setIsCheckingNotaStatus] = useState(false);

  // State for saving payment
  const [isSavingPayment, setIsSavingPayment] = useState(false);

  // Cooldown to prevent accidental enter/keypress execution when overlay mounts
  const [isCooldown, setIsCooldown] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setIsCooldown(true);
      const timer = setTimeout(() => {
        setIsCooldown(false);
      }, 800); // 800ms cooldown for smooth visibility transition
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const printButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen && printButtonRef.current && !isCooldown) {
      printButtonRef.current.focus();
    }
  }, [isOpen, isCooldown]);

  // State for payment form data (editable in print nota)
  const [paymentFormData, setPaymentFormData] = useState({
    ppn: orderData?.ppn || 0,
    discount: orderData?.discount || 0,
    taxChecked: orderData?.taxChecked || false,
    downPayment: orderData?.downPayment || 0,
    pelunasan: orderData?.pelunasan || 0,
    paymentType: orderData?.paymentType || '',
  });

  // Update payment form data when orderData changes
  useEffect(() => {
    setPaymentFormData({
      ppn: orderData?.ppn || 0,
      discount: orderData?.discount || 0,
      taxChecked: orderData?.taxChecked || false,
      downPayment: orderData?.downPayment || 0,
      pelunasan: orderData?.pelunasan || 0,
      paymentType: orderData?.paymentType || '',
    });
  }, [orderData]);

  // Update printOptions when orderData changes
  useEffect(() => {
    setPrintOptions({
      outdoor: orderData?.outdoor || false,
      indoor: false,
      laserPrinting: orderData?.laserPrinting || false,
      mugNotaStempel: orderData?.mugNota || false,
    });
  }, [orderData]);

  // Check nota print status when component opens
  useEffect(() => {
    if (isOpen && printType === 'nota' && orderData?.orderNumber) {
      checkNotaPrintStatus();
    }
  }, [isOpen, printType, orderData?.orderNumber]);

  // Function to check nota print status
  const checkNotaPrintStatus = async () => {
    if (!orderData?.orderNumber) return;

    setIsCheckingNotaStatus(true);
    try {
      const status = await notaPrintService.getNotaPrintStatus(orderData.orderNumber);
      setNotaPrintStatus(status);
    } catch (error) {
      console.error('Error checking nota print status:', error);
      setNotaPrintStatus(null);
    } finally {
      setIsCheckingNotaStatus(false);
    }
  };

  // Function to reset nota print status for re-printing
  const resetNotaPrintStatus = async () => {
    if (!orderData?.orderNumber) return;

    try {
      const result = await notaPrintService.resetNotaPrintStatus(orderData.orderNumber);
      if (result.success) {
        setNotaPrintStatus(false);
        console.log('Nota print status reset successfully');
      } else {
        console.error('Failed to reset nota print status:', result.message);
      }
    } catch (error) {
      console.error('Error resetting nota print status:', error);
    }
  };

  // Initialize all items as selected by default
  useEffect(() => {
    if (orderList.length > 0) {
      const allItemIds = orderList.map((item, index) => item.id || index.toString());
      setSelectedItems(allItemIds);
    }
  }, [orderList]);

  // Convert orderList to PrintItem format for SPK
  const printItems = orderList.map((item, index) => {
    const printItem = {
      id: item.id || index.toString(),
      name: item.item,
      description: item.description || item.notes || '',
      dimensions: item.ukuran?.panjang && item.ukuran?.lebar && item.ukuran.panjang !== '' && item.ukuran.lebar !== '' && item.ukuran.panjang !== 'null' && item.ukuran.lebar !== 'null'
        ? `${item.ukuran.panjang} x ${item.ukuran.lebar}`
        : '-',
      quantity: `@${item.quantity}`,
      location: item.finishing || 'Lembaran',
      subTotal: item.subTotal || 0,
    };
    return printItem;
  });

  const handleItemSelect = (itemId: string) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  // Handle save payment data to order
  const handleSavePayment = async () => {
    if (!orderId) {
      alert('Order ID tidak ditemukan. Tidak dapat menyimpan pembayaran.');
      return;
    }

    setIsSavingPayment(true);
    try {
      // Import useOrders hook functions
      const { databaseService } = await import('@/services/databaseService');
      await databaseService.initialize();

      // Prepare payment data update
      const paymentUpdateData = {
        down_payment: Number(paymentFormData.downPayment) || 0,
        pelunasan: Number(paymentFormData.pelunasan) || 0,
        ppn: Number(paymentFormData.ppn) || 0,
        discount: Number(paymentFormData.discount) || 0,
        tax_checked: Boolean(paymentFormData.taxChecked),
        payment_type: paymentFormData.paymentType || null,
      };

      console.log('Saving payment data:', paymentUpdateData);

      // Update order with payment data
      await databaseService.update('orders', orderId, paymentUpdateData);

      console.log('Payment data saved successfully');
      alert('Data pembayaran berhasil disimpan!');

      // Call callback if provided
      if (onPaymentSaved) {
        onPaymentSaved();
      }
    } catch (error) {
      console.error('Error saving payment data:', error);
      alert('Gagal menyimpan data pembayaran. Silakan coba lagi.');
    } finally {
      setIsSavingPayment(false);
    }
  };

  // Handle print with native service
  const handleNativePrint = async () => {
    // Prevent multiple clicks
    if (isPrinting) {
      console.log('Print already in progress, ignoring click');
      return;
    }

    // Check if items are selected for SPK and Pelunasan
    if ((printType === 'spk' || printType === 'pelunasan') && selectedItems.length === 0) {
      alert('Silakan pilih item yang akan di-print terlebih dahulu!');
      return;
    }

    // Generate content for printing (outside try-catch so it's accessible in catch block)
    const content = generatePrintContent();

    try {
      console.log('Starting native print...');
      console.log('Generated content length:', content.length);

      // Update service settings
      updatePrintSettings({
        destination: printSettings.destination,
        paperSize: printSettings.paperSize,
        cutType: printSettings.cutType,
        fontType: printSettings.fontType,
        density: printSettings.printDensity,
        copies: parseInt(printSettings.copies)
      });

      // Override destination with saved printer from settings based on print type
      const notaSettings = getNotaSettings();
      let savedPrinter = '';
      if (printType === 'nota' || printType === 'cashier-nota' || printType === 'pelunasan') {
        savedPrinter = notaSettings.printer?.notaPrinter || '';
      } else if (printType === 'spk') {
        savedPrinter = notaSettings.printer?.spkPrinter || '';
      }
      // Use saved printer if set, otherwise keep default destination
      const effectiveDestination = savedPrinter || printSettings.destination;

      console.log('Print settings updated:', printSettings, 'Effective printer:', effectiveDestination);

      // Print using service
      const job = {
        type: printType as 'spk' | 'receipt' | 'nota' | 'cashier-nota' | 'pelunasan',
        content: content,
        settings: {
          destination: effectiveDestination,
          paperSize: printSettings.paperSize,
          cutType: printSettings.cutType,
          fontType: printSettings.fontType,
          density: printSettings.printDensity,
          copies: parseInt(printSettings.copies),
          pageWidth: notaSettings.printer?.paperWidth || 80
        },
        orderData: {
          ...orderData,
          outdoor: printOptions.outdoor,
          laserPrinting: printOptions.laserPrinting,
          mugNota: printOptions.mugNotaStempel,
        },
        orderList: orderList,
        selectedItems: selectedItems
      };

      const success = await print(job);

      if (success) {
        console.log('Print successful');
        if (onPrint) {
          console.log('Executing onPrint reward/save callback...');
          await onPrint();
        }
        
        // Closing the overlay after successful print AND callback completion
        onClose();
        // If this is SPK or Nota print and we have the callback, reopen Request Order modal
        if ((printType === 'spk' || printType === 'nota') && onCloseAndReopenRequestOrder) {
          onCloseAndReopenRequestOrder();
        }
      } else {
        console.error('Print failed');
        // Show error message and open browser print dialog
        alert('Print gagal. Membuka dialog print browser...');
        // Fallback to browser print dialog
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(content);
          printWindow.document.close();
          printWindow.focus();
          printWindow.print();
          printWindow.close();
        }
        // Call onPrint to trigger database update
        if (onPrint) {
          await onPrint();
        }
      }
    } catch (error) {
      console.error('Print error:', error);
      alert('Error saat print. Membuka dialog print browser...');
      // Fallback to browser print dialog
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(content);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
        printWindow.close();
      }
      // Call onPrint to trigger database update
      if (onPrint) {
        await onPrint();
      }
    }
  };

  // Generate content for printing based on print preview format
  const generatePrintContent = (): string => {
    let content = '';
    const notaSettings = getNotaSettings();
    const paperWidth = notaSettings.printer?.paperWidth || 80;

    // Thermal printers have hardware margins. We set the page size to the paper width,
    // but limit the body width to ensure it fits within the printable area.
    // E.g., for 80mm paper, typical printable area is 72mm.
    const printableWidth = paperWidth === 58 ? 48 : paperWidth === 76 ? 70 : 72;
    const marginSide = (paperWidth - printableWidth) / 2; // Calculating exactly how many mm of margin left/right

    const paperCss = `
      * { box-sizing: border-box; }
      @page { 
        size: ${paperWidth}mm auto; 
        margin: 0; 
      }
      body { 
        width: 100% !important; 
        max-width: ${printableWidth}mm !important; 
        margin: 0 auto !important; 
        margin-left: ${marginSide}mm !important; 
        margin-right: ${marginSide}mm !important;
        padding: 0 4px !important;
        overflow: hidden; 
      }
    `;

    if (printType === 'spk') {
      // Get struk settings for SPK header
      const strukSettings = getStrukSettings();

      // Generate HTML content for SPK - simplified format
      content = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            ${paperCss}
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: Arial, sans-serif;
              font-size: 11px;
              line-height: 1.4;
              font-weight: bold;
              padding-top: 12px;
              padding-bottom: 12px;
            }
            .header {
              text-align: center;
              font-size: 14px;
              font-weight: bold;
              margin-bottom: 8px;
            }
            .order-number {
              text-align: center;
              font-size: 12px;
              font-weight: bold;
              margin-bottom: 12px;
            }
            .checkbox-group {
              display: flex;
              gap: 12px;
              justify-content: center;
              margin-bottom: 12px;
              flex-wrap: wrap;
              font-size: 10px;
            }
            .checkbox-item {
              display: flex;
              align-items: center;
              gap: 3px;
            }
            input[type="checkbox"] {
              width: 12px;
              height: 12px;
              accent-color: black;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              font-size: 11px;
              margin-bottom: 4px;
            }
            .info-label {
              font-weight: bold;
              flex: 0 0 auto;
            }
            .info-value {
              text-align: right;
              flex: 1;
              padding-left: 20px;
            }
            .separator {
              border-top: 1px solid black;
              margin: 8px 0;
            }
            .items-section {
              margin: 8px 0;
            }
            .item {
              font-size: 10px;
              margin-bottom: 6px;
            }
            .item-name {
              display: flex;
              justify-content: space-between;
              font-weight: bold;
              margin-bottom: 2px;
            }
            .item-details {
              display: flex;
              justify-content: space-between;
              font-size: 9px;
              color: #333;
              margin-bottom: 2px;
            }
            .item-finishing {
              display: flex;
              justify-content: flex-end;
              font-size: 9px;
              color: #333;
            }
            @media print {
              body { 
                margin: 0;
                padding: 12px;
              }
            }
          </style>
        </head>
        <body>
          ${strukSettings.spk.showHeader ? `<div class="header">${strukSettings.spk.headerText}</div>` : ''}
          <div class="order-number">${orderData?.orderNumber || 'N/A'}</div>
          
          <div class="checkbox-group">
            <label class="checkbox-item">
              <input type="checkbox" ${printOptions.outdoor ? 'checked' : ''} />
              <span>Outdoor/Indoor</span>
            </label>
            <label class="checkbox-item">
              <input type="checkbox" ${printOptions.laserPrinting ? 'checked' : ''} />
              <span>Laser</span>
            </label>
            <label class="checkbox-item">
              <input type="checkbox" ${printOptions.mugNotaStempel ? 'checked' : ''} />
              <span>Mug/Nota/Stamp</span>
            </label>
          </div>
          
          <div class="info-row">
            <span class="info-label">Nama</span>
            <span>${orderData?.customerName || 'N/A'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Tanggal</span>
            <span>${new Date().toLocaleDateString('id-ID')}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Deadline</span>
            <span>${(() => {
          if (orderData?.estimasi) {
            const deadline = new Date(orderData.estimasi).toLocaleDateString('id-ID', {
              timeZone: 'Asia/Kuala_Lumpur',
              year: 'numeric',
              month: '2-digit',
              day: '2-digit'
            });
            let result = deadline;
            if (orderData?.estimasiWaktu) {
              result += ` | ${orderData.estimasiWaktu.slice(0, 5)}`;
            }
            return result;
          }
          return 'Tidak ditentukan';
        })()}</span>
          </div>
          
          <div class="separator"></div>
          
          <div class="items-section">
            <div style="font-weight: bold; margin-bottom: 5px; font-size: 11px;">Nama Bahan:</div>
            ${orderList.filter((item, index) => {
          return selectedItems.includes(item.id || index.toString());
        }).map(item => {
          const description = item.description || item.notes || '';
          const size = item.ukuran || {};
          const finishing = item.finishing || 'Lembaran';
          const dimensions = (size.panjang && size.lebar && size.panjang !== '' && size.lebar !== '' &&
            size.panjang !== 'null' && size.lebar !== 'null') ?
            `${size.panjang} x ${size.lebar}` : '-';

          return `
                <div class="item">
                  <div class="item-name">
                    <span>${item.item}</span>
                    <span>${dimensions}</span>
                  </div>
                  ${description ? `<div class="item-details"><span>${description}</span><span>@${item.quantity}</span></div>` : `<div class="item-details"><span></span><span>@${item.quantity}</span></div>`}
                  <div class="item-finishing"><span>${finishing}</span></div>
                </div>
              `;
        }).join('')}
          </div>
          
          <div class="separator"></div>
          
          <div class="info-row">
            <span class="info-label">Kom</span>
            <span>${orderData?.komputer || '???'}</span>
          </div>
          <div class="info-row">
            <span class="info-label">Designer</span>
            <span>${orderData?.desainer || '???'}</span>
          </div>
        </body>
        </html>
      `;
    } else if (printType === 'receipt') {
      // Receipt format
      content += 'RECEIPT\n';
      content += '=======\n';
      content += 'Azuro System\n';
      content += `${new Date().toLocaleDateString('id-ID')}\n\n`;

      content += `Order: ${orderData?.orderNumber || 'N/A'}\n`;
      content += `Customer: ${orderData?.customerName || 'N/A'}\n\n`;

      content += 'Items:\n';
      content += '------\n';
      orderList.forEach(item => {
        const unitPrice = Number(item.quantity) > 0 ? item.subTotal / Number(item.quantity) : 0;
        content += `${item.item}\n`;
        const description = item.description || item.notes || '';
        if (description) {
          content += `  (${description})\n`;
        }
        if (item.ukuran?.panjang && item.ukuran?.lebar) {
          content += `  ${item.ukuran.panjang} x ${item.ukuran.lebar}\n`;
        }
        content += `  ${item.quantity} x Rp ${unitPrice.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}\n`;
        content += `  Total: Rp ${item.subTotal.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}\n\n`;
      });

      content += `Total: Rp ${(orderData?.totalAmount || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
    } else if (printType === 'nota') {
      // Get custom nota settings for body content
      const notaSettings = getNotaSettings();
      // Get struk settings for header/logo (unified with cashier)
      const strukSettings = getStrukSettings();

      // Get current date and time
      const now = new Date();
      const dateStr = now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      const timeStr = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
      });

      // Generate HTML content for nota - with full header including logo and business info
      content = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <base href="${window.location.origin}${window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1)}">
          <style>
            ${paperCss}
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: Arial, sans-serif;
              font-size: 11px;
              line-height: 1.4;
              font-weight: bold;
              padding: 12px;
            }
            .logo-container {
              text-align: center;
              margin-bottom: 8px;
            }
            .logo {
              max-width: 60px;
              max-height: 60px;
              object-fit: contain;
            }
            .header {
              text-align: center;
              font-size: 14px;
              font-weight: bold;
              margin-bottom: 4px;
            }
            .business-info {
              text-align: center;
              font-size: 9px;
              font-weight: normal;
              color: #666;
              margin-bottom: 4px;
              line-height: 1.3;
            }
            .datetime {
              text-align: center;
              font-size: 9px;
              font-weight: normal;
              color: #666;
              margin-bottom: 8px;
            }
            .section {
              margin-bottom: 10px;
            }
            .section-title {
              font-weight: bold;
              font-size: 11px;
              margin-bottom: 6px;
            }
            .item {
              font-size: 10px;
              margin-bottom: 6px;
              padding-bottom: 6px;
              border-bottom: 1px solid #ddd;
            }
            .item:last-child {
              border-bottom: none;
              margin-bottom: 0;
              padding-bottom: 0;
            }
            .item-header {
              display: flex;
              justify-content: space-between;
              font-weight: bold;
              margin-bottom: 2px;
            }
            .item-name {
              font-weight: bold;
              font-size: 11px;
            }
            .item-dimensions {
              font-size: 11px;
              font-weight: bold;
              text-align: right;
            }
            .item-details {
              display: flex;
              justify-content: space-between;
              font-size: 9px;
              color: #333;
            }
            .item-price {
              font-size: 9px;
            }
            .item-subtotal {
              font-weight: bold;
              font-size: 9px;
              text-align: right;
            }
            .payment-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 3px;
              font-size: 11px;
            }
            .payment-label {
              font-weight: bold;
            }
            .payment-value {
              font-weight: bold;
              text-align: right;
            }
            .total-row {
              font-weight: bold;
              font-size: 12px;
              border-top: 1px solid black;
              border-bottom: 1px solid black;
              padding: 3px 0;
              margin: 5px 0;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 4px;
              font-size: 11px;
            }
            .info-label {
              font-weight: bold;
              flex: 0 0 auto;
            }
            .info-value {
              text-align: right;
              flex: 1;
              padding-left: 20px;
            }
            .separator {
              border-top: 1px solid black;
              margin: 8px 0;
            }
            .payment-stamp {
              text-align: center;
              margin: 15px 0 10px 0;
              opacity: 0.8;
            }
            .stamp-image {
              object-fit: contain;
            }
            .footer-text {
              text-align: center;
              margin-top: 10px;
              font-size: 10px;
              color: #666;
            }
            @media print {
              body { margin: 0; padding: 12px; }
            }
          </style>
        </head>
        <body>
          ${strukSettings.struk.logo.url && strukSettings.struk.logo.url.trim() !== '' ? `
            <div class="logo-section" style="text-align: center; margin-bottom: 5px;">
              <img src="${strukSettings.struk.logo.url}" alt="Company Logo" style="width: 120px; height: 60px; margin: 0 auto; display: block; object-fit: contain;">
            </div>
          ` : `
            <div class="logo-section" style="text-align: center; margin-bottom: 5px;">
              <img src="app-icon.svg" alt="Company Logo" style="width: 120px; height: 60px; margin: 0 auto; display: block; object-fit: contain;">
            </div>
          `}
          
          ${strukSettings.struk.showHeader ? `
            <div class="header" style="text-align: center; margin-bottom: 5px;">
              <div style="font-size: 14px; font-weight: bold;">
                ${strukSettings.struk.headerText}
              </div>
            </div>
          ` : ''}
          
          ${strukSettings.struk.showBusinessInfo ? `
            <div class="business-info" style="text-align: center; margin-bottom: 5px; font-size: 11px; color: #666;">
              <div style="font-weight: bold;">${strukSettings.struk.businessInfo.name}</div>
              <div>${strukSettings.struk.businessInfo.address}</div>
              <div>${strukSettings.struk.businessInfo.phone}</div>
              <div>${strukSettings.struk.businessInfo.website}</div>
            </div>
          ` : ''}
          
          <div class="datetime">${dateStr} ${timeStr}</div>
          
          <div class="separator"></div>
          
          <div class="section">
            <div class="info-row">
              <span class="info-label">Customer:</span>
              <span class="info-value">${orderData?.customerName || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Order Number:</span>
              <span class="info-value">${orderData?.orderNumber || 'N/A'}</span>
            </div>

          </div>
          
          <div class="separator"></div>
          
          <div class="section">
            <div class="section-title">Items:</div>
            ${orderList.filter((item, index) => {
        if (printType === 'nota') {
          return selectedItems.length === 0 || selectedItems.includes(item.id || index.toString());
        }
        return true;
      }).map(item => {
        const size = item.ukuran || {};
        const description = item.description || item.notes || '';
        const unitPrice = Number(item.quantity) > 0 ? item.subTotal / Number(item.quantity) : 0;
        const dimensions = (size.panjang && size.lebar && size.panjang !== '' && size.lebar !== '' &&
          size.panjang !== 'null' && size.lebar !== 'null') ?
          `${size.panjang} x ${size.lebar}` : '-';

        return `
                <div class="item">
                  <div class="item-header">
                    <span class="item-name">${item.item}</span>
                    <span class="item-dimensions">${dimensions}</span>
                  </div>
                  ${description ? `<div style="font-size: 9px; color: #666; margin-bottom: 2px; font-style: italic;">${description}</div>` : ''}
                  <div class="item-details">
                    <span class="item-price">@${item.quantity} x Rp ${unitPrice.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                    <span class="item-subtotal">Rp ${item.subTotal.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                  </div>
                </div>
              `;
      }).join('')}
          </div>
          
          <div class="separator"></div>
          
          <div class="payment-row">
            <span class="payment-label">Subtotal:</span>
            <span class="payment-value">${(() => {
          if (printType === 'nota') {
            const selectedOrderItems = orderList.filter((item, index) =>
              selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
            );
            const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
            return `Rp ${subtotal.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
          }
          return `Rp ${(orderData?.totalAmount || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
        })()}</span>
          </div>
          ${orderData?.desain > 0 ? `
            <div class="payment-row">
              <span class="payment-label">Desain:</span>
              <span class="payment-value">Rp ${(orderData.desain).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
            </div>
          ` : ''}
          ${(orderData?.biayaLainnya || 0) > 0 ? `
            <div class="payment-row">
              <span class="payment-label">Biaya Lainnya:</span>
              <span class="payment-value">Rp ${(orderData.biayaLainnya).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
            </div>
          ` : ''}
          ${paymentFormData.downPayment > 0 ? `
            <div class="payment-row">
              <span class="payment-label">Down Payment:</span>
              <span class="payment-value">Rp ${(paymentFormData.downPayment).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
            </div>
          ` : ''}
          ${(paymentFormData.pelunasan || 0) > 0 ? `
            <div class="payment-row">
              <span class="payment-label">Pelunasan:</span>
              <span class="payment-value">Rp ${(paymentFormData.pelunasan).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
            </div>
          ` : ''}
          <div class="payment-row total-row">
            <span class="payment-label">Sisa Pembayaran:</span>
            <span class="payment-value">${(() => {
          // Calculate total based on selected items for nota - using paymentFormData for real-time updates
          if (printType === 'nota') {
            const selectedOrderItems = orderList.filter((item, index) =>
              selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
            );
            const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
            const totalWithServices = subtotal + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);

            // Calculate discount
            const discountPercent = paymentFormData.discount || 0;
            const discountAmount = discountPercent > 0 ? (totalWithServices * discountPercent / 100) : 0;
            const totalAfterDiscount = totalWithServices - discountAmount;

            // Calculate tax
            const taxPercent = paymentFormData.ppn || 0;
            const isTaxChecked = paymentFormData.taxChecked;
            const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
            const totalAfterTax = totalAfterDiscount + taxAmount;

            // Bulatkan ke integer untuk mata uang IDR (tidak ada sen)
            const roundedTotal = Math.round(totalAfterTax);
            const downPayment = paymentFormData.downPayment || 0;
            const pelunasan = paymentFormData.pelunasan || 0;
            const remaining = roundedTotal - downPayment - pelunasan;

            // Show "LUNAS" if payment is complete, otherwise show remaining amount
            if (remaining <= 0) {
              return 'Lunas';
            }
            return `Rp ${Math.max(0, remaining).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
          }

          // For other print types, calculate remaining amount
          const totalAmount = (orderData?.totalAmount || 0) + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);
          const downPayment = orderData?.downPayment || 0;
          const pelunasan = orderData?.pelunasan || 0;
          const remaining = totalAmount - downPayment - pelunasan;

          // Show "LUNAS" if payment is complete, otherwise show remaining amount
          if (remaining <= 0) {
            return 'Lunas';
          }
          return `Rp ${Math.max(0, remaining).toLocaleString('id-ID')}`;
        })()}</span>
          </div>
          
          <div style="border-top: 1px solid #ddd; margin: 10px 0;"></div>
          
          <div class="section">
            <div class="info-row">
              <span class="info-label">Pembayaran:</span>
              <span class="info-value">${(() => {
          // Get payment type name based on payment_type_id
          if (paymentFormData.paymentType) {
            const paymentType = paymentTypes.find(pt => pt.id === paymentFormData.paymentType);
            return paymentType?.payment_method || 'Cash';
          }
          return 'Cash';
        })()}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Kasir:</span>
              <span class="info-value">${orderData?.admin || 'Admin'}</span>
            </div>
          </div>
          
          ${(() => {
          // Calculate payment status for stamp - place above footer - using paymentFormData for real-time updates
          const selectedOrderItems = orderList.filter((item, index) =>
            selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
          );
          const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
          const totalWithServices = subtotal + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);

          // Calculate discount
          const discountPercent = paymentFormData.discount || 0;
          const discountAmount = discountPercent > 0 ? (totalWithServices * discountPercent / 100) : 0;
          const totalAfterDiscount = totalWithServices - discountAmount;

          // Calculate tax
          const taxPercent = paymentFormData.ppn || 0;
          const isTaxChecked = paymentFormData.taxChecked;
          const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
          const totalAfterTax = totalAfterDiscount + taxAmount;

          // Apply custom rounding
          // Bulatkan ke integer untuk mata uang IDR
          const roundedTotal = Math.round(totalAfterTax);
          const downPayment = paymentFormData.downPayment || 0;
          const pelunasan = paymentFormData.pelunasan || 0;
          const totalPaid = downPayment + pelunasan;
          const remaining = roundedTotal - totalPaid;

          // Only consider "Lunas" if payment has been made and remaining is 0 or less
          const isLunas = totalPaid > 0 && remaining <= 0;

          // Get struk settings for lunas logo
          const strukSettings = getStrukSettings();

          // Only show stamp for "Lunas" status and if stamp is enabled from struk settings
          if (!strukSettings.struk.showLunasLogo || !isLunas || !strukSettings.struk.lunasLogo.url) {
            return '';
          }

          return `
              <div class="payment-stamp">
                <img class="stamp-image" src="${strukSettings.struk.lunasLogo.url}" alt="Lunas Stamp" style="height: 60px; width: auto; object-fit: contain;" />
              </div>
            `;
        })()}

          ${(() => {
          const strukSettings = getStrukSettings();
          if (!strukSettings.struk.showFooter || !strukSettings.struk.footerText) return '';

          // Split footer text by line breaks and wrap each line in a div for proper centering
          const footerLines = strukSettings.struk.footerText.split('\n').map(line =>
            `<div style="text-align: center; margin: 2px 0;">${line.trim()}</div>`
          ).join('');

          return `
              <div class="footer-text" style="text-align: center; margin-top: 10px; font-size: 11px; color: #666;">
                ${footerLines}
              </div>
            `;
        })()}
        </body>
        </html>
      `;
    } else if (printType === 'cashier-nota') {
      // Get custom nota settings for cashier
      const notaSettings = getNotaSettings();
      const strukSettings = getStrukSettings();

      // Calculate payment amounts
      // paymentStage: 'lunas' (default), 'dp' (nota DP), 'pelunasan' (nota pelunasan)
      const paymentStage = orderData?.paymentStage || 'lunas';
      const totalAmount = orderData?.totalAmount || 0;
      const amountPaidNow = paymentStage === 'lunas' ? totalAmount : (orderData?.amountPaidNow || 0);
      const cashReceived = orderData?.cashReceived || amountPaidNow;
      const changeAmount = cashReceived - amountPaidNow;
      const remainingAfterPayment = paymentStage === 'dp' ? (orderData?.remaining || 0) : 0;
      const formatRp = (value: number) => `Rp ${Math.round(value || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

      // Get current date and time
      const now = new Date();
      const dateStr = now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      const timeStr = now.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit'
      });

      // Generate HTML content for cashier nota - matching standard nota layout precisely but with cashier specifics
      content = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <base href="${window.location.origin}${window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1)}">
          <style>
             ${paperCss}
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: Arial, sans-serif;
              font-size: 11px;
              line-height: 1.4;
              font-weight: bold;
              padding: 12px;
            }
            .logo-container {
              text-align: center;
              margin-bottom: 8px;
            }
            .logo {
              max-width: 60px;
              max-height: 60px;
              object-fit: contain;
            }
            .header {
              text-align: center;
              font-size: 14px;
              font-weight: bold;
              margin-bottom: 4px;
            }
            .business-info {
              text-align: center;
              font-size: 9px;
              font-weight: normal;
              color: #666;
              margin-bottom: 4px;
              line-height: 1.3;
            }
            .section {
              margin-bottom: 10px;
            }
            .item {
              font-size: 10px;
              margin-bottom: 6px;
              padding-bottom: 6px;
              border-bottom: 1px dashed #ddd;
            }
            .item:last-child {
              border-bottom: none;
              margin-bottom: 0;
              padding-bottom: 0;
            }
            .item-header {
              display: flex;
              justify-content: space-between;
              font-weight: bold;
              margin-bottom: 2px;
            }
            .item-name {
              font-weight: bold;
              font-size: 11px;
            }
            .item-details {
              display: flex;
              justify-content: space-between;
              font-size: 9px;
              color: #333;
            }
            .item-price {
              font-size: 9px;
            }
            .item-subtotal {
              font-weight: bold;
              font-size: 9px;
              text-align: right;
            }
            .payment-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 3px;
              font-size: 11px;
            }
            .payment-label {
              font-weight: bold;
            }
            .payment-value {
              font-weight: bold;
              text-align: right;
            }
            .total-row {
              font-weight: bold;
              font-size: 12px;
              border-top: 2px solid black;
              border-bottom: 2px solid black;
              padding: 3px 0;
              margin: 5px 0;
            }
            .info-row {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 4px;
              font-size: 11px;
            }
            .info-label {
              font-weight: bold;
              flex: 0 0 auto;
            }
            .info-value {
              text-align: right;
              flex: 1;
              padding-left: 20px;
            }
            .separator {
              border-top: 2px solid black;
              margin: 8px 0;
            }
            .payment-stamp {
              text-align: center;
              margin: 15px 0 10px 0;
              opacity: 0.8;
            }
            .stamp-image {
              object-fit: contain;
            }
            .footer-text {
              text-align: center;
              margin-top: 10px;
              font-size: 10px;
              color: #666;
            }
            @media print {
              body { margin: 0; padding: 12px; }
            }
          </style>
        </head>
        <body>
          ${strukSettings.struk.logo.url && strukSettings.struk.logo.url.trim() !== '' ? `
            <div class="logo-section" style="text-align: center; margin-bottom: 5px;">
              <img src="${strukSettings.struk.logo.url}" alt="Company Logo" style="width: 120px; height: 60px; margin: 0 auto; display: block; object-fit: contain;">
            </div>
          ` : `
            <div class="logo-section" style="text-align: center; margin-bottom: 5px;">
              <img src="app-icon.svg" alt="Company Logo" style="width: 120px; height: 60px; margin: 0 auto; display: block; object-fit: contain;">
            </div>
          `}
          
          ${strukSettings.struk.showHeader ? `
            <div class="header" style="text-align: center; margin-bottom: 5px;">
              <div style="font-size: 14px; font-weight: bold;">
                ${strukSettings.struk.headerText}
              </div>
            </div>
          ` : ''}
          
          ${strukSettings.struk.showBusinessInfo ? `
            <div class="business-info" style="text-align: center; margin-bottom: 5px; font-size: 11px; color: #000; font-weight: bold;">
              <div>${strukSettings.struk.businessInfo.name}</div>
              <div>${strukSettings.struk.businessInfo.address}</div>
              <div>${strukSettings.struk.businessInfo.phone}</div>
              <div>${strukSettings.struk.businessInfo.website}</div>
            </div>
          ` : ''}
          
          <div class="separator"></div>

          ${paymentStage !== 'lunas' ? `
            <div style="text-align: center; font-size: 14px; font-weight: bold; margin-bottom: 5px;">
              ${paymentStage === 'dp' ? 'NOTA DP (UANG MUKA)' : 'NOTA PELUNASAN'}
            </div>
          ` : ''}

          <div class="section">
            <div class="info-row">
              <span class="info-label">Transaction ID:</span>
              <span class="info-value">${orderData?.transactionId || orderData?.orderNumber || 'N/A'}</span>
            </div>
            ${paymentStage === 'pelunasan' && orderData?.pelunasanCode ? `
            <div class="info-row">
              <span class="info-label">No. Pelunasan:</span>
              <span class="info-value">${orderData.pelunasanCode}</span>
            </div>
            ` : ''}
            ${orderData?.customerName ? `
            <div class="info-row">
              <span class="info-label">Pelanggan:</span>
              <span class="info-value">${orderData.customerName}</span>
            </div>
            ` : ''}
            <div class="info-row">
              <span class="info-label">Tanggal:</span>
              <span class="info-value">${dateStr} ${timeStr}</span>
            </div>
          </div>
          
          <div class="separator"></div>
          
          <div class="section">
            ${orderList.map(item => {
        const unitPrice = Math.round(Number(item.quantity) > 0 ? Number(item.subTotal) / Number(item.quantity) : 0);

        return `
                <div class="item">
                  <div class="item-header">
                    <span class="item-name">${item.item}</span>
                  </div>
                  ${(item.description || item.notes) ? `<div style="font-size: 9px; color: #666; margin-bottom: 2px; font-style: italic;">${item.description || item.notes}</div>` : ''}
                  <div class="item-details">
                    <span class="item-price">@${Math.round(Number(item.quantity))} x Rp ${unitPrice.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                    <span class="item-subtotal">Rp ${Math.round(Number(item.subTotal)).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
                  </div>
                </div>
              `;
      }).join('')}
          </div>
          
          <div class="separator"></div>
          
          <div class="payment-row">
            <span class="payment-label">Subtotal:</span>
            <span class="payment-value">Rp ${(orderData?.subtotal || orderData?.totalAmount || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
          </div>
          ${orderData?.discount > 0 ? `
            <div class="payment-row">
              <span class="payment-label">Diskon:</span>
              <span class="payment-value">- Rp ${(orderData?.discount || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
            </div>
          ` : ''}
          ${orderData?.ppn > 0 ? `
            <div class="payment-row">
              <span class="payment-label">PPN (11%):</span>
              <span class="payment-value">Rp ${(orderData?.ppn || 0).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
            </div>
          ` : ''}
          <div class="payment-row" style="margin-top: 4px;">
            <span class="payment-label">Total:</span>
            <span class="payment-value">Rp ${totalAmount.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
          </div>
          ${paymentStage === 'dp' ? `
            <div class="payment-row">
              <span class="payment-label">DP:</span>
              <span class="payment-value">${formatRp(amountPaidNow)}</span>
            </div>
          ` : ''}
          ${paymentStage === 'pelunasan' ? `
            <div class="payment-row">
              <span class="payment-label">DP${orderData?.dpDate ? ` (${orderData.dpDate})` : ''}:</span>
              <span class="payment-value">${formatRp(orderData?.downPayment || 0)}</span>
            </div>
            <div class="payment-row">
              <span class="payment-label">Pelunasan:</span>
              <span class="payment-value">${formatRp(amountPaidNow)}</span>
            </div>
          ` : ''}
          <div class="payment-row">
            <span class="payment-label">Bayar:</span>
            <span class="payment-value">Rp ${cashReceived.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
          </div>
          <div class="payment-row">
            <span class="payment-label" style="font-size: 13px;">Kembali:</span>
            <span class="payment-value" style="font-size: 13px; font-weight: 900; ${changeAmount > 0 ? 'color: #16a34a;' : ''}">Rp ${changeAmount.toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}</span>
          </div>
          ${paymentStage !== 'lunas' ? `
            <div class="payment-row" style="margin-top: 4px;">
              <span class="payment-label" style="font-size: 13px;">Sisa Tagihan:</span>
              <span class="payment-value" style="font-size: 13px; font-weight: 900;">${remainingAfterPayment > 0 ? formatRp(remainingAfterPayment) : 'Lunas'}</span>
            </div>
          ` : ''}
          
          <div style="margin-top: 10px;"></div>
          
          <div class="section">
            ${paymentStage === 'pelunasan' && orderData?.dpPaymentMethod ? `
            <div class="info-row">
              <span class="info-label">Pembayaran DP:</span>
              <span class="info-value">${orderData.dpPaymentMethod}</span>
            </div>
            ` : ''}
            <div class="info-row">
              <span class="info-label">${paymentStage === 'dp' ? 'Pembayaran DP:' : paymentStage === 'pelunasan' ? 'Pembayaran Pelunasan:' : 'Pembayaran:'}</span>
              <span class="info-value">${orderData?.paymentMethod || 'Cash'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Kasir:</span>
              <span class="info-value">${orderData?.admin || 'Admin'}</span>
            </div>
          </div>
          
          ${strukSettings.struk.showLunasLogo && strukSettings.struk.lunasLogo.url && paymentStage !== 'dp' ? `
            <div class="payment-stamp">
              <img class="stamp-image" src="${strukSettings.struk.lunasLogo.url}" alt="Lunas Stamp" style="height: 60px; width: auto; object-fit: contain;" />
            </div>
          ` : ''}

          ${(() => {
          if (!strukSettings.struk.showFooter || !strukSettings.struk.footerText) return '';

          // Split footer text by line breaks and wrap each line in a div for proper centering
          const footerLines = strukSettings.struk.footerText.split('\n').map(line =>
            `<div style="text-align: center; margin: 2px 0;">${line.trim()}</div>`
          ).join('');

          return `
              <div class="footer-text" style="text-align: center; margin-top: 5px; font-size: 11px; color: #666;">
                ${footerLines}
              </div>
            `;
        })()}
        </body>
        </html>
      `;
    }

    return content;
  };

  // Update print options when orderData changes
  useEffect(() => {
    if (orderData) {
      setPrintOptions({
        outdoor: orderData.outdoor || false,
        indoor: false,
        laserPrinting: orderData.laserPrinting || false,
        mugNotaStempel: orderData.mugNota || false,
      });
    }
  }, [orderData]);



  const getPreviewContent = () => {
    if (previewContent) {
      return previewContent;
    }

    // Merge orderData with paymentFormData for real-time preview updates
    const mergedOrderData = {
      ...orderData,
      ...paymentFormData,
    };

    console.log('🔧 PrintOverlay getPreviewContent:', {
      printType,
      paymentType: mergedOrderData.paymentType,
      paymentTypesCount: paymentTypes.length,
      paymentTypes: paymentTypes.map(pt => ({ id: pt.id, name: pt.payment_method }))
    });

    switch (printType) {
      case 'spk':
        return <SPKPreview orderData={mergedOrderData} orderList={orderList} />;
      case 'receipt':
        return <ReceiptPreview orderData={mergedOrderData} orderList={orderList} />;
      case 'nota':
        return <NotaPreview orderData={mergedOrderData} orderList={orderList} selectedItems={selectedItems} paymentTypes={paymentTypes} />;
      case 'cashier-nota':
        return <CashierNotaPreview orderData={mergedOrderData} orderList={orderList} paymentTypes={paymentTypes} />;
      case 'pelunasan':
        return <PelunasanPreview orderData={mergedOrderData} orderList={orderList} />;
      default:
        return null;
    }
  };

  // Render interface for all print types
  if ((printType === 'spk' || printType === 'receipt' || printType === 'nota' || printType === 'cashier-nota' || printType === 'pelunasan') && isOpen) {
    return (
      <div
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300"
        onClick={(e) => {
          if (e.target === e.currentTarget && !preventCloseOnOutsideClick) {
            onClose();
          }
        }}
      >
        <div className="bg-card rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-300">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Printer className="h-5 w-5" />
              <h2 className="text-lg font-semibold">
                {printType === 'spk' ? 'Print RO' :
                  printType === 'nota' ? 'Print Nota (Order)' :
                    printType === 'cashier-nota' ? 'Print Nota (Kasir)' :
                      printType === 'pelunasan' ? 'Print Pelunasan' : 'Print'}
              </h2>

              {/* Nota Print Status Indicator */}
              {printType === 'nota' && (
                <div className="flex items-center gap-2 ml-4">
                  {isCheckingNotaStatus ? (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Mengecek status...
                    </div>
                  ) : notaPrintStatus !== null ? (
                    <div className="flex items-center gap-2">
                      {notaPrintStatus ? (
                        <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-2 py-1 rounded-md border border-green-200">
                          <FileText className="h-4 w-4" />
                          Sudah di-print
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-orange-600 bg-orange-50 px-2 py-1 rounded-md border border-orange-200">
                          <FileText className="h-4 w-4" />
                          Belum di-print
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                // Add fade out animation
                const modal = e.currentTarget.closest('.bg-card');
                if (modal) {
                  modal.classList.add('animate-out', 'fade-out', 'duration-400');
                  setTimeout(() => {
                    onClose();
                    // If this is SPK or Nota print and we have the callback, reopen Request Order modal
                    if ((printType === 'spk' || printType === 'nota') && onCloseAndReopenRequestOrder) {
                      onCloseAndReopenRequestOrder();
                    }
                  }, 400);
                } else {
                  onClose();
                  // If this is SPK or Nota print and we have the callback, reopen Request Order modal
                  if ((printType === 'spk' || printType === 'nota') && onCloseAndReopenRequestOrder) {
                    onCloseAndReopenRequestOrder();
                  }
                }
              }}
              className="hover:bg-gray-100 rounded-full p-2"
              type="button"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex h-[calc(90vh-80px)]">
            {/* Left Section - Item List + Print Settings (2/3 width) */}
            <div className="w-2/3 border-r border-border flex flex-col">
              {/* Item List Section */}
              <div className="flex-1 p-4 space-y-1 overflow-y-auto">

                {printItems.map((item) => (
                  <div
                    key={item.id}
                    className={`p - 3 rounded - lg border border - border cursor - pointer transition - colors bg - gray - 50 hover: bg - gray - 100 ${selectedItems.includes(item.id) ? 'ring-2 ring-blue-500 bg-blue-50' : ''
                      } `}
                    onClick={() => handleItemSelect(item.id)}
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 text-sm mb-1">{item.name}</h4>
                        {item.description && (
                          <p className="text-xs text-gray-700">
                            {item.description}
                          </p>
                        )}
                      </div>
                      <div className="text-right text-sm space-y-0.5 ml-4">
                        <div className="font-semibold text-gray-900">{item.dimensions}</div>
                        <div className="text-gray-600">{item.quantity}</div>
                        {printType !== 'nota' ? (
                          <div className="text-gray-600">{item.location}</div>
                        ) : (
                          <div className="text-gray-600 font-medium">
                            {new Intl.NumberFormat('id-ID', {
                              style: 'currency',
                              currency: 'IDR'
                            }).format(item.subTotal)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Service Cost Section - Only for Nota */}
              {printType === 'nota' && (
                <div className="border-t border-border bg-gray-50 pl-4 pr-4 pt-2 pb-2 flex-shrink-0">
                  <div className="text-xs font-semibold mb-1.5 text-gray-700">Informasi Tambahan</div>
                  <div className="grid grid-cols-4 gap-3 text-xs">
                    {(orderData?.desain || 0) > 0 && (
                      <div>
                        <Label className="text-[10px] text-gray-500">Biaya Desain</Label>
                        <div className="font-semibold text-gray-900 text-xs">
                          {orderData?.desain ? `Rp ${Number(orderData.desain).toLocaleString('id-ID')} ` : 'Rp 0'}
                        </div>
                      </div>
                    )}
                    {(orderData?.biayaLainnya || 0) > 0 && (
                      <div>
                        <Label className="text-[10px] text-gray-500">Biaya Lain</Label>
                        <div className="font-semibold text-gray-900 text-xs">
                          {orderData?.biayaLainnya ? `Rp ${Number(orderData.biayaLainnya).toLocaleString('id-ID')} ` : 'Rp 0'}
                        </div>
                      </div>
                    )}
                    <div>
                      <Label className="text-[10px] text-gray-500">Kasir</Label>
                      <div className="font-semibold text-gray-900 text-xs truncate" title={orderData?.admin || 'Admin'}>
                        {orderData?.admin || 'Admin'}
                      </div>
                    </div>
                    <div>
                      <Label className="text-[10px] text-gray-500">Designer</Label>
                      <div className="font-semibold text-gray-900 text-xs truncate" title={orderData?.desainer || '-'}>
                        {orderData?.desainer || '-'}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Payment Section - Only for Nota */}
              {printType === 'nota' && (
                <div className="border-t border-border bg-white pl-4 pr-4 pt-2 pb-4 flex-shrink-0">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-lg font-semibold">TOTAL</span>
                    <span className="text-2xl font-bold text-[#0050C8]">
                      {(() => {
                        const selectedOrderItems = orderList.filter((item, index) =>
                          selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
                        );
                        const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
                        const totalWithServices = subtotal + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);

                        // Calculate discount
                        const discountPercent = paymentFormData.discount || 0;
                        const discountAmount = discountPercent > 0 ? (totalWithServices * discountPercent / 100) : 0;
                        const totalAfterDiscount = totalWithServices - discountAmount;

                        // Calculate tax (PPN)
                        const taxPercent = paymentFormData.ppn || 0;
                        const isTaxChecked = paymentFormData.taxChecked;
                        const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
                        const totalAfterTax = totalAfterDiscount + taxAmount;

                        // Apply custom rounding
                        // Bulatkan ke integer untuk mata uang IDR
                        const roundedTotal = Math.round(totalAfterTax);

                        return new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR',
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0
                        }).format(roundedTotal);
                      })()}
                    </span>
                  </div>
                  {/* 2-column grid layout, compact and aligned */}
                  <div className="grid grid-cols-2 gap-6 items-start mb-2">
                    {/* Left column: vertical alignment, compact */}
                    <div className="flex flex-col gap-2">
                      {/* Tax */}
                      <div className="flex items-center gap-3">
                        <Label className="text-sm font-medium w-16 mr-2">PPN</Label>
                        <Checkbox
                          className="ml-0"
                          checked={paymentFormData.taxChecked}
                          onCheckedChange={(checked) => setPaymentFormData(prev => ({ ...prev, taxChecked: !!checked }))}
                        />
                        <Input
                          value={paymentFormData.ppn === 0 ? '' : paymentFormData.ppn}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPaymentFormData(prev => ({ ...prev, ppn: val === '' ? 0 : Number(val) }));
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
                          value={paymentFormData.discount === 0 ? '' : paymentFormData.discount}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPaymentFormData(prev => ({ ...prev, discount: val === '' ? 0 : Number(val) }));
                          }}
                          type="number"
                          className="h-8 px-2 py-1 flex-1"
                          placeholder="0"
                        />
                        <span className="text-sm ml-1 mr-16">%</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Label className="text-sm font-medium w-20">Pembayaran</Label>
                        <Select
                          value={paymentFormData.paymentType || ''}
                          onValueChange={(value) => setPaymentFormData(prev => ({ ...prev, paymentType: value }))}
                        >
                          <SelectTrigger className="h-8 flex-1 mr-16 ml-5">
                            <SelectValue placeholder="Pilih Metode" />
                          </SelectTrigger>
                          <SelectContent>
                            {isLoadingPaymentTypes && (
                              <SelectItem value="loading" disabled>Loading...</SelectItem>
                            )}
                            {!isLoadingPaymentTypes && paymentTypes.length === 0 && (
                              <SelectItem value="empty" disabled>Tidak ada metode pembayaran</SelectItem>
                            )}
                            {!isLoadingPaymentTypes && paymentTypes.map((paymentType) => (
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
                      {(paymentFormData.downPayment || 0) > 0 && (
                        <div className="flex items-center gap-3">
                          <Label className="text-sm font-medium w-28">Uang Muka</Label>
                          <Input
                            value={paymentFormData.downPayment ? `Rp ${parseFloat(paymentFormData.downPayment.toString()).toLocaleString('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} ` : ''}
                            placeholder="Rp 0"
                            className="h-8 px-2 py-1 flex-1"
                            onChange={(e) => {
                              const rawValue = e.target.value.replace(/[^\d]/g, '');
                              setPaymentFormData(prev => ({ ...prev, downPayment: rawValue === '' ? 0 : Number(rawValue) }));
                            }}
                          />
                        </div>
                      )}
                      <div className="flex items-center gap-3">
                        <Label className="text-sm font-medium w-28">Sisa</Label>
                        <Input
                          value={(() => {
                            const selectedOrderItems = orderList.filter((item, index) =>
                              selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
                            );
                            const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
                            const totalWithServices = subtotal + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);

                            // Calculate discount
                            const discountPercent = paymentFormData.discount || 0;
                            const discountAmount = discountPercent > 0 ? (totalWithServices * discountPercent / 100) : 0;
                            const totalAfterDiscount = totalWithServices - discountAmount;

                            // Calculate tax
                            const taxPercent = paymentFormData.ppn || 0;
                            const isTaxChecked = paymentFormData.taxChecked;
                            const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
                            const totalAfterTax = totalAfterDiscount + taxAmount;

                            // Apply custom rounding
                            // Bulatkan ke integer untuk mata uang IDR
                            const roundedTotal = Math.round(totalAfterTax);
                            const remaining = roundedTotal - (paymentFormData.downPayment || 0) - (paymentFormData.pelunasan || 0);

                            if (remaining <= 0) {
                              return 'LUNAS';
                            }
                            return new Intl.NumberFormat('id-ID', {
                              style: 'currency',
                              currency: 'IDR',
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0
                            }).format(Math.max(0, remaining));
                          })()}
                          readOnly
                          className={`h - 8 px - 2 py - 1 flex - 1 ${(() => {
                            const selectedOrderItems = orderList.filter((item, index) =>
                              selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
                            );
                            const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
                            const totalWithServices = subtotal + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);

                            const discountPercent = paymentFormData.discount || 0;
                            const discountAmount = discountPercent > 0 ? (totalWithServices * discountPercent / 100) : 0;
                            const totalAfterDiscount = totalWithServices - discountAmount;

                            const taxPercent = paymentFormData.ppn || 0;
                            const isTaxChecked = paymentFormData.taxChecked;
                            const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
                            const totalAfterTax = totalAfterDiscount + taxAmount;

                            // Bulatkan ke integer untuk mata uang IDR
                            const roundedTotal = Math.round(totalAfterTax);
                            const remaining = roundedTotal - (paymentFormData.downPayment || 0) - (paymentFormData.pelunasan || 0);

                            return remaining <= 0 ? 'bg-green-100 text-green-800 font-semibold' : 'bg-gray-100';
                          })()
                            } `}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>

            {/* Right Section - Request Order (1/3 width) */}
            <div className="w-1/3 bg-white flex flex-col">
              {/* Scrollable Content Area */}
              <div className="flex-1 overflow-y-auto p-4 rounded-lg m-2 border border-border">
                {/* Header */}
                {printType === 'spk' ? (
                  <div className="text-center mb-4">
                    <h3 className="text-lg font-bold text-gray-900">
                      REQUEST ORDER
                    </h3>
                    <p className="text-sm text-gray-600">{orderData?.orderNumber || 'N/A'}</p>
                  </div>
                ) : (
                  // Nota header with custom settings from both nota and struk settings
                  (() => {
                    const notaSettings = getNotaSettings();
                    const strukSettings = getStrukSettings();
                    return (
                      <div className="text-center mb-4">
                        {/* Company Logo from Struk Settings */}
                        {strukSettings.struk.logo.url && strukSettings.struk.logo.url.trim() !== '' && (
                          <div className="flex justify-center mb-2">
                            <img
                              src={strukSettings.struk.logo.url}
                              alt="Company Logo"
                              style={{
                                width: `${notaSettings.logo.width}px`,
                                height: `${notaSettings.logo.height}px`
                              }}
                              className="object-contain"
                              onError={(e) => {
                                console.error('Company logo failed to load:', strukSettings.struk.logo.url);
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          </div>
                        )}

                        {/* Struk Header from Struk Settings */}
                        {strukSettings.struk.showHeader && (
                          <div className="text-gray-900 mb-2">
                            <div className="text-lg font-bold">
                              {strukSettings.struk.headerText}
                            </div>
                          </div>
                        )}

                        {/* Custom Header from Nota Settings (if enabled) */}
                        {notaSettings.header.enabled && (
                          <div
                            className="text-gray-900 mb-2"
                            style={{
                              fontSize: `${notaSettings.header.fontSize} px`,
                              fontWeight: notaSettings.header.fontWeight as any
                            }}
                          >
                            {notaSettings.header.text}
                          </div>
                        )}

                        {/* Business Information from Struk Settings */}
                        {strukSettings.struk.showBusinessInfo && (
                          <div className="text-sm text-gray-600 space-y-1 mb-2">
                            {strukSettings.struk.businessInfo?.name && <div className="font-semibold">{strukSettings.struk.businessInfo.name}</div>}
                            {strukSettings.struk.businessInfo?.address && <div>{strukSettings.struk.businessInfo.address}</div>}
                            {strukSettings.struk.businessInfo?.phone && <div>{strukSettings.struk.businessInfo.phone}</div>}
                            {strukSettings.struk.businessInfo?.website && <div>{strukSettings.struk.businessInfo.website}</div>}
                          </div>
                        )}

                        {/* Print Timestamp */}
                        <div className="text-xs text-gray-500 text-center mb-2">
                          {(() => {
                            const now = new Date();
                            const day = now.getDate();
                            const month = now.getMonth() + 1;
                            const year = now.getFullYear();
                            const hours = now.getHours();
                            const minutes = now.getMinutes();
                            const seconds = now.getSeconds();
                            return `${day} /${month}/${year} ${hours}.${minutes.toString().padStart(2, '0')}.${seconds.toString().padStart(2, '0')} `;
                          })()}
                        </div>
                      </div>
                    );
                  })()
                )}

                {/* Checkboxes - Only for SPK */}
                {printType === 'spk' && (
                  <div className="space-y-2 mb-4">
                    <div className="flex gap-4 text-xs">
                      <label className="flex items-center gap-1">
                        <Checkbox
                          checked={printOptions.outdoor}
                          disabled={true}
                          className="data-[state=checked]:bg-black"
                        />
                        <span className={printOptions.outdoor ? "text-gray-500" : "text-gray-500"}>
                          Outdoor/Indoor
                        </span>
                      </label>
                      <label className="flex items-center gap-1">
                        <Checkbox
                          checked={printOptions.laserPrinting}
                          disabled={true}
                          className="data-[state=checked]:bg-black"
                        />
                        <span className={printOptions.laserPrinting ? "text-gray-500" : "text-gray-500"}>
                          Laser
                        </span>
                      </label>
                      <label className="flex items-center gap-1">
                        <Checkbox
                          checked={printOptions.mugNotaStempel}
                          disabled={true}
                          className="data-[state=checked]:bg-black"
                        />
                        <span className={printOptions.mugNotaStempel ? "text-gray-500" : "text-gray-500"}>
                          Mug/Nota/Stamp
                        </span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Order Details */}
                <div className="space-y-3 text-sm mb-4">
                  <div className="flex justify-between">
                    <span>{printType === 'spk' ? 'Nama :' : 'Customer :'}</span>
                    <span className="font-medium">{orderData?.customerName || 'N/A'}</span>
                  </div>
                  {(printType === 'nota' || printType === 'pelunasan') && (
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Order Number:</span>
                        <span className="font-medium">{orderData?.orderNumber || 'N/A'}</span>
                      </div>
                    </div>
                  )}

                  {printType === 'spk' && (
                    <div className="flex justify-between">
                      <span>Deadline:</span>
                      <span>
                        {orderData?.estimasi ? (
                          <>
                            {new Date(orderData.estimasi).toLocaleDateString('id-ID', {
                              timeZone: 'Asia/Kuala_Lumpur',
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit'
                            })}
                            {orderData?.estimasiWaktu && (
                              <span className="ml-1">| {orderData.estimasiWaktu.slice(0, 5)}</span>
                            )}
                          </>
                        ) : (
                          'Tidak ditentukan'
                        )}
                      </span>
                    </div>
                  )}
                </div>

                <div className="text-sm font-medium mb-3 border-t">Items:</div>
                <div className="space-y-3 text-xs">
                  {selectedItems.length > 0 ? (
                    selectedItems.map((itemId) => {
                      const item = printItems.find(i => i.id === itemId);
                      if (!item) return null;

                      return (
                        <div key={itemId} className="border-b border-gray-200 pb-3 last:border-b-0">
                          <div className="flex justify-between font-medium mb-1">
                            <span className="flex-1">{item.name}</span>
                            <span className="ml-2">{item.dimensions}</span>
                          </div>
                          {printType !== 'nota' && (
                            <div className="flex justify-between text-gray-600 mb-1">
                              <span className="flex-1">{item.description}</span>
                              <span className="ml-2">{item.quantity}</span>
                            </div>
                          )}
                          {printType !== 'nota' ? (
                            <div className="text-right text-gray-600">
                              {item.location}
                            </div>
                          ) : (
                            <div className="flex justify-between text-gray-600">
                              <div>
                                {item.quantity} x {new Intl.NumberFormat('id-ID', {
                                  style: 'currency',
                                  currency: 'IDR'
                                }).format(item.subTotal / Number(item.quantity.replace('@', '')))}
                              </div>
                              <div className="font-medium">
                                {new Intl.NumberFormat('id-ID', {
                                  style: 'currency',
                                  currency: 'IDR'
                                }).format(item.subTotal)}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-gray-500 text-center py-4">
                      Tidak ada item dalam order
                    </div>
                  )}
                </div>

                {/* Payment Summary for Nota */}
                {printType === 'nota' && (
                  <div className="mt-4 space-y-2 text-sm border-t pt-3">
                    <div className="flex justify-between">
                      <span className="font-medium">Subtotal:</span>
                      <span>{(() => {
                        // Calculate subtotal based on selected items for nota
                        const selectedOrderItems = orderList.filter((item, index) =>
                          selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
                        );
                        const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
                        return new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR'
                        }).format(subtotal);
                      })()}</span>
                    </div>
                    {(orderData?.desain || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="font-medium">Desain:</span>
                        <span>{new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR'
                        }).format(orderData?.desain || 0)}</span>
                      </div>
                    )}
                    {(orderData?.biayaLainnya || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="font-medium">Biaya Lainnya:</span>
                        <span>{new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR'
                        }).format(orderData?.biayaLainnya || 0)}</span>
                      </div>
                    )}
                    {(paymentFormData.downPayment || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="font-medium">Down Payment:</span>
                        <span>{new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR'
                        }).format(paymentFormData.downPayment || 0)}</span>
                      </div>
                    )}
                    {(paymentFormData.pelunasan || 0) > 0 && (
                      <div className="flex justify-between">
                        <span className="font-medium">Pelunasan:</span>
                        <span>{new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR'
                        }).format(paymentFormData.pelunasan || 0)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold">
                      <span>Sisa:</span>
                      <span>{(() => {
                        // Calculate total based on selected items for nota - using paymentFormData for real-time updates
                        const selectedOrderItems = orderList.filter((item, index) =>
                          selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
                        );
                        const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
                        const totalWithServices = subtotal + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);

                        // Calculate discount
                        const discountPercent = paymentFormData.discount || 0;
                        const discountAmount = discountPercent > 0 ? (totalWithServices * discountPercent / 100) : 0;
                        const totalAfterDiscount = totalWithServices - discountAmount;

                        // Calculate tax
                        const taxPercent = paymentFormData.ppn || 0;
                        const isTaxChecked = paymentFormData.taxChecked;
                        const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
                        const totalAfterTax = totalAfterDiscount + taxAmount;

                        // Apply custom rounding
                        // Bulatkan ke integer untuk mata uang IDR
                        const roundedTotal = Math.round(totalAfterTax);
                        const downPayment = paymentFormData.downPayment || 0;
                        const pelunasan = paymentFormData.pelunasan || 0;
                        const remaining = roundedTotal - downPayment - pelunasan;

                        // Show "LUNAS" if payment is complete, otherwise show remaining amount
                        if (remaining <= 0) {
                          return 'Lunas';
                        }
                        return new Intl.NumberFormat('id-ID', {
                          style: 'currency',
                          currency: 'IDR'
                        }).format(Math.max(0, remaining));
                      })()}</span>
                    </div>
                  </div>
                )}

                {/* Additional Information */}
                <div className="mt-4 space-y-2 text-sm">
                  {printType === 'spk' ? (
                    <>
                      <div className="flex justify-between">
                        <span>Kom :</span>
                        <span>{orderData?.komputer || '???'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Designer:</span>
                        <span>{orderData?.desainer || 'Belum ditugaskan'}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span>Pembayaran:</span>
                        <span>Cash</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Kasir:</span>
                        <span>{orderData?.admin || 'Admin'}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Payment Stamp for Preview - Positioned above footer, center aligned */}
                {printType === 'nota' && (() => {
                  // Calculate payment status for stamp - using paymentFormData for real-time updates
                  const selectedOrderItems = orderList.filter((item, index) =>
                    selectedItems.length === 0 || selectedItems.includes(item.id || index.toString())
                  );
                  const subtotal = selectedOrderItems.reduce((sum, item) => sum + (item.subTotal || 0), 0);
                  const totalWithServices = subtotal + (orderData?.desain || 0) + (orderData?.biayaLainnya || 0);

                  // Calculate discount
                  const discountPercent = paymentFormData.discount || 0;
                  const discountAmount = discountPercent > 0 ? (totalWithServices * discountPercent / 100) : 0;
                  const totalAfterDiscount = totalWithServices - discountAmount;

                  // Calculate tax
                  const taxPercent = paymentFormData.ppn || 0;
                  const isTaxChecked = paymentFormData.taxChecked;
                  const taxAmount = (isTaxChecked && taxPercent > 0) ? (totalAfterDiscount * taxPercent / 100) : 0;
                  const totalAfterTax = totalAfterDiscount + taxAmount;

                  // Apply custom rounding
                  // Bulatkan ke integer untuk mata uang IDR
                  const roundedTotal = Math.round(totalAfterTax);
                  const downPayment = paymentFormData.downPayment || 0;
                  const pelunasan = paymentFormData.pelunasan || 0;
                  const remaining = roundedTotal - downPayment - pelunasan;
                  const isLunas = remaining <= 0;

                  if (!isLunas) return null;

                  const strukSettings = getStrukSettings();

                  // Only show stamp if enabled and logo is configured
                  if (!strukSettings.struk.showLunasLogo || !strukSettings.struk.lunasLogo.url) {
                    return null;
                  }

                  return (
                    <div className="mt-4 mb-4 flex justify-center">
                      <img
                        src={strukSettings.struk.lunasLogo.url}
                        alt="Lunas Stamp"
                        className="h-16 w-auto object-contain opacity-80"
                        onError={(e) => {
                          console.error('Lunas stamp failed to load:', strukSettings.struk.lunasLogo.url);
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  );
                })()}

                {/* Custom Footer for Nota - Using Struk Settings */}
                {printType === 'nota' && (() => {
                  const strukSettings = getStrukSettings();
                  return strukSettings.struk.showFooter ? (
                    <div className="mt-4 text-center">
                      <div className="text-gray-600 text-sm" style={{ whiteSpace: 'pre-wrap' }}>
                        {strukSettings.struk.footerText}
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>

              {/* Fixed Footer */}
              <div className="border-t border-border p-4">
                <div className="space-y-3">
                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-3">
                    <Button variant="outline" className="flex-1" onClick={() => {
                      // Add fade out animation
                      const modal = document.querySelector('.bg-card');
                      if (modal) {
                        modal.classList.add('animate-out', 'fade-out', 'duration-200');
                        setTimeout(() => {
                          onClose();
                          // If this is SPK or Nota print and we have the callback, reopen Request Order modal
                          if ((printType === 'spk' || printType === 'nota') && onCloseAndReopenRequestOrder) {
                            onCloseAndReopenRequestOrder();
                          }
                        }, 400);
                      } else {
                        onClose();
                        // If this is SPK or Nota print and we have the callback, reopen Request Order modal
                        if ((printType === 'spk' || printType === 'nota') && onCloseAndReopenRequestOrder) {
                          onCloseAndReopenRequestOrder();
                        }
                      }
                    }}>
                      Cancel
                    </Button>
                    {/* Bayar Button - Only show for nota type */}
                    {printType === 'nota' && orderId && showPayButton && (
                      <Button
                        className="flex-1 gap-2 bg-green-600 hover:bg-green-700"
                        onClick={handleSavePayment}
                        disabled={isSavingPayment || isCooldown}
                      >
                        {isSavingPayment ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <FileText className="h-4 w-4" />
                        )}
                        {isSavingPayment ? 'Menyimpan...' : 'Bayar'}
                      </Button>
                    )}
                    <Button
                      ref={printButtonRef}
                      className="flex-1 gap-2 bg-blue-700 hover:bg-blue-800"
                      onClick={handleNativePrint}
                      disabled={isPrinting || isCooldown}
                    >
                      {isPrinting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Printer className="h-4 w-4" />
                      )}
                      {isPrinting ? 'Printing...' : (
                        printType === 'nota' && notaPrintStatus ? 'Print Ulang' : 'Print'
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback: if dialog is not open, return null
  return null;
}; 