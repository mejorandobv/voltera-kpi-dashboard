import { supabase } from './services/supabase.js';

async function testConnection() {
  console.log('Testing Supabase connection...');
  
  try {
    // Test 1: Basic connection
    console.log('\n1. Testing basic connection...');
    const { data: test, error: testError } = await supabase
      .from('steam_contact_data')
      .select('count()', { count: 'exact', head: true });
    
    if (testError) {
      console.error('Connection error:', testError);
    } else {
      console.log('✓ Connection successful');
    }
    
    // Test 2: Count total records
    console.log('\n2. Counting total records...');
    const { count, error: countError } = await supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.error('Count error:', countError);
    } else {
      console.log(`✓ Total records in steam_contact_data: ${count}`);
    }
    
    // Test 3: Get recent records
    console.log('\n3. Fetching recent records...');
    const today = new Date();
    const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    
    const { data: recentData, error: recentError } = await supabase
      .from('steam_contact_data')
      .select('id, created_at, agent_pid, ct_pid, resultaatcode')
      .gte('created_at', lastWeek.toISOString())
      .order('created_at', { ascending: false })
      .limit(5);
    
    if (recentError) {
      console.error('Recent data error:', recentError);
    } else {
      console.log(`✓ Recent records (last 7 days): ${recentData?.length || 0}`);
      if (recentData && recentData.length > 0) {
        console.log('Sample record:', recentData[0]);
      }
    }
    
    // Test 4: Check for data in current month
    console.log('\n4. Checking current month data...');
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    const { count: monthCount, error: monthError } = await supabase
      .from('steam_contact_data')
      .select('*', { count: 'exact', head: true })
      .gte('created_at', startOfMonth.toISOString());
    
    if (monthError) {
      console.error('Month data error:', monthError);
    } else {
      console.log(`✓ Records this month: ${monthCount}`);
    }
    
    // Test 5: Check unique agents
    console.log('\n5. Checking unique agents...');
    const { data: agents, error: agentError } = await supabase
      .from('steam_contact_data')
      .select('agent_pid')
      .not('agent_pid', 'is', null)
      .order('agent_pid');
    
    if (agentError) {
      console.error('Agent data error:', agentError);
    } else {
      const uniqueAgents = [...new Set(agents?.map(a => a.agent_pid) || [])];
      console.log(`✓ Unique agents found: ${uniqueAgents.length}`);
      console.log('Agent PIDs:', uniqueAgents.slice(0, 10).join(', '), '...');
    }
    
  } catch (error) {
    console.error('Unexpected error:', error);
  }
}

testConnection();