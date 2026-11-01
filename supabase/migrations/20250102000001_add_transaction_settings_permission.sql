-- Add transaction_settings permission for Administrator role
INSERT INTO role_permissions (role, menu, action, allowed)
VALUES 
  ('Administrator', 'Settings', 'transaction_settings', true)
ON CONFLICT (role, menu, action) DO UPDATE
SET allowed = EXCLUDED.allowed;

-- Add transaction_settings permission for Manager role (optional)
INSERT INTO role_permissions (role, menu, action, allowed)
VALUES 
  ('Manager', 'Settings', 'transaction_settings', true)
ON CONFLICT (role, menu, action) DO UPDATE
SET allowed = EXCLUDED.allowed;
