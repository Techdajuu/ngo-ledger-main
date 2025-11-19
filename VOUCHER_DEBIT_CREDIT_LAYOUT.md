# Voucher Form - Debit & Credit Two-Column Layout

## Overview
The Voucher form now displays **DEBIT accounts on the LEFT (Green)** and **CREDIT accounts on the RIGHT (Red)** in a clear two-column layout, making it immediately obvious which accounts are being debited and credited.

---

## Form Layout

### Header Section
```
┌────────────────────────────────────────────────────────────┐
│ Voucher Header                                             │
├────────────────────────────────────────────────────────────┤
│ [Voucher #: Auto-generated]         [Date: ___________]   │
│ [Type: Receipt ▼]                   [Memo: ____________]  │
│ [Project: ▼]                        [Sub: ▼]             │
│ [Prepared By: ____________]  [Approved By: ____________]  │
└────────────────────────────────────────────────────────────┘
```

### Journal Entries Section (NEW LAYOUT!)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Journal Entries                                                             │
├─────────────────────────────────────────┬──────────────────────────────────┤
│                                         │                                  │
│  🟢 DEBIT Accounts        [+ Add]       │  🔴 CREDIT Accounts   [+ Add]    │
├─────────────────────────────────────────┼──────────────────────────────────┤
│                                         │                                  │
│  ┌─────────────────────────────────┐   │  ┌─────────────────────────────┐ │
│  │ Account:                         │   │  │ Account:                    │ │
│  │ [1001: Bank Account  ▼]          │   │  │ [1002: Expense Account ▼]   │ │
│  │ Amount: 5000.00        [X]       │   │  │ Amount: 5000.00      [X]    │ │
│  └─────────────────────────────────┘   │  └─────────────────────────────┘ │
│                                         │                                  │
│  ┌─────────────────────────────────┐   │                                  │
│  │ Account:                         │   │                                  │
│  │ [1003: Receivables  ▼]           │   │                                  │
│  │ Amount: 2500.00        [X]       │   │                                  │
│  └─────────────────────────────────┘   │                                  │
│                                         │                                  │
│  ────────────────────────────────────   │  ─────────────────────────────   │
│  Total Debit:  7500.00                  │  Total Credit:  5000.00         │
│                                         │                                  │
└─────────────────────────────────────────┴──────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│ Balance Status:                                            │
│ ✗ NOT BALANCED - Debit: 7500.00, Credit: 5000.00         │
└────────────────────────────────────────────────────────────┘
```

---

## Visual Hierarchy

### Debit Side (Left - Green)
```
Green Box (Green border, light green background)
├─ Header: "🟢 DEBIT Accounts" + [+ Add] button
├─ Line items (filtered to show only debit > 0)
│  ├─ Account dropdown
│  ├─ Debit Amount input (green, bold)
│  └─ Delete button (X)
└─ Total Debit: XXXX.XX (bold, green)
```

### Credit Side (Right - Red)
```
Red Box (Red border, light red background)
├─ Header: "🔴 CREDIT Accounts" + [+ Add] button
├─ Line items (filtered to show only credit > 0)
│  ├─ Account dropdown
│  ├─ Credit Amount input (red, bold)
│  └─ Delete button (X)
└─ Total Credit: XXXX.XX (bold, red)
```

### Balance Status (Below both sides)
```
┌─────────────────────────────────────────┐
│ Balance Status:                         │
│ ✓ BALANCED (5000.00)                   │   <- GREEN if balanced
│ OR                                      │
│ ✗ NOT BALANCED - Debit: X, Credit: Y   │   <- RED if not balanced
└─────────────────────────────────────────┘
```

---

## User Workflow

### Step 1: Create Debit Entries
1. Click "+ Add" button on Debit Accounts side
2. Select Account from Chart of Accounts
3. Enter Amount (field automatically moves to Debit column)
4. Repeat for each debit account

### Step 2: Create Credit Entries
1. Click "+ Add" button on Credit Accounts side
2. Select Account from Chart of Accounts
3. Enter Amount (field automatically moves to Credit column)
4. Repeat for each credit account

### Step 3: Verify Balance
- Total Debit and Total Credit update in real-time
- Balance Status shows:
  - ✓ BALANCED (green) when totals match
  - ✗ NOT BALANCED (red) when they don't
- Cannot save voucher until balanced

### Step 4: Submit
- Click "Create Voucher" button
- System saves all entries
- Auto-creates journal entry with all lines

---

## Example: Payment Voucher

**Scenario:** Pay vendor $5,000 from bank account

### User Action:
1. Header: Type = "Payment", Date = today
2. Debit Side:
   - Account: 1001 (Bank)
   - Amount: 5000
3. Credit Side:
   - Account: 5001 (Expense)
   - Amount: 5000

### Result:
```
DEBIT ACCOUNTS          CREDIT ACCOUNTS
Bank: 5000              Expense: 5000
─────────               ──────────
Total: 5000             Total: 5000

