import { useState } from 'react';
import { supabase, formatDateForSQL } from '../services/supabase';

export default function Debug() {
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runTests = async () => {
    setLoading(true);
    setError(null);
    const testResults = {};

    try {
      // Test 1: Basic connection
      console.log('Running Test 1: Basic connection...');
      const { count: totalCount, error: countError } = await supabase
        .from('steam_contact_data')
        .select('*', { count: 'exact', head: true });
      
      testResults.totalRecords = countError ? `Error: ${countError.message}` : totalCount;

      // Test 2: Recent records
      console.log('Running Test 2: Recent records...');
      const today = new Date();
      const lastWeek = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      
      const { data: recentData, error: recentError } = await supabase
        .from('steam_contact_data')
        .select('id, created_at, agent_pid, ct_pid, resultaatcode, talking')
        .gte('created_at', formatDateForSQL(lastWeek))
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (recentError) {
        testResults.recentRecords = `Error: ${recentError.message}`;
      } else {
        testResults.recentRecords = recentData;
        testResults.recentCount = recentData?.length || 0;
      }

      // Test 3: Check today's data
      console.log('Running Test 3: Today\'s data...');
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      
      const { count: todayCount, error: todayError } = await supabase
        .from('steam_contact_data')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', formatDateForSQL(todayStart));
      
      testResults.todayCount = todayError ? `Error: ${todayError.message}` : todayCount;

      // Test 4: Check unique agents
      console.log('Running Test 4: Unique agents...');
      const { data: agents, error: agentError } = await supabase
        .from('steam_contact_data')
        .select('agent_pid, opvolg_agent')
        .not('agent_pid', 'is', null)
        .limit(100);
      
      if (agentError) {
        testResults.agents = `Error: ${agentError.message}`;
      } else {
        const uniqueAgents = [...new Set(agents?.map(a => a.agent_pid) || [])];
        testResults.uniqueAgentCount = uniqueAgents.length;
        testResults.sampleAgents = agents?.slice(0, 5) || [];
      }

      // Test 5: Check calls with talking time
      console.log('Running Test 5: Calls with talking time...');
      const { data: callsWithTalking, error: talkingError } = await supabase
        .from('steam_contact_data')
        .select('id, talking, resultaatcode, created_at')
        .gt('talking', 0)
        .order('created_at', { ascending: false })
        .limit(10);
      
      if (talkingError) {
        testResults.callsWithTalking = `Error: ${talkingError.message}`;
      } else {
        testResults.callsWithTalking = callsWithTalking?.map(call => ({
          ...call,
          talkingMinutes: (call.talking / 60000).toFixed(2)
        }));
      }

      // Test 6: Check leads table
      console.log('Running Test 6: Leads table...');
      const { count: leadsCount, error: leadsError } = await supabase
        .from('leads')
        .select('*', { count: 'exact', head: true })
        .gte('created_datetime', formatDateForSQL(lastWeek));
      
      testResults.leadsCount = leadsError ? `Error: ${leadsError.message}` : leadsCount;

      setResults(testResults);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-6">Database Connection Debug</h1>
        
        <button
          onClick={runTests}
          disabled={loading}
          className="mb-6 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? 'Running Tests...' : 'Run Connection Tests'}
        </button>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md">
            <p className="text-red-800">Error: {error}</p>
          </div>
        )}

        {Object.keys(results).length > 0 && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg shadow">
              <h2 className="text-lg font-semibold mb-4">Test Results</h2>
              
              <div className="space-y-4">
                <div>
                  <h3 className="font-medium">Total Records in steam_contact_data:</h3>
                  <p className="text-2xl font-bold text-blue-600">{results.totalRecords}</p>
                </div>

                <div>
                  <h3 className="font-medium">Records Today:</h3>
                  <p className="text-2xl font-bold text-green-600">{results.todayCount}</p>
                </div>

                <div>
                  <h3 className="font-medium">Recent Records (Last 7 days):</h3>
                  <p className="text-lg font-bold text-purple-600">{results.recentCount} records found</p>
                  {results.recentRecords && (
                    <pre className="mt-2 p-4 bg-gray-100 rounded overflow-x-auto text-xs">
                      {JSON.stringify(results.recentRecords, null, 2)}
                    </pre>
                  )}
                </div>

                <div>
                  <h3 className="font-medium">Unique Agents:</h3>
                  <p className="text-lg font-bold text-indigo-600">{results.uniqueAgentCount} agents</p>
                  {results.sampleAgents && (
                    <pre className="mt-2 p-4 bg-gray-100 rounded overflow-x-auto text-xs">
                      {JSON.stringify(results.sampleAgents, null, 2)}
                    </pre>
                  )}
                </div>

                <div>
                  <h3 className="font-medium">Calls with Talking Time:</h3>
                  {results.callsWithTalking && (
                    <pre className="mt-2 p-4 bg-gray-100 rounded overflow-x-auto text-xs">
                      {JSON.stringify(results.callsWithTalking, null, 2)}
                    </pre>
                  )}
                </div>

                <div>
                  <h3 className="font-medium">Leads in last 7 days:</h3>
                  <p className="text-2xl font-bold text-orange-600">{results.leadsCount}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}