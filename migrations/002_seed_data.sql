-- ============================================================================
-- Studio POS - Seed Data Migration
-- Version: 1.0.0
-- Description: Insert default/initial data for Studio POS application
-- ============================================================================

-- ============================================================================
-- SECTION 1: ORDER STATUSES
-- ============================================================================

INSERT INTO order_statuses (name, display_order, color) VALUES
('Request', 1, '#9ca3af'),
('Desain', 2, '#f59e0b'),
('Cek File', 3, '#3b82f6'),
('Konfirmasi', 4, '#8b5cf6'),
('Proses Cetak', 5, '#06b6d4'),
('Export', 6, '#10b981'),
('Done', 7, '#22c55e'),
('Selesai-Diambil', 8, '#84cc16')
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- SECTION 2: PAYMENT TYPES
-- ============================================================================

INSERT INTO payment_types (id, code, type, payment_method, is_active) VALUES
(uuid_generate_v4(), 'TUNAI', 'Cash', 'Tunai', true),
(uuid_generate_v4(), 'TRANSFER', 'Transfer', 'Transfer Bank', true),
(uuid_generate_v4(), 'QRIS', 'QRIS', 'QRIS', true),
(uuid_generate_v4(), 'DEBIT', 'Card', 'Kartu Debit', true),
(uuid_generate_v4(), 'CREDIT', 'Card', 'Kartu Kredit', true)
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- SECTION 3: GROUPS & CATEGORIES
-- ============================================================================

INSERT INTO groups (code, name) VALUES
('GRP-001', 'Bahan Baku'),
('GRP-002', 'Produk Jadi'),
('GRP-003', 'Jasa'),
('GRP-004', 'Alat & Perlengkapan')
ON CONFLICT (code) DO NOTHING;

INSERT INTO categories (code, group_name, category_name) VALUES
('CAT-001', 'Bahan Baku', 'Flexi'),
('CAT-002', 'Bahan Baku', 'Vinyl'),
('CAT-003', 'Bahan Baku', 'Sticker'),
('CAT-004', 'Produk Jadi', 'Spanduk'),
('CAT-005', 'Produk Jadi', 'Banner'),
('CAT-006', 'Produk Jadi', 'Brosur'),
('CAT-007', 'Jasa', 'Desain Grafis'),
('CAT-008', 'Jasa', 'Cetak Digital'),
('CAT-009', 'Jasa', 'Finishing')
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- SECTION 4: UNITS
-- ============================================================================

INSERT INTO units (code, name) VALUES
('U-001', 'Pcs'),
('U-002', 'Meter'),
('U-003', 'Roll'),
('U-004', 'Lembar'),
('U-005', 'Set'),
('U-006', 'Box'),
('U-007', 'Kg'),
('U-008', 'Liter')
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- SECTION 5: CHART OF ACCOUNTS (Accounting System)
-- ============================================================================

-- Assets
INSERT INTO chart_of_accounts (account_code, account_name, account_type, normal_balance, is_active) VALUES
('1000', 'ASET', 'Asset', 'debit', true),
('1100', 'Aset Lancar', 'Asset', 'debit', true),
('1110', 'Kas', 'Asset', 'debit', true),
('1111', 'Kas Tunai', 'Asset', 'debit', true),
('1112', 'Kas Bank', 'Asset', 'debit', true),
('1120', 'Piutang Usaha', 'Asset', 'debit', true),
('1130', 'Persediaan Bahan Baku', 'Asset', 'debit', true),
('1140', 'Persediaan Barang Jadi', 'Asset', 'debit', true),
('1200', 'Aset Tetap', 'Asset', 'debit', true),
('1210', 'Peralatan', 'Asset', 'debit', true),
('1220', 'Mesin Cetak', 'Asset', 'debit', true),
('1230', 'Kendaraan', 'Asset', 'debit', true),
('1240', 'Akumulasi Penyusutan', 'Asset', 'credit', true)
ON CONFLICT (account_code) DO NOTHING;

