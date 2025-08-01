import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testAllTime() {
  console.log('=== TESTING ALL TIME NIET GEBELDE ===\n');

  try {
    // Get ALL leads ever
    const { data: allLeads, error: leadsError } = await supabase
      .from('leads')
      .select('lead_uuid, steam_lead_id, supplier_id, created_datetime')
      .not('steam_lead_id', 'is', null)
      .order('created_datetime', { ascending: false })
      .limit(500); // Just check recent 500

    if (leadsError) throw leadsError;

    const leadSteamIds = allLeads.map(lead => lead.steam_lead_id);
    console.log(`Total leads to check: ${leadSteamIds.length}`);

    // Check which have been contacted
    const { data: contactedData, error: contactedError } = await supabase
      .from('steam_contact_data')
      .select('ct_pid')
      .in('ct_pid', leadSteamIds);

    if (contactedError) throw contactedError;

    const contactedSet = new Set(contactedData.map(c => c.ct_pid));
    const notContacted = allLeads.filter(lead => 
      !contactedSet.has(lead.steam_lead_id)
    );

    console.log(`Contacted: ${contactedSet.size}`);
    console.log(`NOT contacted: ${notContacted.length}`);

    if (notContacted.length > 0) {
      console.log('\nFirst 10 leads that have NEVER been contacted:');
      notContacted.slice(0, 10).forEach(lead => {
        const date = new Date(lead.created_datetime);
        console.log(`- Steam ID: ${lead.steam_lead_id}, Created: ${date.toISOString().split('T')[0]}, Supplier: ${lead.supplier_id}`);
      });
    }

  } catch (error) {
    console.error('Error:', error);
  }

  process.exit(0);
}

testAllTime();