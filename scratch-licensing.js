import { loadSavedCredentials } from './google.js';
import { google } from 'googleapis';

async function testLicensing() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.licensing({ version: 'v1', auth });

    console.log("Listing licenses for product 'Google-Apps'...");
    const res = await service.licenseAssignments.listForProduct({
      productId: 'Google-Apps',
      customerId: 'my_customer'
    });

    const items = res.data.items || [];
    console.log(`Total assignments retrieved: ${items.length}`);
    
    const userKey = 'suresh@demo.umstechlabs.com';
    const userLicenses = items.filter(item => item.userId.toLowerCase() === userKey.toLowerCase());
    console.log(`Licenses for ${userKey}:`, userLicenses);

  } catch (err) {
    console.error("Error:", err.message);
  }
}

testLicensing();
