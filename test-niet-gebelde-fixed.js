import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testFixedCalculation() {
  console.log('=== TESTING FIXED NIET GEBELDE CALCULATION ===\n');

  const startDate = '2025-07-30T22:00:00.000Z';
  const endDate = '2025-07-31T21:59:59.999Z';

  try {
    // Step 1: Get leads for July 31
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('lead_uuid, steam_lead_id, supplier_id')
      .gte('created_datetime', startDate)
      .lte('created_datetime', endDate);

    if (leadsError) throw leadsError;

    const leadSteamIdsToCheck = leads
      .filter(lead => lead.steam_lead_id)
      .map(lead => lead.steam_lead_id);

    console.log(`Leads created on July 31: ${leads.length}`);
    console.log(`Leads with steam_lead_id: ${leadSteamIdsToCheck.length}`);

    // Step 2: Check which of these have EVER been contacted (any date)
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

    // Step 4: Show details
    if (nietGebeldeLeads.length > 0) {
      console.log('\nLeads that have NEVER been contacted:');
      nietGebeldeLeads.forEach(lead => {
        console.log(`- Lead UUID: ${lead.lead_uuid}, Steam ID: ${lead.steam_lead_id}, Supplier: ${lead.supplier_id}`);
      });
    } else {
      console.log('\nAll leads created on July 31 have been contacted at least once!');
    }

    // Step 5: Verify by checking a specific lead
    if (leadSteamIdsToCheck.length > 0) {
      const sampleId = leadSteamIdsToCheck[0];
      const { data: sampleContacts, error: sampleError } = await supabase
        .from('steam_contact_data')
        .select('ct_pid, created_at')
        .eq('ct_pid', sampleId)
        .order('created_at', { ascending: true });

      if (!sampleError && sampleContacts.length > 0) {
        console.log(`\nExample - Lead ${sampleId} contact history:`);
        sampleContacts.forEach(contact => {
          console.log(`- Contacted on: ${new Date(contact.created_at).toISOString()}`);
        });
      }
    }

  } catch (error) {
    console.error('Error:', error);
  }

  process.exit(0);
}

testFixedCalculation();