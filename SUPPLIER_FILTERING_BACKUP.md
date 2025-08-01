# Supplier Filtering Logic Backup
**Date**: 2025-01-31
**Purpose**: Backup of the current supplier filtering implementation before removing it from most KPIs

## Current Implementation

### 1. Leads Query (Lines 115-127)
```javascript
// Fetch all leads with supplier filtering
let leadsQuery = supabase
  .from('leads')
  .select('lead_uuid, steam_lead_id, lead_status, created_datetime, supplier_id')
  .gte('created_datetime', startDate)
  .lte('created_datetime', endDate);

// Apply supplier filter if specific suppliers are selected
if (selectedSuppliers && selectedSuppliers.length > 0) {
  leadsQuery = leadsQuery.in('supplier_id', selectedSuppliers);
}

const { data: leads, error: leadsError } = await leadsQuery;
```

### 2. Extract Steam Lead IDs (Line 155)
```javascript
const leadSteamIdsInScope = leads.map(lead => lead.steam_lead_id).filter(id => id != null);
```

### 3. Contact Data Filtering (Lines 186-207)
```javascript
const filteredContactData = contactData?.filter(record => {
  const recordDate = new Date(record.created_at);
  const start = new Date(dateRange.start);
  const end = new Date(dateRange.end);
  const dateInRange = recordDate >= start && recordDate <= end;
  
  // If supplier filter is active, also check if this contact is for a filtered lead
  if (selectedSuppliers && selectedSuppliers.length > 0) {
    const supplierMatch = record.ct_pid && leadSteamIdsInScope.includes(record.ct_pid);
    return dateInRange && supplierMatch;
  }
  
  return dateInRange;
}) || [];
```

### 4. Contacted Leads Query (Lines 161-165)
```javascript
// If we have supplier filtering, only check contacted status for filtered leads
if (selectedSuppliers && selectedSuppliers.length > 0 && leadSteamIdsInScope.length > 0) {
  contactedLeadsQuery = contactedLeadsQuery.in('ct_pid', leadSteamIdsInScope);
}
```

### 5. Planned Callbacks Filtering (Lines 216-222)
```javascript
// If supplier filter is active, also check if this callback is for a filtered lead
if (selectedSuppliers && selectedSuppliers.length > 0) {
  return dateInRange && record.ct_pid && leadSteamIdsInScope.includes(record.ct_pid);
}
```

## Affected KPIs
All KPIs that depend on `filteredContactData` are currently affected by supplier filtering:
- Uitgebelde leads
- Unieke Uitgebelde Leads
- Opgenomen belletjes
- Unieke Opgenomen Belletjes
- Gesproken leads
- Unieke Gesproken Leads
- Geplande Callbacks
- Unieke Geplande Callbacks
- Result Code Distribution
- Average Time to First Contact

## To Be Kept
Only these KPIs should keep supplier filtering:
- Binnengekomen leads
- Unieke Binnengekomen Leads
- Niet Gebelde leads (derived from Binnengekomen leads)