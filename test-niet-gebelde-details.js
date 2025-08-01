import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function getNietGebeldeDetails() {
  console.log('=== NIET GEBELDE LEADS DETAILS (TODAY) ===\n');

  // Today's date range (Aug 1, 2025)
  const startDate = '2025-07-31T22:00:00.000Z';
  const endDate = '2025-08-01T21:59:59.999Z';

  try {
    // Step 1: Get leads for today with full details
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('*')
      .gte('created_datetime', startDate)
      .lte('created_datetime', endDate)
      .order('created_datetime', { ascending: true });

    if (leadsError) throw leadsError;

    // Get steam leads with IDs
    const leadsWithSteamId = leads.filter(lead => lead.steam_lead_id);
    const leadSteamIds = leadsWithSteamId.map(lead => lead.steam_lead_id);

    // Step 2: Check which have been contacted
    const { data: contactedData, error: contactedError } = await supabase
      .from('steam_contact_data')
      .select('ct_pid')
      .in('ct_pid', leadSteamIds);

    if (contactedError) throw contactedError;

    const contactedSet = new Set(contactedData.map(c => c.ct_pid));

    // Step 3: Get niet gebelde leads
    const nietGebeldeLeads = leadsWithSteamId.filter(lead => 
      !contactedSet.has(lead.steam_lead_id)
    );

    console.log(`Total niet gebelde leads: ${nietGebeldeLeads.length}\n`);

    // Step 4: Get steam_leads data for additional info
    const steamLeadIds = nietGebeldeLeads.map(l => l.steam_lead_id);
    
    const { data: steamLeadsData, error: steamError } = await supabase
      .from('steam_leads')
      .select('id, last_name, phone_number')
      .in('id', steamLeadIds);

    if (steamError) throw steamError;

    // Create lookup map
    const steamLeadsMap = {};
    steamLeadsData.forEach(sl => {
      steamLeadsMap[sl.id] = sl;
    });

    // Step 5: Display details
    console.log('Last Name | Steam ID (ct_pid) | Phone Number | Date Created');
    console.log('----------|-------------------|--------------|-------------');
    
    nietGebeldeLeads.forEach(lead => {
      const steamLead = steamLeadsMap[lead.steam_lead_id] || {};
      const lastName = steamLead.last_name || 'N/A';
      const phoneNumber = steamLead.phone_number || 'N/A';
      const dateCreated = new Date(lead.created_datetime).toLocaleString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      console.log(`${lastName.padEnd(9)} | ${String(lead.steam_lead_id).padEnd(17)} | ${phoneNumber.padEnd(12)} | ${dateCreated}`);
    });

    // Group by supplier
    console.log('\n=== BREAKDOWN BY SUPPLIER ===');
    const bySupplier = {};
    nietGebeldeLeads.forEach(lead => {
      const supplier = lead.supplier_id || 'Unknown';
      if (!bySupplier[supplier]) bySupplier[supplier] = [];
      bySupplier[supplier].push(lead);
    });

    Object.entries(bySupplier).forEach(([supplier, leads]) => {
      console.log(`\n${supplier}: ${leads.length} leads`);
    });

  } catch (error) {
    console.error('Error:', error);
  }

  process.exit(0);
}

getNietGebeldeDetails();