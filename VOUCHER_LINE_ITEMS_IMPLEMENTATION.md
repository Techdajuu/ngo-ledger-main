# Voucher Line Items Implementation

## Overview
Updated the Voucher system to support **multiple line items** with separate **Debit and Credit accounts** for proper double-entry accounting. This allows users to:

1. Create vouchers with multiple journal lines
2. Each line has its own account, debit, and credit amounts
3. System validates that Total Debits = Total Credits
4. System automatically creates journal entries with all line items

---

## Architecture

### Data Flow

```
User fills Voucher Form
    ↓
[Line 1: Account A, Debit 1000]
[Line 2: Account B, Credit 1000]
    ↓
Form validation: Total Debit = Total Credit ✓
    ↓
Save Voucher with line_items
    ↓
Auto-create Journal Entry with all lines
    ↓
Results visible in Journal page
```

---

## Database Schema

### Updated Vouchers Table

**Old Schema:**
```sql
CREATE TABLE vouchers (
  ...
  amount NUMERIC(12, 2),          -- Single amount
  account_id INT,                 -- Single account
  ...
);
```

**New Schema:**
```sql
CREATE TABLE vouchers (
  id BIGSERIAL PRIMARY KEY,
  voucher_number TEXT,            -- Auto-generated V-0000 format
  voucher_date DATE,              -- Date of transaction
  type TEXT,                      -- Payment, Receipt, Journal, Contra
  project_id INT,                 -- Optional
  sub_project_id INT,             -- Optional
  prepared_by TEXT,               -- Name of preparer
  approved_by TEXT,               -- Name of approver
  memo TEXT,                      -- Voucher description
  line_items JSONB,               -- Array of line items
  attachments TEXT[],             -- Array of file URLs
  created_at TIMESTAMP
);
```

**Line Items Array Structure:**
```json
[
  {
    "account_id": 1001,
    "debit": 5000,
    "credit": null,
    "description": "Payment to vendor A"
  },
  {
    "account_id": 1002,
    "debit": null,
    "credit": 5000,
    "description": "From bank account"
  }
]
```

### Journal Entries & Lines (unchanged)

```sql
CREATE TABLE journal_entries (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,
  voucher_no TEXT,
  description TEXT,
  created_by TEXT,
  voucher_id INT REFERENCES vouchers(id),
  created_at TIMESTAMP
);

CREATE TABLE journal_lines (
  id BIGSERIAL PRIMARY KEY,
  journal_id BIGINT REFERENCES journal_entries(id),
  account_id INT REFERENCES accounts(id),
  debit NUMERIC(12, 2),
  credit NUMERIC(12, 2),
  created_at TIMESTAMP
);
```

---

## UI Form Structure

### Voucher Header Section
```
┌─────────────────────────────────────────┐
│ Voucher Header                          │
├─────────────────────────────────────────┤
│ [Voucher #: Auto-generated]  [Date: __] │
│ [Type: Receipt ▼]            [Memo: __] │
│ [Project: ▼]                 [Sub: ▼]   │
│ [Prepared By: __]  [Approved By: __]    │
└─────────────────────────────────────────┘
```

### Line Items Table Section
```
┌──────────────────────────────────────────────────────────┐
│ Journal Line Items                          [+ Add Line] │
├──────────────────────────────────────────────────────────┤
│ Account         │  Debit    │  Credit   │ Description   │
├──────────────────────────────────────────────────────────┤
│ [1001: Bank ▼] │ 5000.00   │           │ [Payment...]  │
├──────────────────────────────────────────────────────────┤
│ [1002: Exp ▼]  │           │ 5000.00   │ [From bank]   │
├──────────────────────────────────────────────────────────┤
│ TOTAL:         │ 5000.00   │ 5000.00   │ ✓ Balanced    │
└──────────────────────────────────────────────────────────┘
```

---

## Form Workflow

### Creating a Voucher

1. **Fill Header:**
   - Select Date, Type, Project, Prepared By, Approved By

2. **Add Line Items:**
   - Click "+ Add Line" for each account entry
   - Select Account from Chart of Accounts dropdown
   - Enter EITHER Debit OR Credit (not both per line)
   - Add optional Description

3. **Validate:**
   - System calculates Total Debit and Total Credit
   - Displays "✓ Balanced" when equal
   - Won't allow save if unbalanced

4. **Save:**
   - Click "Create Voucher"
   - Voucher is saved with all line items
   - Journal entry automatically created with all lines

---

## Form Validation Rules

✅ **Line Items Validation:**
- At least one line item required
- Each line must have an account selected
- Debit or Credit can be entered (not both for a single line)
- Both must be >= 0

✅ **Overall Transaction Validation:**
- Total Debits = Total Credits
- Must be > 0 (not empty)
- Cannot save until balanced

✅ **Header Validation:**
- Date is required
- Type is required
- Prepared By and Approved By required

---

## API Integration

### Create Voucher Flow

**Step 1: User submits form**
```typescript
const payload = {
  voucher_date: "2025-11-19",
  type: "Payment",
  memo: "Vendor payment",
  prepared_by: "John Doe",
  approved_by: "Jane Smith",
  project_id: 1,
  sub_project_id: 2,
  line_items: [
    { account_id: "1001", debit: 5000, credit: 0, description: "Bank" },
    { account_id: "1002", debit: 0, credit: 5000, description: "Expense" }
  ],
  attachments: [File, File]
};
```

