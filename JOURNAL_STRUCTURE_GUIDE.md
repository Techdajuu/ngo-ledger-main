# Journal Entry Structure Implementation

## Overview
Implemented a proper double-entry journal system with **Header** and **Line Items**, following standard accounting practice:

```
Journal Entry (Header)
├─ Line 1 (Debit/Credit)
├─ Line 2 (Debit/Credit)
└─ Line 3 (Debit/Credit)
```

---

## Database Schema

### Journal Entries Header Table (`journal_entries`)

```sql
CREATE TABLE journal_entries (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,                          -- Entry date
  voucher_no TEXT NOT NULL UNIQUE,            -- Reference: V-0001, JV-2025-0001
  description TEXT,                            -- Entry description/narration
  created_by TEXT NOT NULL,                   -- User who created entry
  voucher_id INT REFERENCES vouchers(id),     -- Link to source voucher
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

**Example Data:**
| id | date | voucher_no | description | created_by | voucher_id |
|----|------|-----------|-------------|-----------|-----------|
| 101 | 2025-11-19 | JV-2025-0112 | Rent paid for November | user_1 | 5 |
| 102 | 2025-11-18 | JV-2025-0111 | Equipment purchase | user_2 | 4 |

### Journal Lines Table (`journal_lines`)

```sql
CREATE TABLE journal_lines (
  id BIGSERIAL PRIMARY KEY,
  journal_id BIGINT NOT NULL REFERENCES journal_entries(id),
  account_id INT NOT NULL REFERENCES accounts(id),
  debit NUMERIC(12, 2),          -- Amount debited (NULL if credit)
  credit NUMERIC(12, 2),         -- Amount credited (NULL if debit)
  created_at TIMESTAMP DEFAULT NOW()
);
```

**Example Data:**
| id | journal_id | account_id | debit | credit | account_code | account_name |
|----|-----------|-----------|-------|--------|--------------|-------------|
| 1 | 101 | 5001 | 25,000 | NULL | 5001 | Rent Expense |
| 2 | 101 | 1001 | NULL | 25,000 | 1001 | Bank/Cash |
| 3 | 102 | 1500 | 50,000 | NULL | 1500 | Equipment |
| 4 | 102 | 2001 | NULL | 50,000 | 2001 | Payable |

---

## UI Features

### 1. Journal List View (Master)
- **Table Columns:**
  - Date (formatted as MM/DD/YYYY)
  - Voucher # (clickable link to view details)
  - Description
  - Debit / Credit (totals in green/red)
  - Created By
  - Actions (expand, view, delete)

- **Expandable Rows:**
  - Click the expand button (▼) to show line items
  - Line items show Account Code, Account Name, Debit/Credit amounts
  - Indented under parent entry with lighter background

- **Summary Row:**
  - Shows total debits and credits for the entry
  - Used for balancing check (Debit Total = Credit Total)

### 2. Journal Entry Detail Dialog (Detail)
Clicking voucher number or eye icon shows:

```
┌────────────────────────────────────┐
│ Journal Entry Details               │
│ JV-2025-0112 - 11/19/2025          │
├────────────────────────────────────┤
│ Voucher #:    JV-2025-0112         │
│ Date:         11/19/2025           │
│ Description:  Rent paid for Nov    │
│ Created By:   user_1               │
├────────────────────────────────────┤
│ Journal Lines                       │
├─────────────────┬────────┬─────────┤
│ Account         │ Debit  │ Credit  │
├─────────────────┼────────┼─────────┤
│ 5001 - Rent Exp │ 25,000 │    —    │
│ 1001 - Bank     │   —    │ 25,000  │
├─────────────────┼────────┼─────────┤
│ Total           │ 25,000 │ 25,000  │
└─────────────────┴────────┴─────────┘
```

### 3. New Journal Entry Form
- Select Voucher (from Vouchers table)
- Enter Description
- Enter Created By (user name)
- Click Create → Automatically creates header and line items from voucher

---

## How It Works

### Step 1: Create Voucher
User creates a voucher with:
- Type (Payment, Receipt, Journal, Contra)
- Account selection
- Amount
- Details

### Step 2: System Auto-Creates Journal Entry
When voucher is saved:
1. **Journal Header** created with:
   - date = voucher_date
   - voucher_no = voucher_number
   - description = voucher_description
   - created_by = current_user
   - voucher_id = new_voucher_id

2. **Journal Lines** created based on voucher type:
   - **Payment (Voucher)** → Line 1: Debit account, Line 2: Credit bank
   - **Receipt (Voucher)** → Line 1: Debit bank, Line 2: Credit account
   - **Journal Entry** → Shown as separate entries for each line

### Step 3: View Journal Entries
- List shows all entries
- Expand to see line items
- Click voucher number to view full details
- Verify debits = credits

---

## API Operations

### Create Journal Entry
```typescript
journalEntriesApi.create({
  date: "2025-11-19",
  voucher_no: "JV-2025-0001",
  description: "Rent payment",
  created_by: "user_1",
  voucher_id: 5
});
```

### Create Journal Lines
```typescript
journalLinesApi.create({
  journal_id: 101,
  account_id: 5001,
  debit: 25000,
  credit: null
});

