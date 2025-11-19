-- Migration: Update vouchers table to store line items and remove single debit/credit columns

-- Drop the old single-entry debit/credit columns
ALTER TABLE vouchers
DROP COLUMN IF EXISTS debit,
DROP COLUMN IF EXISTS credit;

-- Add line_items column to store array of line items
-- Each line item: { account_id: int, debit: numeric, credit: numeric, description: string }
ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS line_items JSONB DEFAULT '[]'::jsonb;

-- Update column comments
COMMENT ON COLUMN vouchers.line_items IS 'Array of line items: [{ account_id, debit, credit, description }, ...]';

-- Add memo column (replaces description field)
ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS memo TEXT;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_vouchers_line_items ON vouchers USING gin(line_items);

