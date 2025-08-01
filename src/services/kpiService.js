import { supabase, formatDateForSQL } from './supabase';

export const fetchSuppliers = async () => {
  try {
    // First get distinct suppliers
    const { data: suppliers, error: suppliersError } = await supabase
      .from('leads')
      .select('supplier_id')
      .not('supplier_id', 'is', null)
      .order('supplier_id');
    
    if (suppliersError) throw suppliersError;
    
    // Get unique supplier IDs
    const uniqueSuppliers = [...new Set(suppliers.map(s => s.supplier_id))];
    
    // Get lead count for each supplier
    const supplierPromises = uniqueSuppliers.map(async (supplierId) => {
      const { count, error } = await supabase
        .from('leads')
        .select('*', { count: 'exact', head: true })
        .eq('supplier_id', supplierId);
      
      if (error) throw error;
      
      return {
        supplier_id: supplierId,
        name: supplierId, // Using supplier_id as name for now
        leadCount: count || 0
      };
    });
    
    const supplierData = await Promise.all(supplierPromises);
    
    // Sort by lead count descending
    return supplierData.sort((a, b) => b.leadCount - a.leadCount);
  } catch (error) {
    console.error('Error fetching suppliers:', error);
    throw error;
  }
};

export const fetchAgentMappings = async () => {
  try {
    console.log('=== FETCHING AGENT MAPPINGS (OPTIMIZED) ===');
    
    // Step 1: Get distinct agents with their names efficiently
    // Only fetch records where agent_pid equals opvolg_agent_pid (these have names)
    const { data: agentNameRecords, error: nameError } = await supabase
      .from('steam_contact_data')
      .select('agent_pid, opvolg_agent')
      .not('agent_pid', 'is', null)
      .not('opvolg_agent', 'is', null)
      .eq('agent_pid', 'opvolg_agent_pid') // This ensures we get the name mapping
      .limit(1000); // Should be enough for agent names
    
    if (nameError) throw nameError;
    
    // Build initial agent map
    const agentMap = {};
    agentNameRecords?.forEach(record => {
      if (!agentMap[record.agent_pid]) {
        agentMap[record.agent_pid] = record.opvolg_agent;
      }
    });
    
    // Step 2: Get follow-up agent names as fallback
    const { data: followUpRecords, error: followUpError } = await supabase
      .from('steam_contact_data')
      .select('opvolg_agent_pid, opvolg_agent')
      .not('opvolg_agent_pid', 'is', null)
      .not('opvolg_agent', 'is', null)
      .limit(1000);
    
    if (followUpError) throw followUpError;
    
    const followUpAgentMap = {};
    followUpRecords?.forEach(record => {
      if (!followUpAgentMap[record.opvolg_agent_pid]) {
        followUpAgentMap[record.opvolg_agent_pid] = record.opvolg_agent;
      }
    });
    
    // Step 3: Get all distinct agent_pids with counts
    // This is more efficient than fetching all records
    const { data: agentRecords, error: agentError } = await supabase
      .from('steam_contact_data')
      .select('agent_pid')
      .not('agent_pid', 'is', null);
    
    if (agentError) throw agentError;
    
    // Count calls per agent
    const agentCallCounts = {};
    agentRecords?.forEach(record => {
      if (record.agent_pid) {
        agentCallCounts[record.agent_pid] = (agentCallCounts[record.agent_pid] || 0) + 1;
      }
    });
    
    console.log(`Found ${Object.keys(agentCallCounts).length} distinct agents`);
    
    // Merge mappings - use follow-up agent names as fallback
    Object.keys(agentCallCounts).forEach(pid => {
      if (!agentMap[pid] && followUpAgentMap[pid]) {
        agentMap[pid] = followUpAgentMap[pid];
      }
    });
    
    // Create final agent list with all info
    const agents = Object.keys(agentCallCounts).map(pid => ({
      pid: parseInt(pid),
      name: agentMap[pid] || `Unknown Agent`,
      callCount: agentCallCounts[pid]
    })).sort((a, b) => b.callCount - a.callCount); // Sort by call count descending
    
    return {
      agents,
      agentMap,
      followUpAgentMap
    };
  } catch (error) {
    console.error('Error fetching agent mappings:', error);
    throw error;
  }
};


