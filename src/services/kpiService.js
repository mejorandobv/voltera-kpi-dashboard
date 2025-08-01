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
    // Fetch all steam_contact_data to build agent mappings
    const { data: contactData, error } = await supabase
      .from('steam_contact_data')
      .select('agent_pid, opvolg_agent_pid, opvolg_agent');
    
    if (error) throw error;
    
    // Build agent mappings
    const agentMap = {};
    const followUpAgentMap = {};
    const agentCallCounts = {};
    
    contactData?.forEach(record => {
      // Count calls per agent_pid
      if (record.agent_pid) {
        agentCallCounts[record.agent_pid] = (agentCallCounts[record.agent_pid] || 0) + 1;
        
        // Map agent_pid to name when agent_pid equals opvolg_agent_pid
        if (record.agent_pid === record.opvolg_agent_pid && record.opvolg_agent) {
          agentMap[record.agent_pid] = record.opvolg_agent;
        }
      }
      
      // Track follow-up agents separately
      if (record.opvolg_agent_pid && record.opvolg_agent) {
        followUpAgentMap[record.opvolg_agent_pid] = record.opvolg_agent;
      }
    });
    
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

    // Fetch steam contact data for call tracking
    let contactDataQuery = supabase
      .from('steam_contact_data')
      .select('id, created_at, opvolgdatum, agent_pid, resultaatcode, talking, ct_pid');
    
    // Apply agent filter if specific agents are selected
    if (selectedAgentPids && selectedAgentPids.length > 0) {
      contactDataQuery = contactDataQuery.in('agent_pid', selectedAgentPids);
    }
    
    const { data: contactData, error: contactDataError } = await contactDataQuery;
    
    if (contactDataError) {
      console.error('Contact data error:', contactDataError);
      throw contactDataError;
    }
    
    console.log('Contact Data Query Results:', {
      totalRecords: contactData?.length || 0,
      sampleRecords: contactData?.slice(0, 3) || []
    });
    
    // Fetch ALL ct_pids from steam_contact_data to identify which leads have been contacted
    // NOTE: Supplier filter removed - this now gets ALL contacted leads regardless of supplier
    const leadSteamIdsInScope = leads.map(lead => lead.steam_lead_id).filter(id => id != null);
    
    let contactedLeadsQuery = supabase
      .from('steam_contact_data')
      .select('ct_pid')
      .not('ct_pid', 'is', null);
    
    // REMOVED: Supplier filtering for contacted leads
    // This now retrieves all contacted leads to properly calculate "Niet Gebelde leads"
    
    const { data: allContactedLeads, error: contactedLeadsError } = await contactedLeadsQuery;
    
    if (contactedLeadsError) {
      console.error('Error fetching contacted leads:', contactedLeadsError);
      throw contactedLeadsError;
    }
    
    // Create a Set of all contacted lead IDs for fast lookup
    const contactedLeadIds = new Set(
      allContactedLeads?.map(record => record.ct_pid) || []
    );
    
    // Filter contact data by created_at date range ONLY (supplier filter removed)
    console.log('=== FILTERING LOGIC DEBUG ===');
    console.log('Total contact data before filtering:', contactData?.length || 0);
    console.log('Date range filter:', { start: dateRange.start, end: dateRange.end });
    console.log('NOTE: Supplier filter NO LONGER applied to contact data');
    
    const filteredContactData = contactData?.filter(record => {
      const recordDate = new Date(record.created_at);
      const start = new Date(dateRange.start);
      const end = new Date(dateRange.end);
      const dateInRange = recordDate >= start && recordDate <= end;
      
      // REMOVED: Supplier filtering logic
      // Contact data is now filtered by date only
      
      return dateInRange;
    }) || [];
    
    console.log('Total contact data after filtering:', filteredContactData.length);
    
    // Define callback result codes
    const callbackResultCodes = [450, 451, 452, 455, 456, 457, 460, 470, 471, 472];
    
    // Filter contact data for planned callbacks (opvolgdatum) within date range
    // AND with specific callback result codes (supplier filter removed)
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
    
    // Apply result code filter for distribution
    let dataForDistribution = filteredContactData;
    
    if (resultCodeFilter === 'opgenomen') {
      // Only include "answered" calls (talking > 0 and not voicemail)
      dataForDistribution = filteredContactData.filter(record => 
        record.talking > 0 && record.resultaatcode !== 402
      );
    }
    
    // Calculate result code distribution for filtered data
    const resultCodeDistribution = {};
    dataForDistribution.forEach(record => {
      if (record.resultaatcode) {
        resultCodeDistribution[record.resultaatcode] = 
          (resultCodeDistribution[record.resultaatcode] || 0) + 1;
      }
    });
    
    // Convert to array format for the chart
    const resultCodeData = Object.entries(resultCodeDistribution).map(([code, count]) => ({
      code: parseInt(code),
      count,
      percentage: dataForDistribution.length > 0 
        ? ((count / dataForDistribution.length) * 100).toFixed(1)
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
    // NOTE: Only "Binnengekomen leads" and "Unieke Binnengekomen Leads" are affected by supplier filter
    // All other KPIs (Uitgebelde, Opgenomen, Gesproken, etc.) show data for ALL suppliers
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
      nietGebeldeLeadsCount,
      uniekeNietGebeldeLeads,
      percentageUncontacted: leads.length > 0 ? 
        ((nietGebeldeLeadsCount / leads.length * 100).toFixed(2) + '%') : 'N/A'
    });
    
    // Count leads that have been called (based on steam_contact_data)
    const uitgebeldeLeads = filteredContactData.length;
    
    // Count planned callbacks within the date range
    const geplandeCallbacks = plannedCallbacks.length;

    // Calculate "Opgenomen belletjes" - calls where talking > 0 and resultaatcode != 402 (voicemail)
    const opgenomenBelletjes = filteredContactData.filter(record => {
      return record.talking > 0 && record.resultaatcode !== 402;
    }).length;
    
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
      // Fetch first contact times for these leads
      const { data: firstContactData, error: firstContactError } = await supabase
        .from('steam_contact_data')
        .select('ct_pid, record_startdatum')
        .in('ct_pid', leadSteamIds)
        .order('ct_pid')
        .order('record_startdatum', { ascending: true });
      
      if (firstContactError) {
        console.error('Error fetching first contact times:', firstContactError);
      } else {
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
      totalCallsInDistribution: dataForDistribution.length, // Total calls shown in distribution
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