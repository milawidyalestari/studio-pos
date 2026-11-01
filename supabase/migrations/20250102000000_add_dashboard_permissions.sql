-- Migration: Add Dashboard Permissions
-- Created: 2025-01-02
-- Description: Menambahkan permissions untuk halaman Dashboard

-- Dashboard Stats Permission
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Dashboard', 'view_stats', true, NOW()),
  ('Manager', 'Dashboard', 'view_stats', true, NOW()),
  ('Kasir', 'Dashboard', 'view_stats', true, NOW()),
  ('Staff', 'Dashboard', 'view_stats', false, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET allowed = EXCLUDED.allowed, updated_at = NOW();

-- Dashboard Orders Permission
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Dashboard', 'view_orders', true, NOW()),
  ('Manager', 'Dashboard', 'view_orders', true, NOW()),
  ('Kasir', 'Dashboard', 'view_orders', true, NOW()),
  ('Staff', 'Dashboard', 'view_orders', false, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET allowed = EXCLUDED.allowed, updated_at = NOW();

-- Dashboard Calendar Permission
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Dashboard', 'view_calendar', true, NOW()),
  ('Manager', 'Dashboard', 'view_calendar', true, NOW()),
  ('Kasir', 'Dashboard', 'view_calendar', true, NOW()),
  ('Staff', 'Dashboard', 'view_calendar', false, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET allowed = EXCLUDED.allowed, updated_at = NOW();

-- Dashboard Quick Access Permission
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Dashboard', 'view_quick_access', true, NOW()),
  ('Manager', 'Dashboard', 'view_quick_access', true, NOW()),
  ('Kasir', 'Dashboard', 'view_quick_access', true, NOW()),
  ('Staff', 'Dashboard', 'view_quick_access', false, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET allowed = EXCLUDED.allowed, updated_at = NOW();
