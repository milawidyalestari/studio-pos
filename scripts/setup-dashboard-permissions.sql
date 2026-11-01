-- Setup Dashboard Permissions
-- Script ini menambahkan semua permissions yang diperlukan untuk halaman Dashboard

-- ============================================
-- POSTGRESQL / SUPABASE VERSION
-- ============================================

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

-- Verify the insertions
SELECT role, menu, action, allowed 
FROM role_permissions 
WHERE menu = 'Dashboard'
ORDER BY role, action;

-- ============================================
-- SQLITE VERSION (Uncomment if using SQLite)
-- ============================================

-- Dashboard Stats Permission
-- INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
-- VALUES 
--   ('Administrator', 'Dashboard', 'view_stats', 1, datetime('now')),
--   ('Manager', 'Dashboard', 'view_stats', 1, datetime('now')),
--   ('Kasir', 'Dashboard', 'view_stats', 1, datetime('now')),
--   ('Staff', 'Dashboard', 'view_stats', 0, datetime('now'));

-- Dashboard Orders Permission
-- INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
-- VALUES 
--   ('Administrator', 'Dashboard', 'view_orders', 1, datetime('now')),
--   ('Manager', 'Dashboard', 'view_orders', 1, datetime('now')),
--   ('Kasir', 'Dashboard', 'view_orders', 1, datetime('now')),
--   ('Staff', 'Dashboard', 'view_orders', 0, datetime('now'));

-- Dashboard Calendar Permission
-- INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
-- VALUES 
--   ('Administrator', 'Dashboard', 'view_calendar', 1, datetime('now')),
--   ('Manager', 'Dashboard', 'view_calendar', 1, datetime('now')),
--   ('Kasir', 'Dashboard', 'view_calendar', 1, datetime('now')),
--   ('Staff', 'Dashboard', 'view_calendar', 0, datetime('now'));

-- Dashboard Quick Access Permission
-- INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
-- VALUES 
--   ('Administrator', 'Dashboard', 'view_quick_access', 1, datetime('now')),
--   ('Manager', 'Dashboard', 'view_quick_access', 1, datetime('now')),
--   ('Kasir', 'Dashboard', 'view_quick_access', 1, datetime('now')),
--   ('Staff', 'Dashboard', 'view_quick_access', 0, datetime('now'));

-- Verify the insertions (SQLite)
-- SELECT role, menu, action, allowed 
-- FROM role_permissions 
-- WHERE menu = 'Dashboard'
-- ORDER BY role, action;
