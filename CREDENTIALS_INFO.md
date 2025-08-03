# Important: Supabase Credentials

## Current Development Credentials (DO NOT USE IN PRODUCTION)
These are currently in `.env.local`:
- **Supabase URL**: https://dvxhqbzjokevcyeggxpr.supabase.co
- **Supabase Anon Key**: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY

## For Production Deployment

You need to provide your developer with:

1. **Production Supabase Project Details**:
   - Supabase Project URL
   - Supabase Anon Key (safe for frontend)
   - Database region (current: eu-central-1)

2. **Required Database Tables**:
   The following tables must exist in your Supabase project:
   - `leads` - Lead tracking
   - `steam_contact_data` - Call/contact information  
   - `orders` - Order and quote data
   - `order_lines` - Individual order items
   - `installations` - Installation tracking
   - `customers` - Customer information
   - `lead_service_interactions` - Service interactions
   - `status_log` - Status change history

3. **Security Considerations**:
   - The anon key is safe to use in frontend applications
   - Never share or use the service_role key in frontend code
   - Set up Row Level Security (RLS) policies in Supabase
   - Configure allowed domains in Supabase authentication settings

## How to Get Production Credentials

1. Log in to your Supabase dashboard
2. Select your production project
3. Go to Settings → API
4. Copy the "URL" and "anon public" key
5. Share these with your developer securely

## Environment Variable Format

Your developer needs to create a `.env.production` file:
```
VITE_API_BASE_URL=your-production-supabase-url
VITE_SUPABASE_ANON_KEY=your-production-anon-key
```