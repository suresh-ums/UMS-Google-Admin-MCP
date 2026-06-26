import { google } from "googleapis";
import { loadSavedCredentials } from "../google.js";

// List custom schemas
export async function listCustomSchemas() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.schemas.list({ customerId: 'my_customer' });
    const schemas = response.data.schemas || [];
    if (schemas.length === 0) {
      return { content: [{ type: "text", text: "No custom schemas found." }] };
    }

    const formatted = JSON.stringify(schemas, null, 2);
    return { content: [{ type: "text", text: `Custom Schemas:\n${formatted}` }] };
  } catch (error) {
    console.error('Error listing custom schemas:', error);
    throw new Error(`Failed to list custom schemas: ${error.message}`);
  }
}

// Create a custom schema
export async function createCustomSchema(schemaName, fields) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const parsedFields = typeof fields === 'string' ? JSON.parse(fields) : fields;

    const response = await service.schemas.insert({
      customerId: 'my_customer',
      requestBody: {
        schemaName: schemaName,
        fields: parsedFields
      }
    });

    return { content: [{ type: "text", text: `Custom schema "${schemaName}" created successfully.\nDetails:\n${JSON.stringify(response.data, null, 2)}` }] };
  } catch (error) {
    console.error('Error creating custom schema:', error);
    throw new Error(`Failed to create custom schema: ${error.message}`);
  }
}

// Update custom fields on a user
export async function updateCustomFields(userKey, customFields) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const parsedFields = typeof customFields === 'string' ? JSON.parse(customFields) : customFields;

    const response = await service.users.patch({
      userKey: userKey,
      requestBody: {
        customSchemas: parsedFields
      }
    });

    return { content: [{ type: "text", text: `Successfully updated custom fields for user ${userKey}.\nUpdated customSchemas:\n${JSON.stringify(response.data.customSchemas, null, 2)}` }] };
  } catch (error) {
    console.error('Error updating custom fields:', error);
    throw new Error(`Failed to update custom fields: ${error.message}`);
  }
}

// List resource calendars
export async function listResourceCalendars() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.resources.calendars.list({ customer: 'my_customer' });
    const items = response.data.items || [];
    if (items.length === 0) {
      return { content: [{ type: "text", text: "No resource calendars found." }] };
    }

    const list = items.map(c => `Name: ${c.resourceName} (ID: ${c.resourceId}) - Type: ${c.resourceType || 'None'} - Email: ${c.resourceEmail}`).join('\n');
    return { content: [{ type: "text", text: `Resource Calendars:\n${list}` }] };
  } catch (error) {
    console.error('Error listing resource calendars:', error);
    throw new Error(`Failed to list resource calendars: ${error.message}`);
  }
}

// Create a resource calendar (e.g. conference room)
export async function createResourceCalendar(resourceId, resourceName, resourceType) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.resources.calendars.insert({
      customer: 'my_customer',
      requestBody: {
        resourceId: resourceId,
        resourceName: resourceName,
        resourceType: resourceType
      }
    });

    return { content: [{ type: "text", text: `Resource calendar "${resourceName}" created successfully. Email: ${response.data.resourceEmail}` }] };
  } catch (error) {
    console.error('Error creating resource calendar:', error);
    throw new Error(`Failed to create resource calendar: ${error.message}`);
  }
}

// List office buildings
export async function listBuildings() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.resources.buildings.list({ customer: 'my_customer' });
    const buildings = response.data.buildings || [];
    if (buildings.length === 0) {
      return { content: [{ type: "text", text: "No office buildings found." }] };
    }

    const list = buildings.map(b => `- ID: ${b.buildingId} | Name: ${b.buildingName}${b.description ? ' (' + b.description + ')' : ''}`).join('\n');
    return { content: [{ type: "text", text: `Office Buildings:\n${list}` }] };
  } catch (error) {
    console.error('Error listing buildings:', error);
    throw new Error(`Failed to list buildings: ${error.message}`);
  }
}

// Create an office building
export async function createBuilding(buildingId, buildingName, description, floorNames) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const requestBody = {
      buildingId,
      buildingName,
      description
    };
    if (floorNames) {
      requestBody.floorNames = typeof floorNames === 'string' ? JSON.parse(floorNames) : floorNames;
    }

    const response = await service.resources.buildings.insert({
      customer: 'my_customer',
      requestBody
    });

    return { content: [{ type: "text", text: `Office building "${response.data.buildingName}" (ID: ${response.data.buildingId}) registered successfully.` }] };
  } catch (error) {
    console.error('Error creating building:', error);
    throw new Error(`Failed to create building: ${error.message}`);
  }
}

// List room/resource features
export async function listFeatures() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.resources.features.list({ customer: 'my_customer' });
    const features = response.data.features || [];
    if (features.length === 0) {
      return { content: [{ type: "text", text: "No room features found." }] };
    }

    const list = features.map(f => `- Feature: ${f.name}`).join('\n');
    return { content: [{ type: "text", text: `Room/Resource Features:\n${list}` }] };
  } catch (error) {
    console.error('Error listing features:', error);
    throw new Error(`Failed to list features: ${error.message}`);
  }
}

// Create a resource feature
export async function createFeature(name) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.resources.features.insert({
      customer: 'my_customer',
      requestBody: {
        name: name
      }
    });

    return { content: [{ type: "text", text: `Resource feature "${response.data.name}" registered successfully.` }] };
  } catch (error) {
    console.error('Error creating feature:', error);
    throw new Error(`Failed to create feature: ${error.message}`);
  }
}

