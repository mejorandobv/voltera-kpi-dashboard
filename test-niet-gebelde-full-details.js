import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function getNietGebeldeFullDetails() {
  console.log('=== 43 NIET GEBELDE LEADS DETAILS (TODAY - AUG 1) ===\n');

  // Today's date range (Aug 1, 2025)
  const startDate = '2025-07-31T22:00:00.000Z';
  const endDate = '2025-08-01T21:59:59.999Z';

  try {
    // Step 1: Get leads for today with all details
    const { data: leads, error: leadsError } = await supabase
      .from('leads')
      .select('*')
      .gte('created_datetime', startDate)
      .lte('created_datetime', endDate)
      .order('created_datetime', { ascending: true });

    if (leadsError) throw leadsError;

    // Get leads with steam_lead_id
    const leadsWithSteamId = leads.filter(lead => lead.steam_lead_id);
    const leadSteamIds = leadsWithSteamId.map(lead => lead.steam_lead_id);

    console.log(`Total leads today: ${leads.length}`);
    console.log(`Leads with steam_lead_id: ${leadsWithSteamId.length}`);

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

    console.log(`Niet gebelde leads: ${nietGebeldeLeads.length}\n`);

    // Step 4: Display full details
    console.log('Last Name | Steam ID (ct_pid) | Phone Number | Date Created');
    console.log('----------|-------------------|--------------|-------------');
    
    nietGebeldeLeads.forEach(lead => {
      const lastName = lead.last_name || 'N/A';
      const phoneNumber = lead.phone_primary || 'N/A';
      const dateCreated = new Date(lead.created_datetime).toLocaleString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      
      // Format output with proper spacing
      const lastNameDisplay = lastName.length > 9 ? lastName.substring(0, 8) + '.' : lastName;
      const steamIdDisplay = String(lead.steam_lead_id);
      const phoneDisplay = phoneNumber;
      
      console.log(`${lastNameDisplay.padEnd(9)} | ${steamIdDisplay.padEnd(17)} | ${phoneDisplay.padEnd(12)} | ${dateCreated}`);
    });

    // Step 5: Group by supplier
    console.log('\n=== BREAKDOWN BY SUPPLIER ===');
    const bySupplier = {};
    nietGebeldeLeads.forEach(lead => {
      const supplier = lead.supplier_id || 'Unknown';
      if (!bySupplier[supplier]) bySupplier[supplier] = 0;
      bySupplier[supplier]++;
    });

    Object.entries(bySupplier).forEach(([supplier, count]) => {
      console.log(`${supplier}: ${count} leads`);
    });

    // Step 6: CSV format for easy copy
    console.log('\n=== CSV FORMAT (for easy copy) ===');
    console.log('Last Name,Steam ID,Phone Number,Date Created,Supplier');
    nietGebeldeLeads.forEach(lead => {
      const lastName = lead.last_name || 'N/A';
      const phoneNumber = lead.phone_primary || 'N/A';
      const dateCreated = new Date(lead.created_datetime).toISOString();
      const supplier = lead.supplier_id || 'Unknown';
      
      console.log(`${lastName},${lead.steam_lead_id},${phoneNumber},${dateCreated},${supplier}`);
    });

  } catch (error) {
    console.error('Error:', error);
  }

  process.exit(0);
}

getNietGebeldeFullDetails();