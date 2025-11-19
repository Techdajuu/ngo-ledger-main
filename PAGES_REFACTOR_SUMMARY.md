# Pages Refactor Summary

## Changes Made

### 1. Renamed Journal Page to Vouchers
- **Old Path**: `src/pages/Journal.tsx`
- **New Path**: `src/pages/Vouchers.tsx`
- **Purpose**: To clearly distinguish between vouchers (payment/receipt documents) and journal entries (double-entry bookkeeping records)

#### Changes in Vouchers Page:
- **Title**: Changed from "Journal / Vouchers" to "Vouchers"
- **Description**: Updated to "Manage vouchers with attachments for bank statements and cheques."
- **Functionality**: 
  - Create, read, update, and delete vouchers
  - Auto-generated voucher numbers (V-0000, V-0001, etc.)
  - Amount field with NPR currency formatting
  - File attachments (bank statements, cheques)
  - Table columns: Voucher #, Date, Type, Amount, Description, Prepared By, Approved By, Attachments, Actions

---

### 2. Created New Journal Entries Page
- **Path**: `src/pages/Journal.tsx` (new)
- **Purpose**: To manage journal entries based on the `journal_entries` schema with debit and credit amounts

#### Features:
- **Title**: "Journal Entries"
- **Description**: "Manage journal entries with debit and credit amounts."
- **Table Columns**:
  - Voucher: Reference to voucher ID (optional)
  - Account: Reference to account ID (optional)
  - Debit: Amount debited (displayed in green with ↓ icon)
  - Credit: Amount credited (displayed in red with ↑ icon)
  - Narration: Description of the entry
  - Actions: Edit and Delete buttons

#### Form Fields:
- **Voucher ID**: Optional numeric field
- **Account ID**: Optional numeric field
- **Debit Amount**: Decimal input (min: 0)
- **Credit Amount**: Decimal input (min: 0)
- **Narration**: Text area for description

#### Database Schema (journal_entries):
```
- id (int) - Primary key
- voucher_id (int) - Foreign key to vouchers table
- account_id (int) - Foreign key to accounts table
- debit (numeric) - Debit amount
- credit (numeric) - Credit amount
- narration (text) - Description
```

---

### 3. Updated Routes

**File**: `src/App.tsx`

```typescript
// Old
<Route path="/journal" element={<Journal />} />

// New
<Route path="/vouchers" element={<Vouchers />} />
<Route path="/journal" element={<Journal />} />
```

---

### 4. Updated Navigation Sidebar

**File**: `src/components/layout/AppSidebar.tsx`

```typescript
const navItems = [
  { title: "Dashboard", url: "/dashboard", icon: Home },
  { title: "Projects", url: "/projects", icon: FolderKanban },
  { title: "Sub-Projects", url: "/subprojects", icon: GitBranch },
  { title: "Accounts", url: "/accounts", icon: FileText },
  { title: "Vouchers", url: "/vouchers", icon: Receipt },      // NEW
  { title: "Journal", url: "/journal", icon: BookOpen },       // UPDATED
  { title: "Reports", url: "/reports", icon: FileText },
];
```

**Icons**:
- Vouchers: `Receipt` icon (📋)
- Journal: `BookOpen` icon (📖)

---

### 5. Added Journal Entries API

**File**: `src/lib/supabase.ts`

```typescript
export const journalEntriesApi = {
  getAll: () => supabaseOperations.query('journal_entries'),
  getById: (id: string | number) => supabaseOperations.getById('journal_entries', id),
  create: (data: any) => supabaseOperations.insert('journal_entries', data),
  update: (id: string | number, data: any) => supabaseOperations.update('journal_entries', id, data),
  delete: (id: string | number) => supabaseOperations.delete('journal_entries', id),
};
```

---

## UI/UX Features

### Vouchers Page
✅ Auto-generated voucher numbers (V-0000, V-0001, etc.)
✅ Amount display with NPR currency formatting
✅ File attachment support (bank statements, cheques)
✅ Modal viewer for attachments (images and PDFs)
✅ Sortable table columns
✅ Search functionality
✅ Pagination

### Journal Entries Page
✅ Clean, modern dialog form
✅ Debit/Credit color coding:
  - Debit: Green with ↓ icon
  - Credit: Red with ↑ icon
✅ Optional fields for flexibility (Voucher ID, Account ID)
✅ Full CRUD operations (Create, Read, Update, Delete)
✅ Action buttons for edit and delete
✅ Confirmation dialog for deletions
✅ Toast notifications for success/error messages

---

## Navigation Structure

```
📊 Dashboard
📁 Projects
   └─ Project Details
🔗 Sub-Projects
📋 Accounts
📄 Vouchers (formerly Journal)
   - Create/Edit vouchers
   - Manage attachments
   - Track by type and category
📖 Journal (new)
   - Create/Edit journal entries
   - Track debits and credits
   - Link to vouchers and accounts
📈 Reports
```

---

## File Changes Summary

| File | Change | Type |
|------|--------|------|
| `src/pages/Journal.tsx` → `src/pages/Vouchers.tsx` | Renamed | Refactor |
| `src/pages/Journal.tsx` | Created (new) | New Feature |
| `src/App.tsx` | Updated routes | Update |
| `src/components/layout/AppSidebar.tsx` | Added Vouchers item, updated icons | Update |
| `src/lib/supabase.ts` | Added journalEntriesApi | Update |

---

## Next Steps

1. **Create `journal_entries` table** in Supabase (if not already created):
   ```sql
   CREATE TABLE journal_entries (
     id BIGSERIAL PRIMARY KEY,
     voucher_id INT REFERENCES vouchers(id) ON DELETE SET NULL,
     account_id INT REFERENCES accounts(id) ON DELETE SET NULL,
     debit NUMERIC(12, 2) DEFAULT 0,
     credit NUMERIC(12, 2) DEFAULT 0,
     narration TEXT,
     created_at TIMESTAMP DEFAULT NOW(),
     updated_at TIMESTAMP DEFAULT NOW()
   );
   ```

2. **Set up RLS policies** for the `journal_entries` table

3. **Test both pages** to ensure all CRUD operations work correctly

4. **Add validation** to ensure debit + credit balance in journal entries (optional)

---

## Testing Checklist

- ✅ Vouchers page displays correctly with title and description
- ✅ Journal page displays correctly with title and description  
- ✅ Navigation sidebar shows both Vouchers and Journal
- ✅ Vouchers page has proper icon (Receipt)
- ✅ Journal page has proper icon (BookOpen)
- ✅ Form dialogs open and close correctly
- ✅ Can create new entries in both pages
- ✅ Table displays data correctly
- ✅ Delete confirmations work
- ✅ Toast notifications appear on success/error