✓ BALANCED (5000.00)
```

### Database (Vouchers table):
```json
{
  "voucher_number": "V-0001",
  "type": "Payment",
  "line_items": [
    {"account_id": 1001, "debit": 5000, "credit": 0},
    {"account_id": 5001, "debit": 0, "credit": 5000}
  ]
}
```

### Database (Journal Entry):
```
journal_entries:
  id=1, voucher_no="V-0001", type="Payment"

journal_lines:
  Line 1: account_id=1001, debit=5000, credit=NULL
  Line 2: account_id=5001, debit=NULL, credit=5000
```

---

## Example: Complex Entry (3 accounts)

**Scenario:** Record expense split between two vendors, paid from bank

### User Action:
1. Debit Side (Add 2 lines):
   - Account: 5001 (Expense A): 3000
   - Account: 5002 (Expense B): 2000
2. Credit Side (Add 1 line):
   - Account: 1001 (Bank): 5000

### Result:
```
DEBIT ACCOUNTS          CREDIT ACCOUNTS
Expense A: 3000         Bank: 5000
Expense B: 2000
─────────               ──────────
Total: 5000             Total: 5000

✓ BALANCED (5000.00)
```

---

## Color Coding System

| Element | Color | Meaning |
|---------|-------|---------|
| Debit Box | Green (#F0FDF4) | Accounts being debited |
| Debit Amount | Green text | Positive debit value |
| Credit Box | Red (#FEF2F2) | Accounts being credited |
| Credit Amount | Red text | Positive credit value |
| ✓ Balanced | Green | Transaction is balanced |
| ✗ Not Balanced | Red | Transaction is unbalanced |

---

## Key Features

✅ **Two-Column Layout** - Instantly see debit vs credit accounts
✅ **Color Coded** - Green for debit, red for credit
✅ **Real-time Totals** - Debit and credit totals update instantly
✅ **Auto-filtering** - Debit entries shown left, credit entries shown right
✅ **Balance Indicator** - Shows exactly what's unbalanced
✅ **Easy Adding** - "+ Add" button on each side
✅ **Easy Removing** - "X" button on each line item

---

## Technical Implementation

### Line Item Filtering
```typescript
// Debit lines (left side)
lineItems.filter(line => line.debit > 0)

// Credit lines (right side)
lineItems.filter(line => line.credit > 0)
```

### Amount Entry Logic
```typescript
// When user enters Debit amount:
updated[idx].debit = parseFloat(e.target.value);
updated[idx].credit = 0;  // Auto-clear credit

// When user enters Credit amount:
updated[idx].credit = parseFloat(e.target.value);
updated[idx].debit = 0;   // Auto-clear debit
```

### Balance Check
```typescript
const isBalanced = totalDebits === totalCredits && totalDebits > 0;

// totalDebits = sum of all debit amounts
// totalCredits = sum of all credit amounts
```

---

## Benefits Over Old Design

| Old | New |
|-----|-----|
| Single table with mixed debit/credit | Two clear columns |
| Need to scan for debit vs credit | Instantly see which is which |
| Confusing which account is debited | Left=Debit, Right=Credit (obvious) |
| Can enter both debit and credit per line | Only one per line (auto-cleared) |
| Generic layout | Color-coded and labeled |

---

## Migration from Old Design

If you're migrating existing vouchers:
1. Old format: `line_items: [{account_id, debit, credit}]`
2. New format: Same structure - layout is just visual
3. No database schema change needed
4. Old vouchers display correctly in new form

---

## Notes

- Each line item can only have EITHER debit OR credit (not both)
- When user enters amount in one field, the other auto-clears
- Balance status updates in real-time
- Form won't submit until balanced
- Green highlight confirms which accounts are debited
- Red highlight confirms which accounts are credited