-- Liabilities
INSERT INTO chart_of_accounts (account_code, account_name, account_type, normal_balance, is_active) VALUES
('2000', 'KEWAJIBAN', 'Liability', 'credit', true),
('2100', 'Kewajiban Lancar', 'Liability', 'credit', true),
('2110', 'Hutang Usaha', 'Liability', 'credit', true),
('2120', 'Hutang Gaji', 'Liability', 'credit', true),
('2130', 'Hutang Pajak', 'Liability', 'credit', true)
ON CONFLICT (account_code) DO NOTHING;

-- Equity
INSERT INTO chart_of_accounts (account_code, account_name, account_type, normal_balance, is_active) VALUES
('3000', 'MODAL', 'Equity', 'credit', true),
('3100', 'Modal Pemilik', 'Equity', 'credit', true),
('3200', 'Laba Ditahan', 'Equity', 'credit', true),
('3300', 'Laba Tahun Berjalan', 'Equity', 'credit', true)
ON CONFLICT (account_code) DO NOTHING;

-- Revenue
INSERT INTO chart_of_accounts (account_code, account_name, account_type, normal_balance, is_active) VALUES
('4000', 'PENDAPATAN', 'Revenue', 'credit', true),
('4100', 'Pendapatan Penjualan', 'Revenue', 'credit', true),
('4110', 'Pendapatan Cetak', 'Revenue', 'credit', true),
('4120', 'Pendapatan Desain', 'Revenue', 'credit', true),
('4130', 'Pendapatan Finishing', 'Revenue', 'credit', true),
('4200', 'Pendapatan Lain-lain', 'Revenue', 'credit', true)
ON CONFLICT (account_code) DO NOTHING;

-- Expenses
INSERT INTO chart_of_accounts (account_code, account_name, account_type, normal_balance, is_active) VALUES
('5000', 'BEBAN', 'Expense', 'debit', true),
('5100', 'Harga Pokok Penjualan', 'Expense', 'debit', true),
('5110', 'HPP Bahan Baku', 'Expense', 'debit', true),
('5120', 'HPP Tenaga Kerja', 'Expense', 'debit', true),
('5200', 'Beban Operasional', 'Expense', 'debit', true),
('5210', 'Beban Gaji', 'Expense', 'debit', true),
('5220', 'Beban Listrik', 'Expense', 'debit', true),
('5230', 'Beban Sewa', 'Expense', 'debit', true),
('5240', 'Beban Perlengkapan', 'Expense', 'debit', true),
('5250', 'Beban Transportasi', 'Expense', 'debit', true),
('5260', 'Beban Komunikasi', 'Expense', 'debit', true),
('5270', 'Beban Pemeliharaan', 'Expense', 'debit', true),
('5280', 'Beban Penyusutan', 'Expense', 'debit', true),
('5300', 'Beban Lain-lain', 'Expense', 'debit', true)
ON CONFLICT (account_code) DO NOTHING;

-- ============================================================================
-- SECTION 6: CASH ACCOUNTS
-- ============================================================================

INSERT INTO cash_accounts (account_code, account_name, account_type, initial_balance, current_balance, currency, is_primary, is_active) VALUES
('CASH-001', 'Kas Tunai - Utama', 'Cash', 0, 0, 'IDR', true, true),
('CASH-002', 'Kas Bank - BCA', 'Bank', 0, 0, 'IDR', false, true),
('CASH-003', 'Kas Bank - Mandiri', 'Bank', 0, 0, 'IDR', false, true),
('CASH-004', 'Kas Kecil', 'Petty Cash', 0, 0, 'IDR', false, true)
ON CONFLICT (account_code) DO NOTHING;

-- ============================================================================
-- SECTION 7: EMPLOYEES & USERS
-- ============================================================================

