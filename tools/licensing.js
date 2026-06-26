import { google } from "googleapis";
import { loadSavedCredentials } from "../google.js";

// List license assignments for a specific user
export async function listUserLicenses(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.licensing({ version: 'v1', auth });

    const response = await service.licenseAssignments.listForProduct({
      productId: 'Google-Apps',
      customerId: 'my_customer'
    });

    const items = response.data.items || [];
    const userLicenses = items.filter(item => item.userId?.toLowerCase() === userKey.toLowerCase());
    if (userLicenses.length === 0) {
      return { content: [{ type: "text", text: `No license assignments found for user ${userKey}.` }] };
    }

    const list = userLicenses.map(item => `Product: ${item.productId} - SKU: ${item.skuName || item.skuId} (ID: ${item.skuId})`).join('\n');
    return { content: [{ type: "text", text: `License Assignments for ${userKey}:\n${list}` }] };
  } catch (error) {
    console.error('Error listing user licenses:', error);
    throw new Error(`Failed to list user licenses: ${error.message}`);
  }
}

// Assign a licensing SKU to a user
export async function assignLicense(userKey, skuId) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.licensing({ version: 'v1', auth });

    const response = await service.licenseAssignments.insert({
      productId: 'Google-Apps',
      skuId: skuId,
      requestBody: {
        userId: userKey
      }
    });

    return { content: [{ type: "text", text: `Successfully assigned SKU ID ${skuId} to user ${userKey}.` }] };
  } catch (error) {
    console.error('Error assigning user license:', error);
    throw new Error(`Failed to assign user license: ${error.message}`);
  }
}

// Reclaim/remove a licensing SKU from a user
export async function reclaimLicense(userKey, skuId) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.licensing({ version: 'v1', auth });

    await service.licenseAssignments.delete({
      productId: 'Google-Apps',
      skuId: skuId,
      userId: userKey
    });

    return { content: [{ type: "text", text: `Successfully reclaimed SKU ID ${skuId} from user ${userKey}.` }] };
  } catch (error) {
    console.error('Error reclaiming user license:', error);
    throw new Error(`Failed to reclaim user license: ${error.message}`);
  }
}
