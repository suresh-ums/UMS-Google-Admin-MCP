import { google } from "googleapis";
import { loadSavedCredentials } from "../google.js";

// List all email aliases for a user
export async function listUserAliases(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.aliases.list({
      userKey: userKey
    });

    const aliases = response.data.aliases || [];
    if (aliases.length === 0) {
      return { content: [{ type: "text", text: `No aliases found for user ${userKey}.` }] };
    }

    const list = aliases.map(a => `- ${a.alias}`).join('\n');
    return { content: [{ type: "text", text: `Email Aliases for ${userKey}:\n${list}` }] };
  } catch (error) {
    console.error(`Error listing aliases for ${userKey}:`, error);
    throw new Error(`Failed to list aliases for ${userKey}: ${error.message}`);
  }
}

// Add a secondary email alias to a user
export async function addUserAlias(userKey, aliasEmail) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.aliases.insert({
      userKey: userKey,
      requestBody: {
        alias: aliasEmail
      }
    });

    return { content: [{ type: "text", text: `Successfully added email alias ${response.data.alias} to user ${userKey}.` }] };
  } catch (error) {
    console.error(`Error adding alias ${aliasEmail} to user ${userKey}:`, error);
    throw new Error(`Failed to add alias ${aliasEmail} to user ${userKey}: ${error.message}`);
  }
}

// Remove an email alias from a user
export async function removeUserAlias(userKey, aliasEmail) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.users.aliases.delete({
      userKey: userKey,
      alias: aliasEmail
    });

    return { content: [{ type: "text", text: `Successfully removed email alias ${aliasEmail} from user ${userKey}.` }] };
  } catch (error) {
    console.error(`Error removing alias ${aliasEmail} from user ${userKey}:`, error);
    throw new Error(`Failed to remove alias ${aliasEmail} from user ${userKey}: ${error.message}`);
  }
}
