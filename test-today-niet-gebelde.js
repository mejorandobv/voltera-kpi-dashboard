import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testTodayNietGebelde() {
  console.log('=== TESTING TODAY\'S NIET GEBELDE LEADS ===\n');

  // Today's date range (Aug 1, 2025)
  const startDate = '2025-07-31T22:00:00.000Z';
  const endDate = '2025-08-01T21:59:59.999Z';

  try {
    // Step 1: Get leads for today
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('lead_uuid, steam_lead_id, supplier_id, created_datetime')
      .gte('created_datetime', startDate)
      .lte('created_datetime', endDate);

    if (leadsError) throw leadsError;

    const leadSteamIdsToCheck = leads
      .filter(lead => lead.steam_lead_id)
      .map(lead => lead.steam_lead_id);

    console.log(`Leads created today (Aug 1): ${leads.length}`);
    console.log(`Leads with steam_lead_id: ${leadSteamIdsToCheck.length}`);

    // Step 2: Check which of these have EVER been contacted
    const { data: contactedData, error: contactedError } = await supabase
      .from('steam_contact_data')
      .select('ct_pid')
      .in('ct_pid', leadSteamIdsToCheck);

    if (contactedError) throw contactedError;

    const contactedLeadIds = new Set(contactedData.map(c => c.ct_pid));
    
    console.log(`\nContacted leads (ever): ${contactedLeadIds.size}`);

    // Step 3: Calculate niet gebelde
    const nietGebeldeLeads = leads.filter(lead => 
      lead.steam_lead_id && !contactedLeadIds.has(lead.steam_lead_id)
    );

    console.log(`Niet gebelde leads: ${nietGebeldeLeads.length}`);

    // Step 4: Show breakdown by supplier
    const supplierBreakdown = {};
    nietGebeldeLeads.forEach(lead => {
      const supplier = lead.supplier_id || 'Unknown';
      supplierBreakdown[supplier] = (supplierBreakdown[supplier] || 0) + 1;
    });

    console.log('\nBreakdown by supplier:');
    Object.entries(supplierBreakdown).forEach(([supplier, count]) => {
      console.log(`- ${supplier}: ${count}`);
    });

    // Step 5: Show some examples
    if (nietGebeldeLeads.length > 0) {
      console.log('\nFirst 5 niet gebelde leads:');
      nietGebeldeLeads.slice(0, 5).forEach(lead => {
        const time = new Date(lead.created_datetime).toLocaleTimeString();
        console.log(`- Steam ID: ${lead.steam_lead_id}, Created at: ${time}, Supplier: ${lead.supplier_id}`);
      });
    }

  } catch (error) {
    console.error('Error:', error);
  }

  process.exit(0);
}

testTodayNietGebelde();