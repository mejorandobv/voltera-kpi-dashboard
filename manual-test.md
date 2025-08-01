# Manual Test Plan for Supplier Filtering

## Test Scenarios

### 1. All Suppliers (Default)
- **Expected Results for July 31:**
  - Uitgebelde leads: 173
  - Unieke Uitgebelde Leads: 141
  - Opgenomen belletjes: 74
  - Gesproken leads: 35

### 2. Supplier: 1aresleads
- **Expected Results for July 31:**
  - Binnengekomen leads: 20
  - Uitgebelde leads: 19 (filtered)
  - Unieke Uitgebelde Leads: 16 (filtered)
  - Niet Gebelde leads: 4 (20 - 16)
  - Result code distribution: Only for these 19 records

### 3. Supplier: Besteleads.nl
- **Expected Results for July 31:**
  - Binnengekomen leads: 30
  - Uitgebelde leads: 8 (filtered)
  - Unieke Uitgebelde Leads: 8 (filtered)
  - Niet Gebelde leads: 22 (30 - 8)
  - Result code distribution: Only for these 8 records

## How to Test

1. Navigate to http://localhost:5173/
2. Click "Yesterday" to select July 31
3. Click the supplier dropdown (currently shows "🏢 All Suppliers")
4. Select "1aresleads"
5. Verify the KPIs match the expected results above
6. Select "Besteleads.nl"
7. Verify the KPIs match the expected results above
8. Select "All Suppliers" again
9. Verify it returns to showing all data

## What's Been Implemented

✅ Contact data filtering by supplier's lead IDs
✅ Contacted leads filtering by supplier
✅ Result code distribution filtering by supplier
✅ Planned callbacks filtering (inherits from contact data)
✅ Smart batching for large supplier datasets
✅ Client-side filtering fallback for > 1000 lead IDs

## Known Limitations

- Orders and installations are not yet filtered by supplier (may need additional joins)
- Performance may degrade with suppliers having > 1000 leads (uses client-side filtering)
- Supplier filtering requires the lead to have a steam_lead_id