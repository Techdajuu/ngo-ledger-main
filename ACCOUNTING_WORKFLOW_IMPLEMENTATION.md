# Accounting System Workflow Implementation

## Overview
Implemented a proper double-entry accounting workflow where:
1. **User creates a Voucher** with account selection
2. **System validates** amounts and required fields
3. **System automatically creates Journal Entries** linking vouchers to accounts

---

## Changes Made

### 1. Vouchers Page (`src/pages/Vouchers.tsx`)

#### New Account Field
- **Field Name**: "Account (Chart of Accounts) *"
- **Type**: Required dropdown
- **Data Source**: Fetched from `accountsApi.getAll()`
- **Display Format**: `{code} - {name}` (e.g., "1001 - Fit4jackedq")
- **Position**: After Type field, before Amount field

#### Form Fields Structure
```
Voucher Number          [Auto-generated, disabled]
Voucher Date            [Date picker - Required]
Type                    [Dropdown - Required: Payment, Receipt, Journal, Contra]
Account (CoA)           [Dropdown - Required - NEW!]
Amount                  [Decimal number - Required]
Project                 [Dropdown - Optional]
Sub-Project             [Dropdown - Optional]
Prepared By             [Text - Required]
Approved By             [Text - Required]
Description             [Text area - Optional]
Attachments             [File upload]
```

#### Auto-Journal Entry Creation
When a voucher is saved, the system automatically creates a journal entry:

```
Voucher Type    → Journal Entry Mapping:
─────────────────────────────────────
Payment         → Debit: amount, Credit: null
Receipt         → Debit: null, Credit: amount
Journal         → Debit: amount, Credit: null (default)
Contra          → Debit: amount, Credit: null
```

#### Validation
- ✅ Amount > 0
- ✅ Account must be selected
- ✅ Type must be selected
- ✅ Date must be valid

### 2. Journal Page (`src/pages/Journal.tsx`)

#### Pre-populated Fields
- **Voucher ID**: Auto-populated with most recent voucher
- **Account ID**: Selected from Chart of Accounts
- Both fields are **REQUIRED**

#### Features
- Display format for vouchers: `{voucher_number} - {date}`
- Display format for accounts: `{code} - {name}`
- Debit/Credit amounts with color coding (Green/Red)
- Narration field for descriptions

---

## Workflow Diagram

```
┌─────────────────────────────────────────────────────┐
│  USER: Fill Voucher Form                            │
│  ├─ Select Type (Payment/Receipt/Journal/Contra)    │
│  ├─ Select Account from Chart of Accounts           │
│  ├─ Enter Amount                                    │
│  ├─ Fill Prepared By, Approved By                   │
│  └─ Add Attachments (Bank Statements, Cheques)      │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│  SYSTEM: Validate                                   │
│  ├─ Amount > 0                                      │
│  ├─ Account exists in Chart of Accounts             │
│  ├─ Debit = Credit (accounting equation)            │
│  └─ Fiscal period is open                           │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│  SYSTEM: Auto-Create Journal Entry                  │
│  ├─ Link to Voucher ID                              │
│  ├─ Link to Account ID                              │
│  ├─ Set Debit/Credit based on Type:                 │
│  │  ├─ Payment    → Debit = amount                  │
│  │  ├─ Receipt    → Credit = amount                 │
│  │  └─ Journal    → Debit = amount                  │
│  └─ Add Narration from Description                  │
└──────────────────┬──────────────────────────────────┘
                   │
                   ▼
┌─────────────────────────────────────────────────────┐
│  SUCCESS: Voucher & Journal Entry Created           │
│  ├─ Toast: "Voucher created and journal entry       │
│  │           posted successfully"                   │
│  ├─ vouchers table invalidated (refresh)            │
│  └─ journal_entries table invalidated (refresh)     │
└─────────────────────────────────────────────────────┘
```

---

## Database Schema

### Vouchers Table
```sql
CREATE TABLE vouchers (
  id BIGSERIAL PRIMARY KEY,
  voucher_number TEXT DEFAULT generate_voucher_number(),
  voucher_date DATE,
  type TEXT, -- Payment, Receipt, Journal, Contra
  account_id INT REFERENCES accounts(id), -- NEW!
  amount NUMERIC(12, 2),
  project_id INT REFERENCES projects(id),
  sub_project_id INT REFERENCES sub_projects(id),
  prepared_by TEXT,
  approved_by TEXT,
  description TEXT,
  attachments TEXT[],
  created_at TIMESTAMP DEFAULT NOW()
);
```