-- Default Admin Employee
INSERT INTO employees (id, nama, email, role, is_active) VALUES
(uuid_generate_v4(), 'Administrator', 'admin@studiopos.com', 'Administrator', true)
ON CONFLICT (email) DO NOTHING;

-- Default Admin User (password: admin123)
INSERT INTO users (username, password, email, role, is_active) VALUES
('admin', 'admin123', 'admin@studiopos.com', 'Administrator', true)
ON CONFLICT (username) DO NOTHING;

-- ============================================================================
-- SECTION 8: ROLE PERMISSIONS (Default for Administrator)
-- ============================================================================

INSERT INTO role_permissions (role_name, page_name, permission_key, can_access) VALUES
-- Dashboard permissions
('Administrator', 'Dashboard', 'view_dashboard', true),
('Administrator', 'Dashboard', 'view_stats', true),
('Administrator', 'Dashboard', 'view_charts', true),
('Administrator', 'Dashboard', 'quick_access', true),

-- Orderan permissions
('Administrator', 'Orderan', 'view_orders', true),
('Administrator', 'Orderan', 'create_order', true),
('Administrator', 'Orderan', 'edit_order', true),
('Administrator', 'Orderan', 'delete_order', true),
('Administrator', 'Orderan', 'print_order', true),

-- Transaction permissions
('Administrator', 'Transaction', 'view_transactions', true),
('Administrator', 'Transaction', 'view_piutang', true),
('Administrator', 'Transaction', 'process_payment', true),
('Administrator', 'Transaction', 'export_data', true),

-- Cashier permissions
('Administrator', 'Cashier', 'access_cashier', true),
('Administrator', 'Cashier', 'process_sale', true),
('Administrator', 'Cashier', 'view_products', true),
('Administrator', 'Cashier', 'view_categories', true),

-- Inventory permissions
('Administrator', 'Inventory', 'view_inventory', true),
('Administrator', 'Inventory', 'add_material', true),
('Administrator', 'Inventory', 'edit_material', true),
('Administrator', 'Inventory', 'delete_material', true),
('Administrator', 'Inventory', 'view_movements', true),

-- Master Data permissions
('Administrator', 'MasterData', 'view_master_data', true),
('Administrator', 'MasterData', 'manage_products', true),
('Administrator', 'MasterData', 'manage_customers', true),
('Administrator', 'MasterData', 'manage_categories', true),
('Administrator', 'MasterData', 'manage_employees', true),

-- Settings permissions
('Administrator', 'Settings', 'view_settings', true),
('Administrator', 'Settings', 'manage_users', true),
('Administrator', 'Settings', 'manage_roles', true),
('Administrator', 'Settings', 'manage_payment_types', true),
('Administrator', 'Settings', 'manage_accounting', true),
('Administrator', 'Settings', 'transaction_settings', true)
ON CONFLICT (role_name, page_name, permission_key) DO NOTHING;

-- ============================================================================
-- SECTION 9: SYSTEM SETTINGS
-- ============================================================================

INSERT INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
('app_name', 'Studio POS', 'string', 'Application name'),
('app_version', '1.0.0', 'string', 'Application version'),
('company_name', 'Digital Print Studio', 'string', 'Company name'),
('company_address', '', 'string', 'Company address'),
('company_phone', '', 'string', 'Company phone number'),
('company_email', '', 'string', 'Company email'),
('currency', 'IDR', 'string', 'Default currency'),
('tax_rate', '11', 'number', 'Tax rate percentage (PPN)'),
('auto_backup', 'true', 'boolean', 'Enable automatic backup'),
('backup_interval', '24', 'number', 'Backup interval in hours'),
('receipt_footer', 'Terima kasih atas kunjungan Anda', 'string', 'Receipt footer text'),
('low_stock_alert', 'true', 'boolean', 'Enable low stock alerts'),
('stock_alert_threshold', '10', 'number', 'Low stock alert threshold')
ON CONFLICT (setting_key) DO NOTHING;

-- ============================================================================
-- Seed data migration completed successfully
-- ============================================================================
