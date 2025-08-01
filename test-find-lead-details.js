import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

const supabase = createClient(supabaseUrl, supabaseKey);

async function findLeadDetails() {
  console.log('=== SEARCHING FOR LEAD DETAIL FIELDS ===\n');

  try {
    // Check leads table columns
    const { data: sampleLead, error: leadError } = await supabase
      .from('leads')
      .select('*')
      .limit(1);

    if (!leadError && sampleLead.length > 0) {
      console.log('Leads table columns:');
      console.log(Object.keys(sampleLead[0]).join(', '));
      console.log('\nSample lead data:');
      console.log(JSON.stringify(sampleLead[0], null, 2));
    }

    // Check if steam_contact_data has name/phone info
    console.log('\n=== Checking steam_contact_data ===');
    const { data: sampleContact, error: contactError } = await supabase
      .from('steam_contact_data')
      .select('*')
      .limit(1);

    if (!contactError && sampleContact.length > 0) {
      console.log('steam_contact_data columns:');
      console.log(Object.keys(sampleContact[0]).join(', '));
    }

    // Check if there's customer data
    console.log('\n=== Checking customers table ===');
    const { data: sampleCustomer, error: customerError } = await supabase
      .from('customers')
      .select('*')
      .limit(1);

    if (!customerError && sampleCustomer?.length > 0) {
      console.log('Customers table exists with columns:');
      console.log(Object.keys(sampleCustomer[0]).join(', '));
    } else if (customerError) {
      console.log('Customers table error:', customerError.message);
    }

  } catch (error) {
    console.error('Error:', error);
  }

  process.exit(0);
}

findLeadDetails();