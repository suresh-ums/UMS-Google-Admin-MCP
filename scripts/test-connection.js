import { loadSavedCredentials } from '../google.js';
import { google } from 'googleapis';

async function testConnection() {
  console.log("Testing connection to Google Admin Directory API...");
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });
    
    console.log("Listing first 10 users using customer ID 'my_customer'...");
    
    const usersResponse = await service.users.list({
      customer: 'my_customer',
      maxResults: 10,
      orderBy: 'email'
    });
    
    const users = usersResponse.data.users;
    if (!users || users.length === 0) {
      console.log("No users found for this Workspace account.");
    } else {
      console.log(`\nFound ${users.length} user(s):`);
      users.forEach(u => {
        console.log(`- ${u.primaryEmail} (${u.name?.fullName || 'Unknown'})`);
      });
    }
    console.log("\nConnection test passed successfully!");
  } catch (error) {
    console.error("\nConnection test failed!");
    console.error(error);
  }
}

testConnection();
