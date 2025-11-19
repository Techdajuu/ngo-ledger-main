-- Migration: Add amount column and auto-generated voucher_number to vouchers table
-- This migration adds:
-- 1. amount column (numeric with 2 decimal places)
-- 2. sequence for auto-generating voucher numbers (V-0000, V-0001, etc.)
-- 3. updates voucher_number to use default from sequence

-- Create a sequence for voucher numbers
CREATE SEQUENCE voucher_number_seq MINVALUE 0 START WITH 0 INCREMENT BY 1;

-- Add amount column if it doesn't exist
ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS amount NUMERIC(12, 2) DEFAULT 0;

-- Create a function to generate voucher number
CREATE OR REPLACE FUNCTION generate_voucher_number()
RETURNS TEXT AS $$
DECLARE
  next_number INT;
BEGIN
  next_number := nextval('voucher_number_seq');
  RETURN 'V-' || LPAD(next_number::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Update the voucher_number column default
-- Note: This modifies the column default for NEW records only
-- Existing records will keep their current values
ALTER TABLE vouchers
ALTER COLUMN voucher_number SET DEFAULT generate_voucher_number();

-- Optional: If you want to backfill existing records with generated numbers
-- Uncomment the lines below if needed:
-- UPDATE vouchers 
-- SET voucher_number = 'V-' || LPAD(ROW_NUMBER() OVER (ORDER BY created_at ASC)::TEXT, 4, '0')
-- WHERE voucher_number IS NULL OR voucher_number = '';