journalLinesApi.create({
  journal_id: 101,
  account_id: 1001,
  debit: null,
  credit: 25000
});
```

---

## Features Implemented

✅ **Master-Detail View**
- Journal header in main table
- Line items expand/collapse
- Click voucher number to view details

✅ **Proper Accounting**
- Debits = Credits validation
- Color coding (Green = Debit, Red = Credit)
- Account linking
- Narration/Description

✅ **Interactivity**
- Expand/collapse rows
- Click voucher to view details
- Delete entries
- Create new from voucher
- View detail dialog

✅ **Data Integrity**
- Foreign key constraints (journal_id, account_id)
- Cascade delete on journal entry deletion
- Unique voucher numbers
- Auto timestamps

---

## Database Migration

Run this migration in Supabase to create the tables:

```sql
-- File: migrations/003_create_journal_structure.sql
-- See SUPABASE_SETUP.md for instructions
```

**Steps:**
1. Go to Supabase Dashboard → SQL Editor
2. Copy SQL from `migrations/003_create_journal_structure.sql`
3. Execute
4. Verify tables are created

---

## Next Steps

### Optional Enhancements

1. **Edit Journal Entries**
   - Allow modification of description, created_by
   - Prevent editing of line items (delete and recreate)

2. **Batch Operations**
   - Select multiple entries for export
   - Print journal entries

3. **Filters**
   - By date range
   - By account
   - By created_by
   - By voucher type

4. **Reports**
   - Ledger by account
   - Trial balance from journal lines
   - Income statement
   - Balance sheet

5. **Reconciliation**
   - Match journal entries to bank statements
   - Reconciliation status per entry

---

## File Structure

```
src/pages/Journal.tsx
├─ Journal List Table
│  ├─ Header row with totals
│  ├─ Expandable line items rows
│  └─ Action buttons (expand, view, delete)
├─ Detail Dialog
│  ├─ Entry header info
│  ├─ Line items table
│  └─ Totals row
└─ New Entry Form
   ├─ Voucher selection
   ├─ Description
   └─ Created By

migrations/003_create_journal_structure.sql
├─ journal_entries table (header)
├─ journal_lines table (details)
├─ Indexes for performance
└─ Trigger for updated_at
```

---

## Testing

### Test Scenario 1: Create Payment Voucher → Auto Journal Entry
1. Go to Vouchers page
2. Create new voucher: Type=Payment, Amount=5000
3. Go to Journal page
4. Should see new entry with 2 lines (debit/credit)

### Test Scenario 2: Expand Journal Entry
1. Click expand button (▼)
2. Should show line items indented
3. Should show account codes and names
4. Verify debits = credits in totals row

### Test Scenario 3: View Journal Entry Details
1. Click voucher number in list
2. Detail dialog shows
3. Shows all entry information
4. Shows formatted line items table
5. Verifies balance

### Test Scenario 4: Delete Journal Entry
1. Click trash icon
2. Confirm deletion
3. Entry removed from list
4. Journal lines automatically deleted (cascade)