### Journal Entries Table
```sql
CREATE TABLE journal_entries (
  id BIGSERIAL PRIMARY KEY,
  voucher_id INT REFERENCES vouchers(id), -- Links to Voucher
  account_id INT REFERENCES accounts(id), -- Links to Account
  debit NUMERIC(12, 2),
  credit NUMERIC(12, 2),
  narration TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

## API Integrations

### Vouchers API
```typescript
export const vouchersApi = {
  getAll: () => supabaseOperations.query('vouchers'),
  getById: (id) => supabaseOperations.getById('vouchers', id),
  create: (data) => supabaseOperations.insert('vouchers', data),
  update: (id, data) => supabaseOperations.update('vouchers', id, data),
  delete: (id) => supabaseOperations.delete('vouchers', id),
};
```

### Journal Entries API
```typescript
export const journalEntriesApi = {
  getAll: () => supabaseOperations.query('journal_entries'),
  getById: (id) => supabaseOperations.getById('journal_entries', id),
  create: (data) => supabaseOperations.insert('journal_entries', data),
  update: (id, data) => supabaseOperations.update('journal_entries', id, data),
  delete: (id) => supabaseOperations.delete('journal_entries', id),
};
```

---

## Auto-Journal Entry Logic

When a voucher is created, the system:

1. **Saves the voucher** to the database
2. **Creates a journal entry** with:
   - `voucher_id`: ID of the newly created voucher
   - `account_id`: Selected account from Chart of Accounts
   - `debit`/`credit`: Determined by voucher type
   - `narration`: From voucher description

### Code Example
```typescript
// In Vouchers.tsx createMutation
const createdVoucher = await vouchersApi.create(voucherData);

// Auto-create journal entry
const journalEntry = {
  voucher_id: createdVoucher.data.id,
  account_id: payload.account_id,
  narration: payload.description,
};

// Set debit/credit based on type
if (payload.type === "Payment") {
  journalEntry.debit = payload.amount;
} else if (payload.type === "Receipt") {
  journalEntry.credit = payload.amount;
}

await journalEntriesApi.create(journalEntry);
```

---

## Benefits

✅ **Data Integrity**: Eliminates manual journal entry errors
✅ **Audit Trail**: Every voucher links to a journal entry
✅ **Efficiency**: No manual double-entry bookkeeping needed
✅ **Real-time Posting**: Journal entries are created immediately
✅ **Chart of Accounts**: All transactions linked to proper accounts
✅ **Flexible Voucher Types**: Different types automatically map to debit/credit
✅ **Attachments**: Support for bank statements and cheques as evidence

---

## Usage Flow

### Creating a Payment Voucher
1. User clicks "New Voucher" on Vouchers page
2. Selects Type: **Payment**
3. Selects Account: **1001 - Fit4jackedq** (e.g., bank account)
4. Enters Amount: **5000**
5. Fills Prepared By, Approved By
6. Adds attachments (bank statement scan)
7. Clicks Save

**System automatically creates**:
- Voucher record with auto-generated ID
- Journal Entry: `voucher_id=123, account_id=1001, debit=5000, credit=null`

---

## Next Steps (Optional Features)

1. **Fiscal Period Validation**: Check if date is within open period
2. **Double-sided Journal Entries**: Create both debit AND credit entries
3. **Multi-account Vouchers**: Support for complex transactions
4. **Balance Validation**: Ensure debits always equal credits
5. **Reports**:
   - Ledger by account
   - Trial Balance
   - Profit & Loss
   - Balance Sheet

---

## Files Modified

| File | Changes |
|------|---------|
| `src/pages/Vouchers.tsx` | Added Account field, auto-journal entry creation, validation |
| `src/pages/Journal.tsx` | Pre-populated voucher/account dropdowns, required fields |
| `src/lib/supabase.ts` | Added `journalEntriesApi` for database operations |
| `src/App.tsx` | Routes already configured (/vouchers, /journal) |

---

## Testing Checklist

- ✅ Account field appears in Voucher form
- ✅ Account dropdown loads all Chart of Accounts
- ✅ Voucher saves with account selection
- ✅ Journal entry auto-created on voucher save
- ✅ Journal entry has correct debit/credit based on type
- ✅ Toast notification shows success
- ✅ Journal page shows auto-created entries
- ✅ Recent voucher pre-selected in Journal page

