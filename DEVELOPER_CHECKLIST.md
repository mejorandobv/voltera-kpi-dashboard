# Developer Deployment Checklist

## Before Deployment
- [ ] Received the project zip file
- [ ] Received Supabase production credentials
- [ ] Have Node.js 18+ installed
- [ ] Have access to the target web server

## Setup Steps
- [ ] Extract the zip file
- [ ] Run `npm install` to install dependencies
- [ ] Create `.env.production` with production credentials
- [ ] Test locally with `npm run dev`
- [ ] Build production version with `npm run build`
- [ ] Test production build with `npm run preview`

## Deployment Steps
- [ ] Upload `dist/` folder contents to web server
- [ ] Configure server for client-side routing (SPA)
- [ ] Set up HTTPS/SSL certificate
- [ ] Configure domain/subdomain
- [ ] Add domain to Supabase allowed URLs

## Post-Deployment Verification
- [ ] Dashboard loads without errors
- [ ] Data is fetching from Supabase
- [ ] Date/time filters work correctly
- [ ] Agent and Supplier filters work
- [ ] All chart sections display data
- [ ] Auto-refresh is working (60-second intervals)
- [ ] Check browser console for any errors

## Performance Checks
- [ ] Page loads in under 3 seconds
- [ ] No memory leaks (monitor for 10+ minutes)
- [ ] Charts render smoothly
- [ ] Filters update without lag

## Security Verification
- [ ] Environment variables are not exposed
- [ ] HTTPS is enforced
- [ ] No sensitive data in browser console
- [ ] API requests use secure connections

## Troubleshooting Common Issues

### Blank Page
- Check browser console for errors
- Verify environment variables are set
- Ensure build completed successfully

### No Data Showing
- Verify Supabase credentials are correct
- Check network tab for API errors
- Ensure Supabase project is active
- Verify database has data

### CORS Errors
- Add your domain to Supabase allowed URLs
- Check API URL includes https://
- Verify no trailing slash in API URL

### Build Failures
- Delete node_modules and package-lock.json
- Run `npm install` again
- Check Node.js version (needs 18+)

## Support Information
- Dashboard queries data from multiple Supabase tables
- Uses React Query for caching (60-second stale time)
- Redux Persist maintains filter selections
- All times are displayed in local timezone