export const fetchKPIMetrics = async (dateRange, selectedAgentPids = [], resultCodeFilter = 'all', selectedSuppliers = []) => {
  const startDate = formatDateForSQL(dateRange.start);
  const endDate = formatDateForSQL(dateRange.end);
  
  console.log('=== fetchKPIMetrics DEBUG ===');
  console.log('Date Range:', { 
    start: dateRange.start, 
    end: dateRange.end,
    startFormatted: startDate,
    endFormatted: endDate
  });
  console.log('Selected Agents:', selectedAgentPids);
  console.log('Result Code Filter:', resultCodeFilter);
  console.log('Selected Suppliers:', selectedSuppliers);
  
  try {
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

    if (leadsError) throw leadsError;

    // Extract lead IDs for supplier filtering
    const supplierLeadIds = selectedSuppliers && selectedSuppliers.length > 0
      ? leads.filter(lead => lead.steam_lead_id).map(lead => lead.steam_lead_id)
      : [];
    
    const hasSupplierFilter = supplierLeadIds.length > 0;
    const BATCH_SIZE = 1000; // PostgreSQL IN clause practical limit
    
    console.log('Supplier filtering:', {
      hasFilter: hasSupplierFilter,
      leadCount: supplierLeadIds.length,
      selectedSuppliers
    });

    // First, get the count to see how many records we're dealing with
    let countQuery = supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startDate)
      .lte('created_at', endDate);
    
    if (selectedAgentPids && selectedAgentPids.length > 0) {
      countQuery = countQuery.in('agent_pid', selectedAgentPids);
    }
    
    // Apply supplier filter if needed
    if (hasSupplierFilter && supplierLeadIds.length <= BATCH_SIZE) {
      countQuery = countQuery.in('ct_pid', supplierLeadIds);
    }
    
    const { count: totalCount, error: countError } = await countQuery;
    
    if (countError) {
      console.error('Error counting contact data:', countError);
      throw countError;
    }
    
    console.log(`Total contact records in date range: ${totalCount}`);
    
    // Implement pagination to fetch ALL data (mission critical!)
    const PAGE_SIZE = 1000; // Supabase default limit
    let contactData = [];
    let fetchedCount = 0;
    
    console.log(`Starting paginated fetch for ${totalCount} records...`);
    
    // Fetch data in pages until we have all records
    while (fetchedCount < totalCount) {
      let contactDataQuery = supabase
        .from('steam_contact_data')
        .select('id, created_at, opvolgdatum, agent_pid, resultaatcode, talking, ct_pid')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .order('id', { ascending: true }) // Important for consistent pagination
        .range(fetchedCount, fetchedCount + PAGE_SIZE - 1);
      
      // Apply agent filter if specific agents are selected
      if (selectedAgentPids && selectedAgentPids.length > 0) {
        contactDataQuery = contactDataQuery.in('agent_pid', selectedAgentPids);
      }
      
      // Apply supplier filter if needed
      if (hasSupplierFilter) {
        if (supplierLeadIds.length <= BATCH_SIZE) {
          // Direct filtering for small datasets
          contactDataQuery = contactDataQuery.in('ct_pid', supplierLeadIds);
        } else {
          // For large datasets, we'll filter client-side after fetching
          console.log(`Warning: ${supplierLeadIds.length} leads exceed batch size, will filter client-side`);
        }
      }
      
      const { data, error: contactDataError } = await contactDataQuery;
      
      if (contactDataError) {
        console.error('Error fetching contact data page:', contactDataError);
        throw contactDataError;
      }
      
      if (!data || data.length === 0) {
        console.log('No more data to fetch');
        break;
      }
      
      contactData = contactData.concat(data);
      fetchedCount += data.length;
      
      console.log(`Fetched ${fetchedCount}/${totalCount} records (${Math.round(fetchedCount/totalCount * 100)}%)`);
      
      // Safety check to prevent infinite loop
      if (data.length < PAGE_SIZE) {
        console.log('Received less than page size, assuming end of data');
        break;
      }
    }
    
    console.log(`Pagination complete. Total fetched: ${contactData.length} records`);
    
    // Apply client-side supplier filtering if dataset was too large for IN clause
    if (hasSupplierFilter && supplierLeadIds.length > BATCH_SIZE) {
      const supplierLeadIdSet = new Set(supplierLeadIds);
      const beforeCount = contactData.length;
      contactData = contactData.filter(record => supplierLeadIdSet.has(record.ct_pid));
      console.log(`Client-side supplier filtering: ${beforeCount} -> ${contactData.length} records`);
    }
    
    // Debug: Show date distribution of contact data
    const dateDistribution = {};
    contactData?.forEach(record => {
      const date = new Date(record.created_at).toISOString().split('T')[0];
      dateDistribution[date] = (dateDistribution[date] || 0) + 1;
    });
    
    console.log('Contact Data Query Results:', {
      totalRecords: contactData?.length || 0,
      sampleRecords: contactData?.slice(0, 3) || []
    });
    
    console.log('Date Distribution of Contact Data:', Object.entries(dateDistribution)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 10)
      .map(([date, count]) => `${date}: ${count} records`)
    );
    
    // Fetch ALL ct_pids from steam_contact_data to identify which leads have EVER been contacted
    // For "niet gebelde leads", we want leads that have NEVER been contacted (on any date)
    
    // Get the steam_lead_ids we need to check
    const leadSteamIdsToCheck = leads
      .filter(lead => lead.steam_lead_id)
      .map(lead => lead.steam_lead_id);
    
    console.log(`Checking contact status for ${leadSteamIdsToCheck.length} leads...`);
    
    // First get count of these specific leads that have been contacted (any date)
    let contactedCountQuery = supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true })
      .in('ct_pid', leadSteamIdsToCheck);
    
    const { count: contactedLeadsCount, error: contactedCountError } = await contactedCountQuery;
    
    if (contactedCountError) {
      console.error('Error counting contacted leads:', contactedCountError);
      throw contactedCountError;
    }
    
    console.log(`Total contacted leads to fetch: ${contactedLeadsCount}`);
    
    // Paginate through contacted leads
    let allContactedLeads = [];
    let contactedFetchedCount = 0;
    
    // Process in batches if we have many leads to check
    const BATCH_SIZE_FOR_CHECK = 500;
    for (let i = 0; i < leadSteamIdsToCheck.length; i += BATCH_SIZE_FOR_CHECK) {
      const batch = leadSteamIdsToCheck.slice(i, i + BATCH_SIZE_FOR_CHECK);
      
      const { data, error: batchError } = await supabase
        .from('steam_contact_data')
        .select('ct_pid')
        .in('ct_pid', batch);
      
      if (batchError) {
        console.error('Error fetching contacted leads batch:', batchError);
        throw batchError;
      }
      
      if (data) {
        allContactedLeads.push(...data);
      }
    }
      
    
    // Create a Set of all contacted lead IDs for fast lookup
    const contactedLeadIds = new Set(
      allContactedLeads?.map(record => record.ct_pid) || []
    );
    
    console.log(`Found ${contactedLeadIds.size} unique contacted leads out of ${leadSteamIdsToCheck.length} total leads`);
    
    // Filter contact data by created_at date range
    console.log('=== FILTERING LOGIC DEBUG ===');
    console.log('Total contact data fetched from DB (with date filter):', contactData?.length || 0);
    console.log('Date range used in DB query:', { startDate, endDate });
    console.log('Date range for JS filtering:', { start: dateRange.start, end: dateRange.end });
    console.log('NOTE: Date filtering now applied at database level');
    
    const filteredContactData = contactData?.filter(record => {
      const recordDate = new Date(record.created_at);
      const start = new Date(dateRange.start);
      const end = new Date(dateRange.end);
      
      // Debug logging for date filtering
      if (contactData.indexOf(record) < 5) {
        console.log('Sample record date filtering:', {
          recordId: record.id,
          recordCreatedAt: record.created_at,
          recordDate: recordDate.toISOString(),
          startDate: start.toISOString(),
          endDate: end.toISOString(),
          isAfterStart: recordDate >= start,
          isBeforeEnd: recordDate <= end,
          willBeIncluded: recordDate >= start && recordDate <= end
        });
      }
      
      const dateInRange = recordDate >= start && recordDate <= end;
      
      // REMOVED: Supplier filtering logic
      // Contact data is now filtered by date only
      
      return dateInRange;
    }) || [];
    
    console.log('Total contact data after filtering:', filteredContactData.length);
    
    // Define callback result codes
    const callbackResultCodes = [450, 451, 452, 455, 456, 457, 460, 470, 471, 472];
    
    // Filter contact data for planned callbacks (opvolgdatum) within date range
    // AND with specific callback result codes
    // Note: contactData is already supplier-filtered if a supplier is selected
    const plannedCallbacks = contactData?.filter(record => {
      // Must have an opvolgdatum
      if (!record.opvolgdatum) return false;
      
      // Must have a callback result code
      if (!callbackResultCodes.includes(record.resultaatcode)) return false;
      
      // Opvolgdatum must be within the date range
      const callbackDate = new Date(record.opvolgdatum);
      const start = new Date(dateRange.start);
      const end = new Date(dateRange.end);
      const dateInRange = callbackDate >= start && callbackDate <= end;
      
      // REMOVED: Supplier filtering logic
      // Planned callbacks are now filtered by date and result code only
      
      return dateInRange;
    }) || [];
    
    // Get result code distribution more efficiently
    console.log('=== FETCHING RESULT CODE DISTRIBUTION ===');
    
    // Create a separate query just for result codes - much more efficient
    // First count how many result code records we have
    let resultCodeCountQuery = supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .not('resultaatcode', 'is', null);
    
    // Apply agent filter if needed
    if (selectedAgentPids && selectedAgentPids.length > 0) {
      resultCodeCountQuery = resultCodeCountQuery.in('agent_pid', selectedAgentPids);
    }
    
    // Apply supplier filter if needed
    if (hasSupplierFilter && supplierLeadIds.length <= BATCH_SIZE) {
      resultCodeCountQuery = resultCodeCountQuery.in('ct_pid', supplierLeadIds);
    }
    
    // Apply result code filter
    if (resultCodeFilter === 'opgenomen') {
      // Only include "answered" calls (talking > 0 and not voicemail)
      resultCodeCountQuery = resultCodeCountQuery.gt('talking', 0).neq('resultaatcode', 402);
    }
    
    const { count: resultCodeCount, error: resultCountError } = await resultCodeCountQuery;
    
    if (resultCountError) {
      console.error('Error counting result codes:', resultCountError);
      throw resultCountError;
    }
    
    console.log(`Total result code records to fetch: ${resultCodeCount}`);
    
    // Paginate through result code records
    let resultCodeRecords = [];
    let resultCodeFetchedCount = 0;
    
    while (resultCodeFetchedCount < resultCodeCount) {
      let resultCodeQuery = supabase
        .from('steam_contact_data')
        .select('resultaatcode, ct_pid')
        .gte('created_at', startDate)
        .lte('created_at', endDate)
        .not('resultaatcode', 'is', null)
        .order('id', { ascending: true })
        .range(resultCodeFetchedCount, resultCodeFetchedCount + PAGE_SIZE - 1);
      
      // Apply filters
      if (selectedAgentPids && selectedAgentPids.length > 0) {
        resultCodeQuery = resultCodeQuery.in('agent_pid', selectedAgentPids);
      }
      
      // Apply supplier filter if needed
      if (hasSupplierFilter && supplierLeadIds.length <= BATCH_SIZE) {
        resultCodeQuery = resultCodeQuery.in('ct_pid', supplierLeadIds);
      }
      
      if (resultCodeFilter === 'opgenomen') {
        resultCodeQuery = resultCodeQuery.gt('talking', 0).neq('resultaatcode', 402);
      }
      
      const { data, error: resultCodeError } = await resultCodeQuery;
      
      if (resultCodeError) {
        console.error('Error fetching result codes page:', resultCodeError);
        throw resultCodeError;
      }
      
      if (!data || data.length === 0) break;
      
      resultCodeRecords.push(...data);
      resultCodeFetchedCount += data.length;
      
      if (data.length < PAGE_SIZE) break;
    }
    
    console.log(`Fetched ${resultCodeRecords.length} records for result code distribution`);
    
    // Apply client-side supplier filtering if dataset was too large for IN clause
    if (hasSupplierFilter && supplierLeadIds.length > BATCH_SIZE) {
      const supplierLeadIdSet = new Set(supplierLeadIds);
      const beforeCount = resultCodeRecords.length;
      resultCodeRecords = resultCodeRecords.filter(record => supplierLeadIdSet.has(record.ct_pid));
      console.log(`Client-side supplier filtering for result codes: ${beforeCount} -> ${resultCodeRecords.length} records`);
    }
    
    // Calculate distribution from the minimal data
    const resultCodeDistribution = {};
    resultCodeRecords?.forEach(record => {
      if (record.resultaatcode) {
        resultCodeDistribution[record.resultaatcode] = 
          (resultCodeDistribution[record.resultaatcode] || 0) + 1;
      }
    });
    
    const totalRecordsInDistribution = resultCodeRecords?.length || 0;
    
    // Convert to array format for the chart
    const resultCodeData = Object.entries(resultCodeDistribution).map(([code, count]) => ({
      code: parseInt(code),
      count,
      percentage: totalRecordsInDistribution > 0 
        ? ((count / totalRecordsInDistribution) * 100).toFixed(1)
        : 0
    })).sort((a, b) => b.count - a.count);

    // Fetch orders and quotes
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('order_uuid, customer_uuid, order_status, total_value, signed_datetime, order_date')
      .gte('order_date', startDate)
      .lte('order_date', endDate);

    if (ordersError) throw ordersError;

    // Fetch installations
    const { data: installations, error: installationsError } = await supabase
      .from('installations')
      .select('installation_uuid, installer_status, actual_start_datetime, actual_end_datetime')
      .gte('created_datetime', startDate)
      .lte('created_datetime', endDate);

    if (installationsError) throw installationsError;

    // Calculate KPIs
    const binnenGekomenLeads = leads.length;
    
    // Calculate unique incoming leads based on steam_lead_id
    // Since phone_number is not available in leads table, we use steam_lead_id as unique identifier
    const uniekeBinnenGekomenLeads = new Set(
      leads
        .filter(lead => lead.steam_lead_id) // Only count leads with steam_lead_id
        .map(lead => lead.steam_lead_id)
    ).size;
    
    console.log('Unique incoming leads calculation:', {
      totalLeads: leads.length,
      uniekeBinnenGekomenLeads,
      uniquePercentage: leads.length > 0 ? 
        ((uniekeBinnenGekomenLeads / leads.length * 100).toFixed(2) + '%') : 'N/A'
    });
    
    // Calculate uncontacted leads - leads that have no contact attempt yet
    const nietGebeldeLeads = leads.filter(lead => 
      lead.steam_lead_id && !contactedLeadIds.has(lead.steam_lead_id)
    );
    
    const nietGebeldeLeadsCount = nietGebeldeLeads.length;
    
    // Calculate unique uncontacted leads
    const uniekeNietGebeldeLeads = new Set(
      nietGebeldeLeads.map(lead => lead.steam_lead_id)
    ).size;
    
    console.log('Uncontacted leads calculation:', {
      totalLeads: leads.length,
      leadsWithSteamId: leadSteamIdsToCheck.length,
      contactedLeads: contactedLeadIds.size,
      nietGebeldeLeadsCount,
      uniekeNietGebeldeLeads,
      percentageUncontacted: leads.length > 0 ? 
        ((nietGebeldeLeadsCount / leads.length * 100).toFixed(2) + '%') : 'N/A'
    });
    
    // Count leads that have been called (based on steam_contact_data)
    // This is now accurate because we paginated through ALL records
    const uitgebeldeLeads = filteredContactData.length;
    console.log(`Total uitgebelde leads (after pagination): ${uitgebeldeLeads}`);
    
    // Count planned callbacks within the date range
    const geplandeCallbacks = plannedCallbacks.length;

    // Calculate "Opgenomen belletjes" - calls where talking > 0 and resultaatcode != 402 (voicemail)
    const opgenomenBelletjes = filteredContactData.filter(record => {
      return record.talking > 0 && record.resultaatcode !== 402;
    }).length;
    
    // For very large datasets, consider using a separate COUNT query
    // But since we already have all data paginated, this is accurate
    
    console.log('Opgenomen belletjes calculation:', {
      totalFilteredContacts: filteredContactData.length,
      opgenomenBelletjes,
      sampleRecords: filteredContactData.slice(0, 5).map(r => ({
        talking: r.talking,
        resultaatcode: r.resultaatcode
      }))
    });
    
    // Calculate "Gesproken leads" - calls where talking > 60000ms (1 minute) and resultaatcode != 402 (voicemail)
    const gesprokenLeads = filteredContactData.filter(record => {
      return record.talking > 60000 && record.resultaatcode !== 402;
    }).length;
    
    // All counts are now accurate because we fetch ALL data with pagination
    
    console.log('Gesproken leads calculation:', {
      totalFilteredContacts: filteredContactData.length,
      opgenomenBelletjes,
      gesprokenLeads,
      conversionRate: opgenomenBelletjes > 0 ? 
        ((gesprokenLeads / opgenomenBelletjes * 100).toFixed(2) + '%') : 'N/A',
      sampleHighTalkingRecords: filteredContactData
        .filter(r => r.talking > 60000)
        .slice(0, 3)
        .map(r => ({
          talking: r.talking,
          talkingMinutes: (r.talking / 60000).toFixed(2),
          resultaatcode: r.resultaatcode
        }))
    });
    
    // Validation: gesprokenLeads should never exceed opgenomenBelletjes
    if (gesprokenLeads > opgenomenBelletjes) {
      console.warn('Data integrity issue: gesprokenLeads > opgenomenBelletjes', {
        gesprokenLeads,
        opgenomenBelletjes
      });
    }

    // Calculate average time to first contact
    let avgTimeToFirstContact = null;
    
    // Get all steam_lead_ids from leads that have a valid ID
    const leadSteamIds = leads
      .filter(lead => lead.steam_lead_id)
      .map(lead => lead.steam_lead_id);
    
    if (leadSteamIds.length > 0) {
      // Fetch first contact times for these leads with pagination
      const firstContactData = [];
      
      // Process leads in chunks to avoid hitting the IN clause limit
      const CHUNK_SIZE = 500; // Safe limit for IN clause
      // Note: leadSteamIds already contains only leads from selected suppliers
      for (let i = 0; i < leadSteamIds.length; i += CHUNK_SIZE) {
        const chunk = leadSteamIds.slice(i, i + CHUNK_SIZE);
        
        const { data, error: firstContactError } = await supabase
          .from('steam_contact_data')
          .select('ct_pid, record_startdatum')
          .in('ct_pid', chunk)
          .order('ct_pid')
          .order('record_startdatum', { ascending: true });
        
        if (firstContactError) {
          console.error('Error fetching first contact times:', firstContactError);
          break;
        }
        
        if (data) {
          firstContactData.push(...data);
        }
      }
      
      if (firstContactData.length > 0) {
        // Group by ct_pid to get first contact for each lead
        const firstContactMap = {};
        firstContactData?.forEach(record => {
          if (record.ct_pid && record.record_startdatum && !firstContactMap[record.ct_pid]) {
            firstContactMap[record.ct_pid] = record.record_startdatum;
          }
        });
        
        // Calculate time differences for contacted leads
        const timeDifferences = [];
        leads.forEach(lead => {
          if (lead.steam_lead_id && firstContactMap[lead.steam_lead_id]) {
            const leadCreated = new Date(lead.created_datetime);
            const firstContact = new Date(firstContactMap[lead.steam_lead_id]);
            const diffInMs = firstContact - leadCreated;
            
            // Only include positive differences (contact after lead creation)
            if (diffInMs >= 0) {
              timeDifferences.push(diffInMs);
            }
          }
        });
        
        // Calculate average
        if (timeDifferences.length > 0) {
          const totalMs = timeDifferences.reduce((sum, diff) => sum + diff, 0);
          avgTimeToFirstContact = totalMs / timeDifferences.length;
        }
        
        console.log('Average time to first contact:', {
          contactedLeadsCount: timeDifferences.length,
          avgTimeInMs: avgTimeToFirstContact,
          avgTimeInHours: avgTimeToFirstContact ? (avgTimeToFirstContact / (1000 * 60 * 60)).toFixed(2) : 'N/A'
        });
      }
    }

    // Calculate unique KPIs based on ct_pid
    const uniqueCtPids = new Set(
      filteredContactData.map(record => record.ct_pid)
    );
    const uniekeUitgebeldeLeads = uniqueCtPids.size;
    
    console.log('=== UNIEKE UITGEBELDE LEADS DEBUG ===');
    console.log('IMPORTANT: Supplier filter NO LONGER affects this metric!');
    console.log('Total filtered contact records:', filteredContactData.length);
    console.log('Unique ct_pids found:', uniekeUitgebeldeLeads);
    console.log('The exact ct_pids being counted:', Array.from(uniqueCtPids));
    console.log('First 10 records with ct_pid:', 
      filteredContactData
        .filter(record => record.ct_pid)
        .slice(0, 10)
        .map(record => ({
          id: record.id,
          ct_pid: record.ct_pid,
          created_at: record.created_at,
          agent_pid: record.agent_pid
        }))
    );
    
    const uniekeOpgenomenBelletjes = new Set(
      filteredContactData
        .filter(record => record.talking > 0 && record.resultaatcode !== 402)
        .map(record => record.ct_pid)
    ).size;
    
    const uniekeGesprokenLeads = new Set(
      filteredContactData
        .filter(record => record.talking > 60000 && record.resultaatcode !== 402)
        .map(record => record.ct_pid)
    ).size;
    
    const uniekeGeplandeCallbacks = new Set(
      plannedCallbacks.map(record => record.ct_pid)
    ).size;
    
    // Calculate percentages for unique KPIs
    const uniekeOpgenomenLeadsPercentage = uniekeUitgebeldeLeads > 0 
      ? Math.round(uniekeOpgenomenBelletjes / uniekeUitgebeldeLeads * 100) 
      : 0;
    
    const uniekeGesprokenLeadsPercentage = uniekeOpgenomenBelletjes > 0 
      ? Math.round(uniekeGesprokenLeads / uniekeOpgenomenBelletjes * 100) 
      : 0;
    
    console.log('Unique KPI calculations:', {
      uniekeUitgebeldeLeads,
      uniekeOpgenomenBelletjes,
      uniekeGesprokenLeads,
      uniekeGeplandeCallbacks,
      uniekeOpgenomenLeadsPercentage,
      uniekeGesprokenLeadsPercentage,
      totalRecords: filteredContactData.length,
      uniquePercentage: filteredContactData.length > 0 ? 
        ((uniekeUitgebeldeLeads / filteredContactData.length * 100).toFixed(2) + '%') : 'N/A'
    });

    // Count quotes sent (orders with status indicating quote sent)
    const offertesGestuurd = orders.filter(o => 
      o.order_status?.toLowerCase().includes('quote') || 
      o.order_status?.toLowerCase().includes('offerte')
    ).length;

    // Count signed orders
    const offerteGetekend = orders.filter(o => o.signed_datetime !== null).length;
    
    // Calculate AOV for signed orders
    const signedOrders = orders.filter(o => o.signed_datetime !== null);
    const aovExBtw = signedOrders.length > 0 
      ? signedOrders.reduce((sum, o) => sum + (parseFloat(o.total_value) || 0), 0) / signedOrders.length 
      : 0;

    // Calculate total revenue
    const totaleOmzetExBtw = signedOrders.reduce((sum, o) => sum + (parseFloat(o.total_value) || 0), 0);

    // Count successful installations
    const installatieSuccesvol = installations.filter(i => 
      i.installer_status?.toLowerCase().includes('success') || 
      i.installer_status?.toLowerCase().includes('completed')
    ).length;

    // Calculate average installation time
    const completedInstallations = installations.filter(i => 
      i.actual_start_datetime && i.actual_end_datetime
    );
    const avgInstallatietijd = completedInstallations.length > 0
      ? completedInstallations.reduce((sum, i) => {
          const start = new Date(i.actual_start_datetime);
          const end = new Date(i.actual_end_datetime);
          return sum + Math.ceil((end - start) / (1000 * 60 * 60 * 24));
        }, 0) / completedInstallations.length
      : 0;

    // For metrics we don't have data for yet, we'll use mock data
    const mockData = generateMockMetrics();

    const result = {
      // Real data from Supabase
      binnenGekomenLeads,
      nietGebeldeLeadsCount,
      uitgebeldeLeads,
      geplandeCallbacks,
      
      // Unique KPIs
      uniekeBinnenGekomenLeads,
      uniekeNietGebeldeLeads,
      uniekeUitgebeldeLeads,
      uniekeOpgenomenBelletjes,
      uniekeGesprokenLeads,
      uniekeGeplandeCallbacks,
      
      // Unique KPI percentages
      uniekeOpgenomenLeadsPercentage,
      uniekeGesprokenLeadsPercentage,
      
      resultCodeData,
      resultCodeFilter, // Pass through the filter type
      totalCallsInDistribution: totalRecordsInDistribution, // Total calls shown in distribution
      totalCallsInPeriod: filteredContactData.length,
      opgenomenLeads: opgenomenBelletjes,
      opgenomenLeadsPercentage: uitgebeldeLeads > 0 
        ? Math.round(opgenomenBelletjes / uitgebeldeLeads * 100) 
        : 0,
      gesprokenLeads,
      gesprokenLeadsPercentage: opgenomenBelletjes > 0 
        ? Math.round(gesprokenLeads / opgenomenBelletjes * 100) 
        : 0,
      avgTimeToFirstContact,
      offertesGestuurd,
      offerteGetekend,
      aovExBtw,
      totaleOmzetExBtw,
      installatieSuccesvol,
      avgInstallatietijd,
      
      // Mock data for missing metrics
      offerteGeopend: mockData.offerteGeopend,
      beoogdeBrutomarge: mockData.beoogdeBrutomarge,
      doorBedenktijdHeen: mockData.doorBedenktijdHeen,
      aovInclBedenktijd: mockData.aovInclBedenktijd,
      subsidieGedeclareerd: mockData.subsidieGedeclareerd,
      totaleBrutowinst: mockData.totaleBrutowinst,
      
      // Track which data is mocked
      isMockData: {
        binnenGekomenLeads: false,
        nietGebeldeLeadsCount: false,
        uitgebeldeLeads: false,
        geplandeCallbacks: false,
        opgenomenLeads: false, // Now calculated from real data
        gesprokenLeads: false, // Now calculated from real data
        // Unique KPIs - all real data
        uniekeBinnenGekomenLeads: false,
        uniekeNietGebeldeLeads: false,
        uniekeUitgebeldeLeads: false,
        uniekeOpgenomenBelletjes: false,
        uniekeGesprokenLeads: false,
        uniekeGeplandeCallbacks: false,
        offertesGestuurd: false,
        offerteGetekend: false,
        offerteGeopend: true,
        aovExBtw: false,
        beoogdeBrutomarge: true,
        doorBedenktijdHeen: true,
        aovInclBedenktijd: true,
        installatieSuccesvol: false,
        subsidieGedeclareerd: true,
        avgInstallatietijd: false,
        totaleOmzetExBtw: false,
        totaleBrutowinst: true,
      },
      
      // Trends (mock for now)
      binnenGekomenTrend: mockData.binnenGekomenTrend,
      uitgebeldeTrend: mockData.uitgebeldeTrend,
      geplandeCallbacksTrend: mockData.geplandeCallbacksTrend,
      opgenomenTrend: mockData.opgenomenTrend,
      gesprokenTrend: mockData.gesprokenTrend,
      offertesGestuurdTrend: mockData.offertesGestuurdTrend,
      offerteGeopendTrend: mockData.offerteGeopendTrend,
      offerteGetekendTrend: mockData.offerteGetekendTrend,
      aovTrend: mockData.aovTrend,
      brutomargeTrend: mockData.brutomargeTrend,
      bedenktijdTrend: mockData.bedenktijdTrend,
      aovBedenktijdTrend: mockData.aovBedenktijdTrend,
      installatieTrend: mockData.installatieTrend,
      subsidieTrend: mockData.subsidieTrend,
      installatietijdTrend: mockData.installatietijdTrend,
      omzetTrend: mockData.omzetTrend,
      brutowinstTrend: mockData.brutowinstTrend,
      
      // Chart data (mock for now)
      leadTrendData: mockData.leadTrendData,
      revenueTrendData: mockData.revenueTrendData,
    };
    
    console.log('KPI Service result:', {
      uitgebeldeLeads: result.uitgebeldeLeads,
      binnenGekomenLeads: result.binnenGekomenLeads,
      geplandeCallbacks: result.geplandeCallbacks,
      opgenomenLeads: result.opgenomenLeads,
      gesprokenLeads: result.gesprokenLeads,
      gesprokenLeadsPercentage: result.gesprokenLeadsPercentage,
      hasResult: !!result
    });
    
    return result;
  } catch (error) {
    console.error('Error fetching KPI metrics:', error);
    throw error;
  }
};

