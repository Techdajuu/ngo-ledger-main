# Debit & Credit Implementation in Vouchers

## Overview
Updated the Voucher system to use proper **Debit** and **Credit** fields instead of a single `amount` field. This enables proper double-entry accounting where each transaction must balance (Debit = Credit total).

---

## Database Schema Changes

### Updated Vouchers Table
```sql
ALTER TABLE vouchers
DROP COLUMN amount;

ALTER TABLE vouchers
ADD COLUMN debit NUMERIC(12, 2),
ADD COLUMN credit NUMERIC(12, 2);
```

**New Vouchers Schema:**
```sql
CREATE TABLE vouchers (
  id BIGSERIAL PRIMARY KEY,
  voucher_number TEXT,
  voucher_date DATE,
  type TEXT,                    -- Payment, Receipt, Journal, Contra
  account_id INT REFERENCES accounts(id),
  debit NUMERIC(12, 2),         -- Amount debited (NULL if credit)
  credit NUMERIC(12, 2),        -- Amount credited (NULL if debit)
  project_id INT,
  sub_project_id INT,
  prepared_by TEXT,
  approved_by TEXT,
  description TEXT,
  attachments TEXT[],
  created_at TIMESTAMP
);
```

**Constraint:**
```sql
ALTER TABLE vouchers
ADD CONSTRAINT check_debit_credit CHECK (
  (debit IS NOT NULL AND debit > 0 AND (credit IS NULL OR credit = 0)) OR
  (credit IS NOT NULL AND credit > 0 AND (debit IS NULL OR debit = 0)) OR
  (debit IS NULL AND credit IS NULL)
);
```

This ensures:
- Either debit OR credit can be entered, not both
- Only one side of the transaction is recorded (user enters it, system creates the other side in journal)

---

## Form Fields

### Voucher Entry Form

**Before:**
```
[Amount *] ________________
```

**After:**
```
[Debit Amount] ____________    [Credit Amount] ____________
```

### Validation Rules
✅ At least one of Debit or Credit must be entered
✅ Cannot enter both Debit and Credit (mutually exclusive)
✅ Both must be >= 0 if entered
✅ Only positive amounts allowed

---

## Workflow

### 1. User Creates Voucher

User fills in:
- Type: Payment / Receipt / Journal / Contra
- Account: Selected from Chart of Accounts
- **Either Debit OR Credit** (not both)
- Other details: Date, Prepared By, Approved By, Description

### 2. System Validates

✅ Debit + Credit rule checked
✅ Account exists in Chart of Accounts
✅ Date is valid

### 3. Voucher Saved

```
vouchers table:
id | voucher_no | type    | account_id | debit  | credit | ...
1  | V-0001     | Payment | 1001       | 5000   | NULL   |
2  | V-0002     | Receipt | 2001       | NULL   | 3000   |
```

### 4. Journal Entry Auto-Created

The system creates TWO lines in `journal_lines`:
- Line 1: The account and debit/credit entered by user
- Line 2: The balancing entry (opposite side)

**Example for Payment voucher (V-0001):**

User enters:
- Account: 1001 (Bank)
- Debit: 5000

System creates journal entry:
```
journal_lines:
id | journal_id | account_id | debit  | credit
1  | 1          | 1001       | 5000   | NULL     (User entry)
2  | 1          | 5001       | NULL   | 5000     (Auto-balanced to Expense)
```

---

## Implementation Details

### Types Mapping

| Voucher Type | User Entry | Auto-Generated |
|-------------|-----------|-----------------|
| **Payment** | Debit Bank account | Credit Expense account |
| **Receipt** | Credit Bank account | Debit Income account |
| **Journal** | Debit selected account | Credit opposite |
| **Contra** | Debit selected account | Credit contra account |

### Validation Flow

```typescript
const hasDebit = values.debit && values.debit > 0;
const hasCredit = values.credit && values.credit > 0;

if (!hasDebit && !hasCredit) {
  // Error: At least one required
  throw new Error("Either Debit or Credit must be entered");
}

if (hasDebit && hasCredit) {
  // Error: Cannot enter both
  throw new Error("Enter either Debit OR Credit, not both");
}
```

---

## Benefits

✅ **Proper Double-Entry Accounting**: Every transaction is balanced
✅ **User-Friendly**: Users only enter one side, system creates the other
✅ **Data Integrity**: Database constraint prevents invalid entries
✅ **Audit Trail**: Full transaction history in journal_lines
✅ **Reports Ready**: Ledger, Trial Balance, P&L can be generated from journal

---

## Migration Steps

Run these migrations in Supabase in order:

1. **Migration 004**: Add `account_id` to vouchers table
2. **Migration 003**: Create journal_entries and journal_lines tables
3. **Migration 005**: Replace `amount` with `debit` and `credit` columns

```sql
-- File: migrations/005_replace_amount_with_debit_credit.sql
ALTER TABLE vouchers
DROP COLUMN IF EXISTS amount;

ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS debit NUMERIC(12, 2),
ADD COLUMN IF NOT EXISTS credit NUMERIC(12, 2);

CREATE INDEX IF NOT EXISTS idx_vouchers_debit ON vouchers(debit);
CREATE INDEX IF NOT EXISTS idx_vouchers_credit ON vouchers(credit);

ALTER TABLE vouchers
ADD CONSTRAINT check_debit_credit CHECK (
  (debit IS NOT NULL AND debit > 0 AND (credit IS NULL OR credit = 0)) OR
  (credit IS NOT NULL AND credit > 0 AND (debit IS NULL OR debit = 0)) OR
  (debit IS NULL AND credit IS NULL)
);
```

---

## Files Updated

| File | Changes |
|------|---------|
| `src/pages/Vouchers.tsx` | Updated form types, validation, form fields |
| `migrations/005_replace_amount_with_debit_credit.sql` | New migration for schema update |

---

## Notes

- The `debit` and `credit` columns replace the single `amount` column
- NULL values are allowed (one will always be NULL for each voucher)
- The database constraint ensures data integrity at the database level
- The form validation ensures user-friendly error messages
- The system automatically creates the balancing journal entry when a voucher is saved

