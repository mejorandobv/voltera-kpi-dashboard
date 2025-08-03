# KPI Dashboard - Deployment Instructions

## Quick Start for Developer

This is a React-based KPI Dashboard built with Vite. Follow these steps to deploy it to your server.

### Prerequisites
- Node.js 18+ and npm
- A web server (Nginx, Apache, or any static hosting service)
- Access to Supabase credentials (provided separately)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment Variables
1. Copy `.env.example` to `.env.local` (for local testing) or `.env.production` (for production)
2. Update the Supabase credentials in the environment file:
```
VITE_API_BASE_URL=https://your-supabase-url.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

**IMPORTANT**: The current `.env.local` contains development credentials. DO NOT use these in production!

### Step 3: Build for Production
```bash
npm run build
```

This creates a `dist/` folder with optimized static files.

### Step 4: Deploy to Server

#### Option A: Static Web Server (Nginx/Apache)
1. Upload the contents of the `dist/` folder to your web server
2. Configure your server to serve the `index.html` for all routes (for client-side routing)

Example Nginx configuration:
```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

#### Option B: Node.js Server
You can use a simple static server like `serve`:
```bash
npm install -g serve
serve -s dist -p 3000
```

#### Option C: Cloud Hosting (Vercel, Netlify, etc.)
1. Connect your repository to the platform
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Add environment variables in the platform's settings

### Testing the Deployment
1. Local testing: `npm run preview` (serves the production build locally)
2. After deployment, verify:
   - The dashboard loads correctly
   - Data is fetching from Supabase
   - All filters and date ranges work

### Important Security Notes
1. **Environment Variables**: Never commit `.env.local` or any file with real credentials
2. **Supabase Keys**: The anon key is safe for frontend use, but keep the service key secret
3. **CORS**: Ensure your Supabase project allows requests from your domain

### Troubleshooting
- **Blank Page**: Check browser console for errors, usually missing environment variables
- **API Errors**: Verify Supabase URL and keys are correct
- **Build Errors**: Ensure Node.js version is 18+ and all dependencies are installed

### Technical Stack
- **Frontend**: React 19 with Vite
- **State Management**: Redux Toolkit with Redux Persist
- **Styling**: Tailwind CSS
- **Data Fetching**: React Query + Axios
- **Backend**: Supabase (PostgreSQL)
- **Charts**: Recharts

### Support Files Included
- `README.md` - Original project documentation
- `CLAUDE.md` - Development guidelines
- `.env.example` - Template for environment variables
- All source code in `src/` directory

### Contact
If you need the Supabase credentials or have questions about the deployment, please contact the project owner.