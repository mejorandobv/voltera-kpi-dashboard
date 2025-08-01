# Deep Dive: Filtering Logic Analysis

## Overview
The "Unieke Uitgebelde Leads" metric shows the count of unique leads (identified by `ct_pid`) that have been called. Here's exactly how the filtering works:

## 1. Date Filtering

### Where it happens:
- **Initial Query**: NO date filter is applied to the initial `steam_contact_data` query
- **Post-Query Filter**: Date filtering happens in JavaScript after data is fetched (lines 180-192)

### How it works:
```javascript
const filteredContactData = contactData?.filter(record => {
  const recordDate = new Date(record.created_at);
  const start = new Date(dateRange.start);
  const end = new Date(dateRange.end);
  const dateInRange = recordDate >= start && recordDate <= end;
  // ...
});
```

### Current Date Range:
- Default: Last 7 days (changed from today only)
- User can select custom range via DateTimeRangeSelector

### IMPORTANT ISSUE:
The date filter checks `created_at` field, which is when the record was created in the database, NOT when the call was made. This could be causing discrepancies.

## 2. Agent Filtering

### Where it happens:
- Applied directly in the Supabase query (line 138)

### How it works:
```javascript
if (selectedAgentPids && selectedAgentPids.length > 0) {
  contactDataQuery = contactDataQuery.in('agent_pid', selectedAgentPids);
}
```

### Behavior:
- If NO agents selected = show all agents
- If agents selected = show only those agents' calls
- Filter is applied BEFORE date filtering

## 3. Supplier Filtering

### How it works (COMPLEX):
1. First, leads are fetched from `leads` table with supplier filter:
```javascript
if (selectedSuppliers && selectedSuppliers.length > 0) {
  leadsQuery = leadsQuery.in('supplier_id', selectedSuppliers);
}
```

2. Get steam_lead_ids from filtered leads:
```javascript
const leadSteamIdsInScope = leads.map(lead => lead.steam_lead_id).filter(id => id != null);
```

3. When filtering contact data, check if ct_pid matches a filtered lead:
```javascript
if (selectedSuppliers && selectedSuppliers.length > 0) {
  return dateInRange && record.ct_pid && leadSteamIdsInScope.includes(record.ct_pid);
}
```

### IMPORTANT: This assumes `ct_pid` in steam_contact_data matches `steam_lead_id` in leads table

## 4. Complete Filter Flow

1. **Fetch all steam_contact_data** (with optional agent filter)
2. **Fetch leads** (with optional supplier filter) 
3. **Filter contact data** by:
   - Date range (created_at)
   - Supplier (if ct_pid matches a lead from selected supplier)
4. **Count unique ct_pids** from filtered results

## Potential Issues

1. **Date Field**: Using `created_at` instead of actual call date
2. **No Direct Date Filter**: All contact data is fetched, then filtered in JavaScript (performance issue)
3. **Supplier Filtering Assumption**: Assumes ct_pid = steam_lead_id
4. **Missing Records**: If ct_pid is null, the record is excluded

## Recommendations

1. Add date filtering to the initial Supabase query
2. Verify which date field should be used for filtering
3. Confirm the relationship between ct_pid and steam_lead_id
4. Add validation for null ct_pid values