-- ================================================
-- Update All Role Permissions
-- ================================================
-- Script ini memperbarui semua role permissions untuk memastikan
-- setiap role memiliki akses yang sesuai ke fitur-fitur terbaru
-- ================================================

-- ================================================
-- ADMINISTRATOR ROLE (Full Access)
-- ================================================
-- Administrator memiliki akses penuh ke semua fitur

-- Settings Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Settings', 'view_settings', true, NOW()),
  ('Administrator', 'Settings', 'program_settings', true, NOW()),
  ('Administrator', 'Settings', 'database_settings', true, NOW()),
  ('Administrator', 'Settings', 'hardware_settings', true, NOW()),
  ('Administrator', 'Settings', 'user_management', true, NOW()),
  ('Administrator', 'Settings', 'role_management', true, NOW()),
  ('Administrator', 'Settings', 'system_tools', true, NOW()),
  ('Administrator', 'Settings', 'transaction_settings', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Dashboard Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Dashboard', 'view_stats', true, NOW()),
  ('Administrator', 'Dashboard', 'view_orders', true, NOW()),
  ('Administrator', 'Dashboard', 'view_income', true, NOW()),
  ('Administrator', 'Dashboard', 'view_calendar', true, NOW()),
  ('Administrator', 'Dashboard', 'view_inbox', true, NOW()),
  ('Administrator', 'Dashboard', 'view_quick_access', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Orderan Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Orderan', 'view_orders', true, NOW()),
  ('Administrator', 'Orderan', 'create_order', true, NOW()),
  ('Administrator', 'Orderan', 'edit_order', true, NOW()),
  ('Administrator', 'Orderan', 'delete_order', true, NOW()),
  ('Administrator', 'Orderan', 'print_spk', true, NOW()),
  ('Administrator', 'Orderan', 'print_nota', true, NOW()),
  ('Administrator', 'Orderan', 'change_status', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Transaction Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Transaction', 'view_transactions', true, NOW()),
  ('Administrator', 'Transaction', 'print_receipt', true, NOW()),
  ('Administrator', 'Transaction', 'export_data', true, NOW()),
  ('Administrator', 'Transaction', 'filter_data', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Finance Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Finance', 'view_finance', true, NOW()),
  ('Administrator', 'Finance', 'view_profit_loss', true, NOW()),
  ('Administrator', 'Finance', 'view_cash_flow', true, NOW()),
  ('Administrator', 'Finance', 'manage_expenses', true, NOW()),
  ('Administrator', 'Finance', 'financial_reports', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Inventory Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Inventory', 'view_inventory', true, NOW()),
  ('Administrator', 'Inventory', 'add_stock', true, NOW()),
  ('Administrator', 'Inventory', 'adjust_stock', true, NOW()),
  ('Administrator', 'Inventory', 'view_materials', true, NOW()),
  ('Administrator', 'Inventory', 'manage_stock_minimum', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Master Data Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Master Data', 'view_products', true, NOW()),
  ('Administrator', 'Master Data', 'manage_products', true, NOW()),
  ('Administrator', 'Master Data', 'view_customers', true, NOW()),
  ('Administrator', 'Master Data', 'manage_customers', true, NOW()),
  ('Administrator', 'Master Data', 'view_suppliers', true, NOW()),
  ('Administrator', 'Master Data', 'manage_suppliers', true, NOW()),
  ('Administrator', 'Master Data', 'view_employees', true, NOW()),
  ('Administrator', 'Master Data', 'manage_employees', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Report Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Report', 'view_reports', true, NOW()),
  ('Administrator', 'Report', 'daily_reports', true, NOW()),
  ('Administrator', 'Report', 'monthly_reports', true, NOW()),
  ('Administrator', 'Report', 'export_reports', true, NOW()),
  ('Administrator', 'Report', 'financial_analysis', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- ================================================
-- MANAGER ROLE (High Level Access)
-- ================================================
-- Manager memiliki akses tinggi tapi terbatas pada beberapa fitur

-- Settings Permissions (Limited)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Settings', 'view_settings', true, NOW()),
  ('Manager', 'Settings', 'program_settings', true, NOW()),
  ('Manager', 'Settings', 'transaction_settings', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Dashboard Permissions
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Dashboard', 'view_stats', true, NOW()),
  ('Manager', 'Dashboard', 'view_orders', true, NOW()),
  ('Manager', 'Dashboard', 'view_income', true, NOW()),
  ('Manager', 'Dashboard', 'view_calendar', true, NOW()),
  ('Manager', 'Dashboard', 'view_inbox', true, NOW()),
  ('Manager', 'Dashboard', 'view_quick_access', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Orderan Permissions (No Delete)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Orderan', 'view_orders', true, NOW()),
  ('Manager', 'Orderan', 'create_order', true, NOW()),
  ('Manager', 'Orderan', 'edit_order', true, NOW()),
  ('Manager', 'Orderan', 'print_spk', true, NOW()),
  ('Manager', 'Orderan', 'print_nota', true, NOW()),
  ('Manager', 'Orderan', 'change_status', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Transaction Permissions (No Print Receipt)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Transaction', 'view_transactions', true, NOW()),
  ('Manager', 'Transaction', 'export_data', true, NOW()),
  ('Manager', 'Transaction', 'filter_data', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Finance Permissions (Full)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Finance', 'view_finance', true, NOW()),
  ('Manager', 'Finance', 'view_profit_loss', true, NOW()),
  ('Manager', 'Finance', 'view_cash_flow', true, NOW()),
  ('Manager', 'Finance', 'manage_expenses', true, NOW()),
  ('Manager', 'Finance', 'financial_reports', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Inventory Permissions (Full)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Inventory', 'view_inventory', true, NOW()),
  ('Manager', 'Inventory', 'add_stock', true, NOW()),
  ('Manager', 'Inventory', 'adjust_stock', true, NOW()),
  ('Manager', 'Inventory', 'view_materials', true, NOW()),
  ('Manager', 'Inventory', 'manage_stock_minimum', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Master Data Permissions (No Employees Management)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Master Data', 'view_products', true, NOW()),
  ('Manager', 'Master Data', 'manage_products', true, NOW()),
  ('Manager', 'Master Data', 'view_customers', true, NOW()),
  ('Manager', 'Master Data', 'manage_customers', true, NOW()),
  ('Manager', 'Master Data', 'view_suppliers', true, NOW()),
  ('Manager', 'Master Data', 'manage_suppliers', true, NOW()),
  ('Manager', 'Master Data', 'view_employees', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Report Permissions (Full)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Manager', 'Report', 'view_reports', true, NOW()),
  ('Manager', 'Report', 'daily_reports', true, NOW()),
  ('Manager', 'Report', 'monthly_reports', true, NOW()),
  ('Manager', 'Report', 'export_reports', true, NOW()),
  ('Manager', 'Report', 'financial_analysis', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- ================================================
-- CASHIER ROLE (Basic Access)
-- ================================================
-- Cashier hanya memiliki akses dasar untuk operasional kasir

-- Settings Permissions (View Only)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Cashier', 'Settings', 'view_settings', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Dashboard Permissions (Limited)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Cashier', 'Dashboard', 'view_orders', true, NOW()),
  ('Cashier', 'Dashboard', 'view_calendar', true, NOW()),
  ('Cashier', 'Dashboard', 'view_quick_access', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Orderan Permissions (Create and Print Only)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Cashier', 'Orderan', 'view_orders', true, NOW()),
  ('Cashier', 'Orderan', 'create_order', true, NOW()),
  ('Cashier', 'Orderan', 'print_nota', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Transaction Permissions (View and Print)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Cashier', 'Transaction', 'view_transactions', true, NOW()),
  ('Cashier', 'Transaction', 'print_receipt', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- Master Data Permissions (View and Manage Customers Only)
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Cashier', 'Master Data', 'view_products', true, NOW()),
  ('Cashier', 'Master Data', 'view_customers', true, NOW()),
  ('Cashier', 'Master Data', 'manage_customers', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET 
  allowed = EXCLUDED.allowed,
  updated_at = NOW();

-- ================================================
-- SUMMARY
-- ================================================
-- Total permissions updated:
-- - Administrator: Full access to all features (8 Settings permissions)
-- - Manager: High level access (3 Settings permissions including transaction_settings)
-- - Cashier: Basic operational access (1 Settings permission - view only)
-- ================================================