**Step 2: vouchersApi.create() - Upload files and save**
```typescript
export const vouchersApi = {
  create: async (data: any) => {
    // 1. Upload attachment files to Supabase Storage
    const uploadedUrls = await uploadFilesToStorage(data.attachments);
    
    // 2. Replace file objects with URLs
    data.attachments = uploadedUrls;
    
    // 3. Insert voucher into database
    return supabaseOperations.insert('vouchers', data);
    // Results in row with line_items as JSONB
  }
}
```

**Step 3: Auto-create Journal Entry**
```typescript
// After voucher is saved, create journal entry
const journalEntry = {
  date: payload.voucher_date,
  voucher_no: createdVoucher.voucher_number,
  description: payload.memo,
  created_by: payload.prepared_by,
  voucher_id: createdVoucher.id,
  line_items: payload.line_items  // Pass all lines
};

// journalEntriesApi.create() handles:
// 1. Insert journal_entries header row
// 2. Insert each line_item as separate journal_lines row
```

**Step 4: journalEntriesApi.create() - Create with lines**
```typescript
export const journalEntriesApi = {
  create: async (data: any) => {
    const { line_items, ...headerData } = data;
    
    // 1. Insert header
    const entry = await supabaseOperations.insert('journal_entries', headerData);
    
    // 2. Insert each line
    await Promise.all(
      line_items.map(line => 
        supabaseOperations.insert('journal_lines', {
          journal_id: entry.data.id,
          account_id: line.account_id,
          debit: line.debit || null,
          credit: line.credit || null
        })
      )
    );
    
    return entry;
  }
}
```

---

## Data Persistence

### Voucher Stored in Database
```json
{
  "id": 1,
  "voucher_number": "V-0001",
  "voucher_date": "2025-11-19",
  "type": "Payment",
  "memo": "Vendor payment",
  "prepared_by": "John Doe",
  "approved_by": "Jane Smith",
  "project_id": 1,
  "sub_project_id": 2,
  "line_items": [
    {"account_id": 1001, "debit": 5000, "credit": null, "description": "Bank"},
    {"account_id": 1002, "debit": null, "credit": 5000, "description": "Expense"}
  ],
  "attachments": [
    "https://supabase.../voucher_attachments/file1.pdf",
    "https://supabase.../voucher_attachments/file2.jpg"
  ]
}
```

### Journal Entry Normalized in Database
```
journal_entries table:
id | date       | voucher_no | description      | created_by  | voucher_id
1  | 2025-11-19 | V-0001     | Vendor payment   | John Doe    | 1

journal_lines table:
id | journal_id | account_id | debit  | credit
1  | 1          | 1001       | 5000   | NULL
2  | 1          | 1002       | NULL   | 5000
```

---

## Benefits

✅ **Proper Double-Entry Accounting** - Every transaction balanced
✅ **Multiple Accounts Per Voucher** - Complex transactions supported
✅ **User-Friendly** - Drag-drop table UI for line items
✅ **Validation at Every Step** - Can't submit unbalanced
✅ **Real-Time Totals** - Debit/Credit balance shown live
✅ **Audit Trail** - All lines tracked in journal
✅ **Reports Ready** - Data structured for ledger/trial balance
✅ **Flexible** - Supports any number of lines per voucher

---

## Migration Steps

Run these migrations in Supabase SQL Editor in order:

1. **004_add_account_id_to_vouchers.sql** - Add account_id to vouchers
2. **003_create_journal_structure.sql** - Create journal_entries/lines
3. **005_replace_amount_with_debit_credit.sql** - (OLD - skip this)
4. **006_update_vouchers_for_line_items.sql** - Replace single debit/credit with line_items array

```sql
-- File: migrations/006_update_vouchers_for_line_items.sql
ALTER TABLE vouchers
DROP COLUMN IF EXISTS debit,
DROP COLUMN IF EXISTS credit;

ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS line_items JSONB DEFAULT '[]'::jsonb;

ALTER TABLE vouchers
ADD COLUMN IF NOT EXISTS memo TEXT;

CREATE INDEX IF NOT EXISTS idx_vouchers_line_items ON vouchers USING gin(line_items);
```

---

## Files Updated

| File | Changes |
|------|---------|
| `src/pages/Vouchers.tsx` | Complete redesign with line items table |
| `src/lib/supabase.ts` | Updated journalEntriesApi to handle line_items |
| `migrations/006_update_vouchers_for_line_items.sql` | New migration |

---

## Example Usage

### Creating a Payment Voucher

**User enters:**
- Type: Payment
- Date: 2025-11-19
- Prepared By: John Doe
- Approved By: Jane Smith

**Line 1:**
- Account: 1001 (Bank Account)
- Debit: 5000
- Description: "Payment to vendor"

**Line 2:**
- Account: 5001 (Expense Account)
- Credit: 5000
- Description: "Office supplies"

**Result:**
- Voucher created with V-0001 number
- Journal entry created with 2 lines
- Both accounts updated in ledger
- Reports can now show this transaction

---

## Next Steps

1. Run migration 006 in Supabase
2. Test creating new vouchers with multiple lines
3. Verify journal entries are created correctly
4. Check Journal page shows all lines
5. Run reports to verify totals

