-- Migration: Complete Ledger System with proper relationships

-- Ensure vouchers table has all necessary columns
ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS line_items JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS memo TEXT,
ADD COLUMN IF NOT EXISTS account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
DROP COLUMN IF EXISTS amount CASCADE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_vouchers_line_items ON vouchers USING gin(line_items);
CREATE INDEX IF NOT EXISTS idx_vouchers_voucher_date ON vouchers(voucher_date);
CREATE INDEX IF NOT EXISTS idx_vouchers_type ON vouchers(type);

-- Ensure journal_entries is properly structured
ALTER TABLE journal_entries
ADD COLUMN IF NOT EXISTS narration TEXT,
ALTER COLUMN description DROP NOT NULL,
ALTER COLUMN description SET DEFAULT '';

-- Create indexes for journal_entries
CREATE INDEX IF NOT EXISTS idx_journal_entries_date ON journal_entries(date);
CREATE INDEX IF NOT EXISTS idx_journal_entries_voucher_id ON journal_entries(voucher_id);
CREATE INDEX IF NOT EXISTS idx_journal_entries_created_by ON journal_entries(created_by);

-- Ensure journal_lines is properly structured with constraints
ALTER TABLE journal_lines
ADD CONSTRAINT check_debit_credit CHECK (
  (debit IS NOT NULL AND debit > 0) OR 
  (credit IS NOT NULL AND credit > 0) OR
  (debit IS NULL AND credit IS NULL)
);

-- Create indexes for journal_lines
CREATE INDEX IF NOT EXISTS idx_journal_lines_journal_id ON journal_lines(journal_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_account_id ON journal_lines(account_id);
CREATE INDEX IF NOT EXISTS idx_journal_lines_debit ON journal_lines(debit);
CREATE INDEX IF NOT EXISTS idx_journal_lines_credit ON journal_lines(credit);

-- Create ledger view for easy querying (for reports)
-- This view combines all journal entries and their lines into a ledger format
CREATE OR REPLACE VIEW ledger_view AS
SELECT 
  jl.id as ledger_id,
  je.date,
  je.voucher_no,
  a.code as account_code,
  a.name as account_name,
  a.type as account_type,
  jl.debit,
  jl.credit,
  CASE 
    WHEN jl.debit > 0 THEN jl.debit
    WHEN jl.credit > 0 THEN -jl.credit
    ELSE 0
  END as running_balance_amount,
  je.description,
  je.created_by,
  je.created_at,
  j.id as journal_id,
  a.id as account_id
FROM journal_lines jl
JOIN journal_entries je ON jl.journal_id = je.id
JOIN accounts a ON jl.account_id = a.id
LEFT JOIN vouchers j ON je.voucher_id = j.id
ORDER BY je.date, je.id, jl.id;

-- Create function to calculate running balance for an account
CREATE OR REPLACE FUNCTION get_account_balance(
  p_account_id INT,
  p_until_date DATE DEFAULT CURRENT_DATE
)
RETURNS NUMERIC AS $$
DECLARE
  v_balance NUMERIC;
BEGIN
  SELECT 
    COALESCE(SUM(COALESCE(jl.debit, 0) - COALESCE(jl.credit, 0)), 0)
  INTO v_balance
  FROM journal_lines jl
  JOIN journal_entries je ON jl.journal_id = je.id
  WHERE jl.account_id = p_account_id
    AND je.date <= p_until_date;
  
  RETURN v_balance;
END;
$$ LANGUAGE plpgsql;

-- Create function to get trial balance (all accounts with balances)
CREATE OR REPLACE FUNCTION get_trial_balance(
  p_as_of_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  account_id INT,
  account_code TEXT,
  account_name TEXT,
  account_type TEXT,
  account_category TEXT,
  debit_balance NUMERIC,
  credit_balance NUMERIC,
  net_balance NUMERIC
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    a.id,
    a.code,
    a.name,
    a.type,
    a.category,
    COALESCE(SUM(CASE WHEN jl.debit > 0 THEN jl.debit ELSE 0 END), 0) as debit_balance,
    COALESCE(SUM(CASE WHEN jl.credit > 0 THEN jl.credit ELSE 0 END), 0) as credit_balance,
    COALESCE(SUM(COALESCE(jl.debit, 0) - COALESCE(jl.credit, 0)), 0) as net_balance
  FROM accounts a
  LEFT JOIN journal_lines jl ON a.id = jl.account_id
  LEFT JOIN journal_entries je ON jl.journal_id = je.id AND je.date <= p_as_of_date
  GROUP BY a.id, a.code, a.name, a.type, a.category
  ORDER BY a.code;
END;
$$ LANGUAGE plpgsql;

-- Create function to get ledger for specific account
CREATE OR REPLACE FUNCTION get_account_ledger(
  p_account_id INT,
  p_from_date DATE DEFAULT '1900-01-01',
  p_to_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  transaction_date DATE,
  voucher_no TEXT,
  description TEXT,
  debit NUMERIC,
  credit NUMERIC,
  running_balance NUMERIC,
  created_by TEXT
) AS $$
DECLARE
  v_opening_balance NUMERIC;
BEGIN
  -- Calculate opening balance
  SELECT COALESCE(SUM(COALESCE(jl.debit, 0) - COALESCE(jl.credit, 0)), 0)
  INTO v_opening_balance
  FROM journal_lines jl
  JOIN journal_entries je ON jl.journal_id = je.id
  WHERE jl.account_id = p_account_id
    AND je.date < p_from_date;

  RETURN QUERY
  WITH ledger_data AS (
    SELECT 
      je.date,
      je.voucher_no,
      je.description,
      CASE WHEN jl.debit > 0 THEN jl.debit ELSE NULL END as debit,
      CASE WHEN jl.credit > 0 THEN jl.credit ELSE NULL END as credit,
      je.created_by,
      ROW_NUMBER() OVER (ORDER BY je.date, je.id, jl.id) as row_num
    FROM journal_lines jl
    JOIN journal_entries je ON jl.journal_id = je.id
    WHERE jl.account_id = p_account_id
      AND je.date >= p_from_date
      AND je.date <= p_to_date
    ORDER BY je.date, je.id, jl.id
  )
  SELECT 
    ld.date,
    ld.voucher_no,
    ld.description,
    ld.debit,
    ld.credit,
    v_opening_balance + SUM(COALESCE(ld.debit, 0) - COALESCE(ld.credit, 0)) 
      OVER (ORDER BY ld.row_num) as running_balance,
    ld.created_by
  FROM ledger_data ld;
END;
$$ LANGUAGE plpgsql;

-- Add comments for clarity
COMMENT ON VIEW ledger_view IS 'Complete ledger view combining journal entries and lines with account details';
COMMENT ON FUNCTION get_account_balance(INT, DATE) IS 'Calculate total balance for an account as of a date';
COMMENT ON FUNCTION get_trial_balance(DATE) IS 'Get trial balance for all accounts as of a date';
COMMENT ON FUNCTION get_account_ledger(INT, DATE, DATE) IS 'Get detailed ledger transactions for an account within date range';

