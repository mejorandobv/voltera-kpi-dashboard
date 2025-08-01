import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://dvxhqbzjokevcyeggxpr.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Helper function to format dates for SQL queries
export const formatDateForSQL = (date) => {
  // Return full ISO string for timestamp comparisons
  return new Date(date).toISOString();
};