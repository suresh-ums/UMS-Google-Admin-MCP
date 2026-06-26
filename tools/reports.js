import { google } from "googleapis";
import { loadSavedCredentials } from "../google.js";

// Retrieve Admin Console audit logs
export async function getAdminAuditLogs(maxResults = 100) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'reports_v1', auth });

    const response = await service.activities.list({
      userKey: 'all',
      applicationName: 'admin',
      maxResults: maxResults
    });

    const items = response.data.items || [];
    if (items.length === 0) {
      return { content: [{ type: "text", text: "No admin audit logs found." }] };
    }

    const logs = items.map(item => {
      const time = item.id.time;
      const email = item.actor.email;
      const eventName = item.events?.[0]?.name || 'Unknown Action';
      return `[${time}] ${email} performed: ${eventName}`;
    }).join('\n');

    return { content: [{ type: "text", text: `Admin Console Audit Logs:\n${logs}` }] };
  } catch (error) {
    console.error('Error getting admin audit logs:', error);
    throw new Error(`Failed to get admin audit logs: ${error.message}`);
  }
}

// Retrieve login activity logs for a specific user
export async function getUserLoginActivities(userKey, maxResults = 100) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'reports_v1', auth });

    const response = await service.activities.list({
      userKey: userKey,
      applicationName: 'login',
      maxResults: maxResults
    });

    const items = response.data.items || [];
    if (items.length === 0) {
      return { content: [{ type: "text", text: `No login activities found for user ${userKey}.` }] };
    }

    const logs = items.map(item => {
      const time = item.id.time;
      const event = item.events?.[0];
      const loginStatus = event?.parameters?.find(p => p.name === 'login_failure_type')?.value || 'SUCCESS';
      const ip = item.ipAddress || 'Unknown IP';
      return `[${time}] Login attempt from IP: ${ip} - Status: ${loginStatus}`;
    }).join('\n');

    return { content: [{ type: "text", text: `Login Activities for ${userKey}:\n${logs}` }] };
  } catch (error) {
    console.error('Error getting login activities:', error);
    throw new Error(`Failed to get login activities: ${error.message}`);
  }
}

// Retrieve Drive activities (view, edit, delete, etc.) for a specific user
export async function getUserDriveActivities(userKey, maxResults = 100) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'reports_v1', auth });

    const response = await service.activities.list({
      userKey: userKey,
      applicationName: 'drive',
      maxResults: maxResults
    });

    const items = response.data.items || [];
    if (items.length === 0) {
      return { content: [{ type: "text", text: `No Drive activities found for user ${userKey}.` }] };
    }

    const logs = items.map(item => {
      const time = item.id.time;
      const event = item.events?.[0];
      const docTitle = event?.parameters?.find(p => p.name === 'doc_title')?.value || 'Untitled';
      const eventName = event?.name || 'view';
      return `[${time}] Drive event: "${eventName}" on document "${docTitle}"`;
    }).join('\n');

    return { content: [{ type: "text", text: `Drive Activities for ${userKey}:\n${logs}` }] };
  } catch (error) {
    console.error('Error getting Drive activities:', error);
    throw new Error(`Failed to get Drive activities: ${error.message}`);
  }
}

// Get customer domain-wide usage reports
export async function getCustomerUsageReport(date, parameters) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'reports_v1', auth });

    const params = {
      date: date
    };
    if (parameters) {
      params.parameters = parameters;
    }

    const response = await service.customerUsageReports.get(params);
    const usage = response.data.usageReports || [];
    if (usage.length === 0) {
      return { content: [{ type: "text", text: `No customer usage report found for date ${date}.` }] };
    }

    const formatted = JSON.stringify(usage, null, 2);
    return { content: [{ type: "text", text: `Domain Customer Usage Report (${date}):\n${formatted}` }] };
  } catch (error) {
    console.error('Error getting customer usage report:', error);
    throw new Error(`Failed to get customer usage report: ${error.message}`);
  }
}

// Get individual user usage reports
export async function getUserUsageReport(userKey, date, parameters) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'reports_v1', auth });

    const params = {
      userKey: userKey,
      date: date
    };
    if (parameters) {
      params.parameters = parameters;
    }

    const response = await service.userUsageReport.get(params);
    const usage = response.data.usageReports || [];
    if (usage.length === 0) {
      return { content: [{ type: "text", text: `No user usage report found for user ${userKey} on date ${date}.` }] };
    }

    const formatted = JSON.stringify(usage, null, 2);
    return { content: [{ type: "text", text: `User Usage Report for ${userKey} (${date}):\n${formatted}` }] };
  } catch (error) {
    console.error('Error getting user usage report:', error);
    throw new Error(`Failed to get user usage report: ${error.message}`);
  }
}

