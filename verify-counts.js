import { createClient } from '@supabase/supabase-js';

// Use the values directly from CLAUDE.md
const supabaseUrl = 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function verifyDatabaseCounts() {
  console.log('=== VERIFYING DATABASE COUNTS ===\n');

  try {
    // 1. Total count of all records in steam_contact_data
    const { count: totalCount, error: totalError } = await supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true });

    if (totalError) throw totalError;
    console.log(`1. Total records in steam_contact_data: ${totalCount}`);

    // 2. Count for specific date (July 31, 2025)
    const startDate = '2025-07-30T22:00:00.000Z';
    const endDate = '2025-07-31T21:59:59.999Z';
    
    const { count: july31Count, error: july31Error } = await supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startDate)
      .lte('created_at', endDate);

    if (july31Error) throw july31Error;
    console.log(`2. Records for July 31, 2025: ${july31Count}`);

    // 3. Count unique ct_pids for July 31
    const { data: july31CtPids, error: ctPidError } = await supabase
      .from('steam_contact_data')
      .select('ct_pid')
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .not('ct_pid', 'is', null);

    if (ctPidError) throw ctPidError;
    const uniqueCtPids = new Set(july31CtPids.map(r => r.ct_pid));
    console.log(`3. Unique ct_pids for July 31: ${uniqueCtPids.size} (from ${july31CtPids.length} records)`);

    // 4. Test pagination - fetch with limit and check if we get more
    const { data: limitedData, error: limitError } = await supabase
      .from('steam_contact_data')
      .select('id')
      .limit(1000);

    if (limitError) throw limitError;
    console.log(`\n4. Default query limit test: ${limitedData.length} records returned`);

    // 5. Count records where talking > 0 and resultaatcode != 402 for July 31
    const { count: opgenomenCount, error: opgenomenError } = await supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .gt('talking', 0)
      .neq('resultaatcode', 402);

    if (opgenomenError) throw opgenomenError;
    console.log(`5. Opgenomen belletjes for July 31: ${opgenomenCount}`);

    // 6. Count records where talking > 60000 and resultaatcode != 402 for July 31
    const { count: gesprokenCount, error: gesprokenError } = await supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startDate)
      .lte('created_at', endDate)
      .gt('talking', 60000)
      .neq('resultaatcode', 402);

    if (gesprokenError) throw gesprokenError;
    console.log(`6. Gesproken leads for July 31: ${gesprokenCount}`);

    // 7. Check leads table for July 31
    const { count: leadsCount, error: leadsError } = await supabase
      .from('leads')
      .select('*', { count: 'exact', head: true })
      .gte('created_datetime', startDate)
      .lte('created_datetime', endDate);

    if (leadsError) throw leadsError;
    console.log(`\n7. Leads created on July 31: ${leadsCount}`);

    console.log('\n=== VERIFICATION COMPLETE ===');
    console.log('\nDashboard should show:');
    console.log(`- Uitgebelde leads (July 31): ${july31Count}`);
    console.log(`- Unieke Uitgebelde Leads (July 31): ${uniqueCtPids.size}`);
    console.log(`- Opgenomen belletjes (July 31): ${opgenomenCount}`);
    console.log(`- Gesproken leads (July 31): ${gesprokenCount}`);
    console.log(`- Binnengekomen leads (July 31): ${leadsCount}`);

  } catch (error) {
    console.error('Error:', error);
  }

  process.exit(0);
}

verifyDatabaseCounts();