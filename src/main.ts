#!/usr/bin/env node

/**
 * Simple ORCID Data Fetcher
 * Fetches public ORCID data and saves to JSON file
 */

import fs from 'fs/promises';

const ORCID_ID = process.env.ORCID_ID || process.argv[2] || '0000-0002-1795-8624';
const BASE_URL = 'https://pub.orcid.org/v3.0';
const OUTPUT_FILE = './orcid-data.json';
const REQUEST_DELAY = 200; // ms delay between requests

function delay(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchWorkDetails(putCode: number) {
  await delay(REQUEST_DELAY);

  const response = await fetch(`${BASE_URL}/${ORCID_ID}/work/${putCode}`, {
    headers: { 'Accept': 'application/json' }
  });

  if (!response.ok) {
    console.warn(`Failed to fetch work details for put-code ${putCode}`);
    return null;
  }

  return await response.json();
}

async function fetchORCIDData() {
  console.log(`Fetching ORCID data for ${ORCID_ID}...`);

  try {
    const response = await fetch(`${BASE_URL}/${ORCID_ID}`, {
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();

    // Fetch detailed work information
    if (data['activities-summary']?.works?.group) {
      console.log('Fetching detailed publication data...');

      for (const group of data['activities-summary'].works.group) {
        for (const workSummary of group['work-summary']) {
          const putCode = workSummary['put-code'];
          console.log(`Fetching details for work ${putCode}...`);
          const details = await fetchWorkDetails(putCode);

          if (details) {
            // Replace summary with full details
            Object.assign(workSummary, { _full_details: details });
          }
        }
      }
    }

    // Add fetch timestamp
    data._fetched_at = new Date().toISOString();

    await fs.writeFile(OUTPUT_FILE, JSON.stringify(data, null, 2));

    console.log(`✅ ORCID data saved to ${OUTPUT_FILE}`);

  } catch (error) {
    console.error('❌ Error fetching ORCID data:', error);
    process.exit(1);
  }
}

// Show usage if help requested
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
Usage: 
  npm run fetch-orcid [ORCID_ID]
  
Environment variables:
  ORCID_ID=0000-0002-1795-8624 npm run fetch-orcid
  
Examples:
  npm run fetch-orcid 0000-0002-1795-8624
  ORCID_ID=0000-0001-2345-6789 npm run fetch-orcid
  `);
  process.exit(0);
}

fetchORCIDData();