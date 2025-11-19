-- Migration: Add account_id column to vouchers table

-- Add account_id column to vouchers table if it doesn't exist
ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS account_id INT REFERENCES accounts(id) ON DELETE SET NULL;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_vouchers_account_id ON vouchers(account_id);

-- Add comment for clarity
COMMENT ON COLUMN vouchers.account_id IS 'Link to Chart of Accounts (accounts table)';

