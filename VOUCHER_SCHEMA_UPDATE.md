# Voucher Schema Update - Amount Column & Auto-Generated Voucher Numbers

## Overview
Updated the `vouchers` table in Supabase to add an `amount` column and auto-generate voucher numbers starting from `V-0000`.

## Changes Made

### 1. Database Migration
**File:** `migrations/002_update_vouchers_add_amount_and_autogen_number.sql`

This migration adds:
- **Sequence:** `voucher_number_seq` - Starts at 0, increments by 1
- **Function:** `generate_voucher_number()` - Generates voucher numbers in format `V-XXXX` (e.g., V-0000, V-0001, etc.)
- **Column:** `amount` - NUMERIC(12, 2) with default value of 0

### 2. TypeScript Types Updated
**File:** `src/pages/Journal.tsx`

Updated the `Voucher` type to include:
```typescript
export type Voucher = {
  id: string | number;
  voucher_number: string;
  voucher_date: string;
  type: string;
  amount: number;  // ← NEW
  project_id: number | null;
  sub_project_id: number | null;
  prepared_by: string;
  approved_by: string;
  description: string;
  attachments?: string[] | null;
  created_at?: string;
};
```

Updated the `VoucherFormValues` type to include:
```typescript
type VoucherFormValues = {
  voucher_number?: string;  // ← Optional (auto-generated)
  voucher_date: string;
  type: VoucherType | "";
  amount: number;  // ← NEW
  project_id: string;
  sub_project_id: string;
  prepared_by: string;
  approved_by: string;
  description: string;
};
```

### 3. Form Updates
**File:** `src/pages/Journal.tsx`

- **Voucher Number Field:** Now disabled with placeholder "Auto-generated (e.g. V-0001)" and helper text "Auto-generated on save"
- **Amount Field:** New required field with number input type, step 0.01, minimum 0
  - Label: "Amount *"
  - Placeholder: "0.00"
  - Validation: Required, must be >= 0
  - Accepts decimal values (2 decimal places)

### 4. Table Column Added
**File:** `src/pages/Journal.tsx`

Added "Amount" column to the vouchers table with:
- Display format: `NPR {amount}` (e.g., NPR 1250.50)
- Currency prefix: "NPR"
- 2 decimal place precision
- Bold font weight for emphasis

## How to Apply the Migration

### Option 1: Using Supabase Dashboard (Recommended)
1. Go to Supabase Dashboard → Your Project
2. Navigate to SQL Editor
3. Copy and paste the SQL from `migrations/002_update_vouchers_add_amount_and_autogen_number.sql`
4. Click "Execute"

### Option 2: Using Supabase CLI
```bash
supabase migration new add_amount_and_autogen_voucher_number
# Edit the migration file and paste the SQL
supabase db push
```

## Schema Changes

### Before Migration
```
vouchers table:
- id (int)
- voucher_number (text) - Manual entry
- voucher_date (date)
- type (text)
- project_id (int)
- sub_project_id (int)
- prepared_by (text)
- approved_by (text)
- description (text)
- attachments (text[])
- created_at (timestamp)
```

### After Migration
```
vouchers table:
- id (int)
- voucher_number (text) - Auto-generated via sequence (V-0000, V-0001, etc.)
- voucher_date (date)
- type (text)
- amount (numeric) - NEW: Stores transaction amount
- project_id (int)
- sub_project_id (int)
- prepared_by (text)
- approved_by (text)
- description (text)
- attachments (text[])
- created_at (timestamp)
```

## Features

✅ **Auto-Generated Voucher Numbers**
- Format: V-0000, V-0001, V-0002, etc.
- Automatically assigned on save
- User cannot manually edit (field is disabled)

✅ **Amount Field**
- Stores transaction amounts with 2 decimal precision
- Supports positive values only (>= 0)
- Formatted with NPR currency in table display
- Required field in form

✅ **Backwards Compatibility**
- Existing vouchers keep their current `voucher_number` values
- Optional: Run the commented SQL in migration to backfill existing records with auto-generated numbers

## Testing

1. Navigate to Journal page
2. Click "New Voucher"
3. Verify:
   - ✅ Voucher Number field is disabled
   - ✅ Amount field accepts decimal values
   - ✅ After saving, voucher number should be auto-generated (V-0000, V-0001, etc.)
   - ✅ Amount displays in table with NPR prefix and 2 decimals

## Rollback (If Needed)

To undo this migration:
```sql
-- Drop the function and sequence
DROP FUNCTION IF EXISTS generate_voucher_number();
DROP SEQUENCE IF EXISTS voucher_number_seq;

-- Remove the amount column
ALTER TABLE vouchers DROP COLUMN IF EXISTS amount;

-- Reset voucher_number to allow manual entry
ALTER TABLE vouchers ALTER COLUMN voucher_number DROP DEFAULT;
```

## Notes

- The `voucher_number_seq` sequence will continue incrementing even if vouchers are deleted (standard PostgreSQL behavior)
- If you need to reset the sequence to 0, run: `ALTER SEQUENCE voucher_number_seq RESTART WITH 0;`
- The amount field stores up to 12 digits with 2 decimal places (max: 9,999,999,999.99)