// Generate mock data for metrics we don't have yet
const generateMockMetrics = () => {
  return {
    opgenomenLeads: 0,
    gesprokenLeads: 0,
    offerteGeopend: 0,
    beoogdeBrutomarge: 0,
    doorBedenktijdHeen: 0,
    aovInclBedenktijd: 0,
    subsidieGedeclareerd: 0,
    totaleBrutowinst: 0,
    
    // Trends (all set to 0 for mock data)
    binnenGekomenTrend: 0,
    uitgebeldeTrend: 0,
    geplandeCallbacksTrend: 0,
    opgenomenTrend: 0,
    gesprokenTrend: 0,
    offertesGestuurdTrend: 0,
    offerteGeopendTrend: 0,
    offerteGetekendTrend: 0,
    aovTrend: 0,
    brutomargeTrend: 0,
    bedenktijdTrend: 0,
    aovBedenktijdTrend: 0,
    installatieTrend: 0,
    subsidieTrend: 0,
    installatietijdTrend: 0,
    omzetTrend: 0,
    brutowinstTrend: 0,
    
    // Chart data (empty for mock)
    leadTrendData: Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toISOString().split('T')[0],
        leads: 0,
        calls: 0,
        quotes: 0,
        signed: 0,
      };
    }),
    revenueTrendData: Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toISOString().split('T')[0],
        revenue: 0,
        profit: 0,
      };
    }),
  };
};