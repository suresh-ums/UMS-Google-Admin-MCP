import { google } from "googleapis";
import { loadSavedCredentials } from "../google.js";

// List all verified domains and domain aliases in the customer account
export async function listDomains() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.domains.list({
      customer: 'my_customer'
    });

    const domains = response.data.domains || [];
    if (domains.length === 0) {
      return { content: [{ type: "text", text: "No domains found." }] };
    }

    const list = domains.map(d => {
      const isPrimary = d.isPrimary ? " [PRIMARY]" : "";
      const isVerified = d.verified ? "Verified" : "Unverified";
      return `- ${d.domainName}${isPrimary} (${isVerified}, Creation time: ${d.creationTime ? new Date(parseInt(d.creationTime)).toISOString() : 'Unknown'})`;
    }).join('\n');

    return { content: [{ type: "text", text: `Domains:\n${list}` }] };
  } catch (error) {
    console.error('Error listing domains:', error);
    throw new Error(`Failed to list domains: ${error.message}`);
  }
}

// Get details of a specific domain
export async function getDomain(domainName) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.domains.get({
      customer: 'my_customer',
      domainName: domainName
    });

    const d = response.data;
    const details = [
      `Domain Name: ${d.domainName}`,
      `Primary: ${d.isPrimary || false}`,
      `Verified: ${d.verified || false}`,
      `Creation Time: ${d.creationTime ? new Date(parseInt(d.creationTime)).toISOString() : 'Unknown'}`,
      `Domain Aliases: ${(d.domainAliases || []).map(a => a.domainAliasName).join(', ') || 'None'}`
    ].join('\n');

    return { content: [{ type: "text", text: `Domain Details:\n${details}` }] };
  } catch (error) {
    console.error(`Error getting domain ${domainName}:`, error);
    throw new Error(`Failed to get domain ${domainName}: ${error.message}`);
  }
}

// Add a new secondary domain
export async function insertDomain(domainName) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.domains.insert({
      customer: 'my_customer',
      requestBody: {
        domainName: domainName
      }
    });

    return { content: [{ type: "text", text: `Successfully registered secondary domain: ${response.data.domainName}. Note: It must be verified in the Admin Console before use.` }] };
  } catch (error) {
    console.error(`Error inserting domain ${domainName}:`, error);
    throw new Error(`Failed to insert domain ${domainName}: ${error.message}`);
  }
}

// Remove a secondary domain
export async function deleteDomain(domainName) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.domains.delete({
      customer: 'my_customer',
      domainName: domainName
    });

    return { content: [{ type: "text", text: `Successfully deleted secondary domain: ${domainName}.` }] };
  } catch (error) {
    console.error(`Error deleting domain ${domainName}:`, error);
    throw new Error(`Failed to delete domain ${domainName}: ${error.message}`);
  }
}
