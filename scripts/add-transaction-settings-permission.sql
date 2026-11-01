-- Add Transaction Settings Permission
-- This script adds the 'transaction_settings' permission for Settings menu

-- For PostgreSQL/Supabase
INSERT INTO role_permissions (role, menu, action, allowed, created_at)
VALUES 
  ('Administrator', 'Settings', 'transaction_settings', true, NOW()),
  ('Manager', 'Settings', 'transaction_settings', true, NOW())
ON CONFLICT (role, menu, action) 
DO UPDATE SET allowed = EXCLUDED.allowed;

-- For SQLite (if using local database)
-- INSERT OR REPLACE INTO role_permissions (role, menu, action, allowed, created_at)
-- VALUES 
--   ('Administrator', 'Settings', 'transaction_settings', 1, datetime('now')),
--   ('Manager', 'Settings', 'transaction_settings', 1, datetime('now'));
