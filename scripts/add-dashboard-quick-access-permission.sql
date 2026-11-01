-- Add Dashboard Quick Access Permission
-- This script adds the 'view_quick_access' permission for Dashboard menu

-- For PostgreSQL/Supabase
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Dashboard', 'view_quick_access', true, NOW()),
  ('Manager', 'Dashboard', 'view_quick_access', true, NOW()),
  ('Kasir', 'Dashboard', 'view_quick_access', true, NOW()),
  ('Staff', 'Dashboard', 'view_quick_access', false, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET allowed = EXCLUDED.allowed;

-- For SQLite (if using local database)
-- INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
-- VALUES 
--   ('Administrator', 'Dashboard', 'view_quick_access', 1, datetime('now')),
--   ('Manager', 'Dashboard', 'view_quick_access', 1, datetime('now')),
--   ('Kasir', 'Dashboard', 'view_quick_access', 1, datetime('now')),
--   ('Staff', 'Dashboard', 'view_quick_access', 0, datetime('now'));
