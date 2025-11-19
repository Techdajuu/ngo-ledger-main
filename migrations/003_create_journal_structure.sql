-- Migration: Create proper Journal structure with Header and Lines

-- Drop existing tables to recreate with proper schema (backup data first!)
DROP TABLE IF EXISTS journal_lines CASCADE;
DROP TABLE IF EXISTS journal_entries CASCADE;

-- Journal Entries Header Table
CREATE TABLE journal_entries (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,
  voucher_no TEXT NOT NULL UNIQUE,
  description TEXT,
  created_by TEXT NOT NULL,
  voucher_id INT REFERENCES vouchers(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Journal Lines Table (Debit/Credit rows)
CREATE TABLE journal_lines (
  id BIGSERIAL PRIMARY KEY,
  journal_id BIGINT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  account_id INT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  debit NUMERIC(12, 2),
  credit NUMERIC(12, 2),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_journal_lines_journal_id ON journal_lines(journal_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account_id ON journal_lines(account_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(date);
CREATE INDEX IF NOT EXISTS idx_journal_entries_voucher_id ON journal_entries(voucher_id);

-- Add trigger to update updated_at on journal_entries
CREATE OR REPLACE FUNCTION update_journal_entries_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS journal_entries_updated_at ON journal_entries;
CREATE TRIGGER journal_entries_updated_at
  BEFORE UPDATE ON journal_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_journal_entries_updated_at();

-- Sample data (optional - comment out if not needed)
-- INSERT INTO journal_entries (date, voucher_no, description, created_by, voucher_id)
-- VALUES (NOW(), 'JV-2025-0001', 'Opening Entry', 'admin', NULL);

-- INSERT INTO journal_lines (journal_id, account_id, debit, credit)
-- VALUES 
--   (1, 1, 100000, NULL),   -- Debit: Bank Account
--   (1, 5, NULL, 100000);   -- Credit: Capital

