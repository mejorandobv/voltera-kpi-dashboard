# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Voltera KPI is a React-based dashboard application for tracking energy product installations (solar panels, batteries, heat pumps). It uses Supabase as the backend and is built with Vite, React Query, and Tailwind CSS.

## Essential Commands

```bash
# Development
npm run dev        # Start Vite dev server on http://localhost:5173

# Code Quality
npm run lint       # Run ESLint

# Production
npm run build      # Build for production
npm run preview    # Preview production build locally
```

## Supabase Connection

- **Project ID**: dvxhqbzjokevcyeggxpr
- **Project URL**: https://dvxhqbzjokevcyeggxpr.supabase.co
- **Region**: eu-central-1
- **Database**: PostgreSQL 17.4.1

When setting up local development, create a `.env.local` file:
```
VITE_API_BASE_URL=https://dvxhqbzjokevcyeggxpr.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR2eGhxYnpqb2tldmN5ZWdneHByIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE5NzM5NzcsImV4cCI6MjA2NzU0OTk3N30.IOYw8YrYsuKXp5UNYEUWnJRc-QskHLfwhXQCHskEGnY
```

## Architecture Patterns

### API Layer
The application uses a centralized API client (`src/services/api.js`) with:
- Axios interceptors for automatic token injection
- 401 response handling with redirect to `/login`
- Base URL configuration via environment variables

### State Management
React Query is configured in `App.jsx` with:
- 60-second stale time
- Disabled refetch on window focus
- Custom hooks in `src/hooks/useApi.js` for CRUD operations

### Authentication Flow
- JWT tokens stored in localStorage
- Automatic token injection via Axios interceptor
- Unauthorized requests redirect to `/login`

## Database Schema Overview

Key tables in Supabase:
- **leads**: Potential customers with product interests
- **customers**: Qualified leads
- **orders**: Customer purchases
- **order_lines**: Individual order items
- **installations**: Installation tracking
- **lead_service_interactions**: Service touchpoint logging
- **status_log**: Audit trail for all status changes

## Development Workflow

1. When modifying API endpoints, update `src/services/api.js`
2. Create new API hooks in `src/hooks/useApi.js` following existing patterns
3. Use React Query for all server state management
4. Component structure: pages → components → hooks → services

## Common Issues

1. **Tailwind CSS v4**: Requires `@tailwindcss/postcss` package (already installed)
2. **No test framework**: Consider adding Vitest for testing
3. **TypeScript**: Project uses JavaScript; consider migration for type safety

## Important Notes

- This is a fresh project with basic setup completed
- No existing pages or components beyond the main App shell
- Authentication infrastructure is prepared but not fully implemented
- The project expects a backend API (not included in this repo)