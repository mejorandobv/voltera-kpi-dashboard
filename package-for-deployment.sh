#!/bin/bash

# Script to package the KPI Dashboard for deployment
# This creates a zip file with all necessary files, excluding node_modules and other unnecessary files

echo "Creating deployment package for KPI Dashboard..."

# Create a timestamp for the filename
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="kpi-dashboard-deployment-${TIMESTAMP}.zip"

# Create the zip file, excluding unnecessary files
zip -r "$FILENAME" . \
    -x "node_modules/*" \
    -x ".git/*" \
    -x "*.log" \
    -x ".DS_Store" \
    -x "dist/*" \
    -x "*.zip" \
    -x "package-for-deployment.sh"

echo "✅ Deployment package created: $FILENAME"
echo ""
echo "This package includes:"
echo "- All source code files"
echo "- Configuration files"
echo "- Documentation"
echo "- Environment variable template"
echo ""
echo "Send this file to your developer along with:"
echo "1. The Supabase credentials (URL and anon key)"
echo "2. Any specific deployment requirements"
echo ""
echo "File size: $(du -h "$FILENAME" | cut -f1)"