import { google } from "googleapis";
import { loadSavedCredentials } from "../google.js";

// Get detailed mobile device information
export async function getMobileDevice(resourceId) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.mobiledevices.get({
      customerId: 'my_customer',
      resourceId: resourceId
    });

    const d = response.data;
    const details = [
      `Device ID: ${d.deviceId}`,
      `Model: ${d.model || 'Unknown'}`,
      `User: ${(d.email || []).join(', ') || 'Unknown'}`,
      `OS: ${d.os || 'Unknown'}`,
      `Type: ${d.type || 'Unknown'}`,
      `Status: ${d.status || 'Unknown'}`,
      `Last Sync: ${d.lastSyncTime || 'Never'}`,
      `Hardware ID: ${d.hardwareId || 'Not set'}`,
      `WiFi MAC Address: ${d.wifiMacAddress || 'Not set'}`,
      `Encryption: ${d.encryptionStatus || 'Unknown'}`
    ].join('\n');

    return { content: [{ type: "text", text: `Mobile Device Details:\n${details}` }] };
  } catch (error) {
    console.error('Error getting mobile device:', error);
    throw new Error(`Failed to get mobile device: ${error.message}`);
  }
}

// Approve a mobile device in MDM queue
export async function approveMobileDevice(resourceId) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.mobiledevices.action({
      customerId: 'my_customer',
      resourceId: resourceId,
      requestBody: {
        action: 'approve'
      }
    });

    return { content: [{ type: "text", text: `Successfully approved mobile device ID ${resourceId}.` }] };
  } catch (error) {
    console.error('Error approving mobile device:', error);
    throw new Error(`Failed to approve mobile device: ${error.message}`);
  }
}

// List all ChromeOS devices
export async function listChromeOSDevices() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.chromeosdevices.list({
      customerId: 'my_customer',
      maxResults: 100
    });

    const devices = response.data.chromeosdevices || [];
    if (devices.length === 0) {
      return { content: [{ type: "text", text: "No ChromeOS devices found." }] };
    }

    const list = devices.map(d => `Serial: ${d.serialNumber} (ID: ${d.deviceId}) - OS: ${d.osVersion || 'Unknown'} - Status: ${d.status || 'Unknown'} - Model: ${d.model || 'Unknown'}`).join('\n');
    return { content: [{ type: "text", text: `ChromeOS Devices:\n${list}` }] };
  } catch (error) {
    console.error('Error listing ChromeOS devices:', error);
    throw new Error(`Failed to list ChromeOS devices: ${error.message}`);
  }
}

// Deprovision/retire a ChromeOS device
export async function deprovisionChromeOSDevice(deviceId, deprovisionReason) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.chromeosdevices.action({
      customerId: 'my_customer',
      chromeosdeviceId: deviceId,
      requestBody: {
        action: 'deprovision',
        deprovisionReason: deprovisionReason
      }
    });

    return { content: [{ type: "text", text: `Successfully deprovisioned ChromeOS device ID ${deviceId} with reason: ${deprovisionReason}.` }] };
  } catch (error) {
    console.error('Error deprovisioning ChromeOS device:', error);
    throw new Error(`Failed to deprovision ChromeOS device: ${error.message}`);
  }
}

// List mobile devices in customer inventory
export async function listMobileDevices(query, maxResults = 100) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const params = {
      customerId: 'my_customer',
      maxResults: maxResults
    };
    if (query) {
      params.query = query;
    }

    const response = await service.mobiledevices.list(params);
    const devices = response.data.mobiledevices || [];
    if (devices.length === 0) {
      return { content: [{ type: "text", text: "No mobile devices found." }] };
    }

    const list = devices.map(d => {
      const emailList = (d.email || []).join(', ') || 'Unknown';
      return `Model: ${d.model || 'Unknown'} (ID: ${d.deviceId}, Resource ID: ${d.resourceId}) - User: ${emailList} - OS: ${d.os || 'Unknown'} - Status: ${d.status || 'Unknown'}`;
    }).join('\n');

    return { content: [{ type: "text", text: `Mobile Devices:\n${list}` }] };
  } catch (error) {
    console.error('Error listing mobile devices:', error);
    throw new Error(`Failed to list mobile devices: ${error.message}`);
  }
}

