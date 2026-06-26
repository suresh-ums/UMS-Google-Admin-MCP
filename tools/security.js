import { google } from "googleapis";
import { loadSavedCredentials } from "../google.js";

// List backup verification codes for a user
export async function listBackupVerificationCodes(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.verificationCodes.list({ userKey });
    const codes = response.data.items || [];
    if (codes.length === 0) {
      return { content: [{ type: "text", text: `No backup verification codes found for user ${userKey}.` }] };
    }

    const formatted = codes.map(c => `Code: ${c.verificationCode} - Used: ${c.verificationCodeUsed || false}`).join('\n');
    return { content: [{ type: "text", text: `Backup verification codes for ${userKey}:\n${formatted}` }] };
  } catch (error) {
    console.error('Error listing verification codes:', error);
    throw new Error(`Failed to list backup verification codes: ${error.message}`);
  }
}

// Generate new backup verification codes for a user
export async function generateBackupVerificationCodes(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.verificationCodes.generate({ userKey });
    return { content: [{ type: "text", text: `Successfully generated new backup verification codes for ${userKey}.` }] };
  } catch (error) {
    console.error('Error generating verification codes:', error);
    throw new Error(`Failed to generate backup verification codes: ${error.message}`);
  }
}

// Invalidate backup verification codes for a user
export async function invalidateBackupVerificationCodes(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.verificationCodes.invalidate({ userKey });
    return { content: [{ type: "text", text: `Successfully invalidated all backup verification codes for ${userKey}.` }] };
  } catch (error) {
    console.error('Error invalidating verification codes:', error);
    throw new Error(`Failed to invalidate backup verification codes: ${error.message}`);
  }
}

// List user's OAuth tokens
export async function listUserOAuthTokens(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.tokens.list({ userKey });
    const tokens = response.data.items || [];
    if (tokens.length === 0) {
      return { content: [{ type: "text", text: `No OAuth tokens found for user ${userKey}.` }] };
    }

    const formatted = tokens.map(t => `App: ${t.displayText || 'Unknown'} - Client ID: ${t.clientId}\nScopes:\n${(t.scopes || []).join(', ')}`).join('\n\n');
    return { content: [{ type: "text", text: `OAuth tokens for ${userKey}:\n\n${formatted}` }] };
  } catch (error) {
    console.error('Error listing OAuth tokens:', error);
    throw new Error(`Failed to list OAuth tokens: ${error.message}`);
  }
}

// Revoke a specific OAuth token for a user
export async function revokeUserOAuthToken(userKey, clientId) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.tokens.delete({ userKey, clientId });
    return { content: [{ type: "text", text: `Successfully revoked OAuth token with Client ID ${clientId} for ${userKey}.` }] };
  } catch (error) {
    console.error('Error revoking OAuth token:', error);
    throw new Error(`Failed to revoke OAuth token: ${error.message}`);
  }
}

// List admin roles in the customer account
export async function listAdminRoles() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.roles.list({ customer: 'my_customer' });
    const roles = response.data.items || [];
    if (roles.length === 0) {
      return { content: [{ type: "text", text: "No administrator roles found." }] };
    }

    const formatted = roles.map(r => `Role Name: ${r.roleName} (ID: ${r.roleId})\nDescription: ${r.roleDescription || 'None'}`).join('\n\n');
    return { content: [{ type: "text", text: `Administrator Roles:\n\n${formatted}` }] };
  } catch (error) {
    console.error('Error listing admin roles:', error);
    throw new Error(`Failed to list admin roles: ${error.message}`);
  }
}

// Assign admin role to a user
export async function assignAdminRole(userKey, roleId, scopeType = 'SYSTEM') {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.roleAssignments.insert({
      customer: 'my_customer',
      requestBody: {
        assignedTo: userKey,
        roleId: roleId,
        scopeType: scopeType
      }
    });

    const assignment = response.data;
    return { content: [{ type: "text", text: `Successfully assigned role ID ${roleId} to ${userKey}. Assignment ID: ${assignment.roleAssignmentId}` }] };
  } catch (error) {
    console.error('Error assigning admin role:', error);
    throw new Error(`Failed to assign admin role: ${error.message}`);
  }
}

// Remove an admin role assignment
export async function removeAdminRoleAssignment(roleAssignmentId) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.roleAssignments.delete({
      customer: 'my_customer',
      roleAssignmentId: roleAssignmentId
    });

    return { content: [{ type: "text", text: `Successfully removed admin role assignment ID ${roleAssignmentId}.` }] };
  } catch (error) {
    console.error('Error removing admin role assignment:', error);
    throw new Error(`Failed to remove admin role assignment: ${error.message}`);
  }
}

// List all administrative role assignments for a user
export async function listUserRoleAssignments(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.roleAssignments.list({
      customer: 'my_customer',
      userKey: userKey
    });

    const assignments = response.data.items || [];
    if (assignments.length === 0) {
      return { content: [{ type: "text", text: `No role assignments found for user ${userKey}.` }] };
    }

    const list = assignments.map(a => `- Assignment ID: ${a.roleAssignmentId} | Role ID: ${a.roleId} | Scope: ${a.scopeType}`).join('\n');
    return { content: [{ type: "text", text: `Role Assignments for ${userKey}:\n${list}` }] };
  } catch (error) {
    console.error(`Error listing role assignments for ${userKey}:`, error);
    throw new Error(`Failed to list role assignments for ${userKey}: ${error.message}`);
  }
}

// Create a custom administrative role
export async function createAdminRole(roleName, description, privileges) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const parsedPrivileges = typeof privileges === 'string' ? JSON.parse(privileges) : privileges;

    const response = await service.roles.insert({
      customer: 'my_customer',
      requestBody: {
        roleName: roleName,
        roleDescription: description,
        rolePrivileges: parsedPrivileges
      }
    });

    return { content: [{ type: "text", text: `Custom administrative role "${response.data.roleName}" created successfully (ID: ${response.data.roleId}).` }] };
  } catch (error) {
    console.error('Error creating admin role:', error);
    throw new Error(`Failed to create admin role: ${error.message}`);
  }
}

// Delete a custom administrative role
export async function deleteAdminRole(roleId) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.roles.delete({
      customer: 'my_customer',
      roleId: roleId
    });

    return { content: [{ type: "text", text: `Successfully deleted custom admin role ID ${roleId}.` }] };
  } catch (error) {
    console.error(`Error deleting custom admin role ID ${roleId}:`, error);
    throw new Error(`Failed to delete custom admin role ID ${roleId}: ${error.message}`);
  }
}

