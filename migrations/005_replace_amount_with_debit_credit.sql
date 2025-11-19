-- Migration: Replace amount column with debit and credit columns in vouchers table

-- Drop the amount column and add debit/credit columns
ALTER TABLE vouchers
DROP COLUMN IF EXISTS amount;

ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS debit NUMERIC(12, 2),
ADD COLUMN IF NOT EXISTS credit NUMERIC(12, 2);

-- Create indexes for debit/credit
CREATE INDEX IF NOT EXISTS idx_vouchers_debit ON vouchers(debit);
CREATE INDEX IF NOT EXISTS idx_vouchers_credit ON vouchers(credit);

-- Add constraint to ensure either debit or credit is entered, but not both
ALTER TABLE vouchers
ADD CONSTRAINT check_debit_credit CHECK (
  (debit IS NOT NULL AND debit > 0 AND (credit IS NULL OR credit = 0)) OR
  (credit IS NOT NULL AND credit > 0 AND (debit IS NULL OR debit = 0)) OR
  (debit IS NULL AND credit IS NULL)
);

