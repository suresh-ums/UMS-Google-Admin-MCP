import { google } from "googleapis";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Google Admin SDK configuration
const SCOPES = [
  'https://www.googleapis.com/auth/admin.directory.user',
  'https://www.googleapis.com/auth/admin.directory.group',
  'https://www.googleapis.com/auth/admin.directory.group.member',
  'https://www.googleapis.com/auth/admin.directory.domain.readonly',
  'https://www.googleapis.com/auth/admin.directory.device.mobile',
  'https://www.googleapis.com/auth/admin.datatransfer',
  'https://www.googleapis.com/auth/apps.licensing',
  'https://www.googleapis.com/auth/ediscovery',
  'https://www.googleapis.com/auth/admin.directory.orgunit',
  'https://www.googleapis.com/auth/cloud-identity.policies'
];

// Authentication helper function
export async function loadSavedCredentials() {
  try {
    const tokenJson = process.env.GOOGLE_TOKEN_JSON;
    if (tokenJson) {
      const decodedToken = Buffer.from(tokenJson, 'base64').toString('utf-8');
      const credentials = JSON.parse(decodedToken);
      return google.auth.fromJSON(credentials);
    }

    // Fallback to local token.json resolved relative to this module
    const tokenPath = path.join(__dirname, 'token.json');
    const content = await fs.readFile(tokenPath, 'utf8');
    const credentials = JSON.parse(content);
    return google.auth.fromJSON(credentials);
  } catch (err) {
    console.error('Error loading token:', err);
    throw new Error('Failed to load authentication token. Please ensure GOOGLE_TOKEN_JSON is set or local token.json exists and is valid.');
  }
}

// Helper function to generate secure password
export function generateSecurePassword() {
  const length = 12;
  const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let password = "";

  password += charset.match(/[A-Z]/)[0];
  password += charset.match(/[a-z]/)[0];
  password += charset.match(/[0-9]/)[0];
  password += charset.match(/[!@#$%^&*]/)[0];

  for (let i = password.length; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    password += charset[randomIndex];
  }

  return password.split('').sort(() => Math.random() - 0.5).join('');
}

// List users function
export async function listUsers(domain, query, maxResults = 10) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const params = {
      domain: domain,
      maxResults: maxResults,
      orderBy: 'email',
    };
    if (query) {
      params.query = query;
    }

    const response = await service.users.list(params);

    const users = response.data.users;
    if (!users || users.length === 0) {
      return {
        content: [{
          type: "text",
          text: "No users found."
        }]
      };
    }

    const userList = users.map(user => `${user.primaryEmail} (${user.name?.fullName || 'Unknown'})${user.isAdmin ? ' [ADMIN]' : ''}`).join('\n');
    return {
      content: [{
        type: "text",
        text: `Users:\n${userList}`
      }]
    };
  } catch (error) {
    console.error('Error listing users:', error);
    throw new Error(`Failed to list users: ${error.message}`);
  }
}

// Create user function
export async function addUser(primaryEmail, firstName, lastName) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const password = generateSecurePassword();

    const response = await service.users.insert({
      requestBody: {
        primaryEmail: primaryEmail,
        password: password,
        name: {
          givenName: firstName,
          familyName: lastName,
          fullName: `${firstName} ${lastName}`,
        },
        changePasswordAtNextLogin: true,
      },
    });

    const user = response.data;
    return {
      content: [{
        type: "text",
        text: `User created successfully:\nEmail: ${user.primaryEmail}\nName: ${user.name.fullName}\nInitial Password: ${password}\n\nNote: User must change password on first login.`
      }]
    };
  } catch (error) {
    console.error('Error creating user:', error);
    throw new Error(`Failed to create user: ${error.message}`);
  }
}

// Suspend user function
export async function suspendUser(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.update({
      userKey: userKey,
      requestBody: {
        suspended: true
      }
    });

    const user = response.data;
    return {
      content: [{
        type: "text",
        text: `User suspended successfully:\nEmail: ${user.primaryEmail}\nName: ${user.name.fullName}`
      }]
    };
  } catch (error) {
    console.error('Error suspending user:', error);
    throw new Error(`Failed to suspend user: ${error.message}`);
  }
}

// Unsuspend user function
export async function unsuspendUser(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.update({
      userKey: userKey,
      requestBody: {
        suspended: false
      }
    });

    const user = response.data;
    return {
      content: [{
        type: "text",
        text: `User unsuspended successfully:\nEmail: ${user.primaryEmail}\nName: ${user.name.fullName}`
      }]
    };
  } catch (error) {
    console.error('Error unsuspending user:', error);
    throw new Error(`Failed to unsuspend user: ${error.message}`);
  }
}

// Get user function
export async function getUser(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.get({
      userKey: userKey,
    });

    const user = response.data;
    const details = [
      `Email: ${user.primaryEmail}`,
      `Name: ${user.name?.fullName || 'Unknown'}`,
      `ID: ${user.id}`,
      `Admin: ${user.isAdmin || false}`,
      `Suspended: ${user.suspended || false}`,
      `Last Login: ${user.lastLoginTime || 'Never'}`,
      `Created: ${user.creationTime}`,
      `Org Unit: ${user.orgUnitPath || 'Default'}`,
      `Aliases: ${(user.aliases || []).join(', ') || 'None'}`,
      `2FA Enabled: ${user.isEnrolledIn2Sv || false}`,
      `2FA Enforcement: ${user.isEnforcedIn2Sv || false}`,
      `IP Whitelisted: ${user.ipWhitelisted || false}`,
      `Recovery Email: ${user.recoveryEmail || 'Not set'}`,
      `Recovery Phone: ${user.recoveryPhone || 'Not set'}`,
      `Suspension Reason: ${user.suspensionReason || 'Not specified'}`,
      `Relations: ${(user.relations || []).map(r => `${r.type}: ${r.value}`).join(', ') || 'None'}`
    ].join('\n');

    return {
      content: [{
        type: "text",
        text: `User Details:\n${details}`
      }]
    };
  } catch (error) {
    console.error('Error getting user:', error);
    throw new Error(`Failed to get user: ${error.message}`);
  }
}

// Update user properties function
export async function updateUser(userKey, updateData) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const requestBody = {};
    if (updateData.givenName || updateData.familyName) {
      requestBody.name = {};
      if (updateData.givenName) requestBody.name.givenName = updateData.givenName;
      if (updateData.familyName) requestBody.name.familyName = updateData.familyName;
    }
    if (updateData.orgUnitPath !== undefined) requestBody.orgUnitPath = updateData.orgUnitPath;
    if (updateData.changePasswordAtNextLogin !== undefined) requestBody.changePasswordAtNextLogin = updateData.changePasswordAtNextLogin;
    if (updateData.password !== undefined) requestBody.password = updateData.password;
    if (updateData.suspended !== undefined) requestBody.suspended = updateData.suspended;

    const response = await service.users.patch({
      userKey: userKey,
      requestBody: requestBody,
    });

    const user = response.data;
    return {
      content: [{
        type: "text",
        text: `User updated successfully:\nEmail: ${user.primaryEmail}\nName: ${user.name?.fullName || 'Unknown'}\nOrg Unit: ${user.orgUnitPath}`
      }]
    };
  } catch (error) {
    console.error('Error updating user:', error);
    throw new Error(`Failed to update user: ${error.message}`);
  }
}

// Make user admin status toggle function
export async function makeUserAdmin(userKey, isAdmin) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.patch({
      userKey: userKey,
      requestBody: {
        isAdmin: isAdmin
      }
    });

    const user = response.data;
    return {
      content: [{
        type: "text",
        text: `User admin status updated successfully:\nEmail: ${user.primaryEmail}\nAdmin Status: ${user.isAdmin}`
      }]
    };
  } catch (error) {
    console.error('Error making user admin:', error);
    throw new Error(`Failed to set user admin status: ${error.message}`);
  }
}

// Delete user account function
export async function deleteUser(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.users.delete({
      userKey: userKey
    });

    return {
      content: [{
        type: "text",
        text: `User ${userKey} deleted successfully.`
      }]
    };
  } catch (error) {
    console.error('Error deleting user:', error);
    throw new Error(`Failed to delete user: ${error.message}`);
  }
}

// Undelete user account function
export async function undeleteUser(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.users.undelete({
      userKey: userKey
    });

    return {
      content: [{
        type: "text",
        text: `User ${userKey} restored/undeleted successfully.`
      }]
    };
  } catch (error) {
    console.error('Error undeleting user:', error);
    throw new Error(`Failed to restore user: ${error.message}`);
  }
}

// Manage user relationships: Create
export async function createUserRelationship(userKey, type, value) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const userResponse = await service.users.get({ userKey });
    const relations = userResponse.data.relations || [];

    const index = relations.findIndex(r => r.type === type);
    if (index > -1) {
      relations[index].value = value;
    } else {
      relations.push({ type, value });
    }

    const response = await service.users.patch({
      userKey: userKey,
      requestBody: { relations }
    });

    return {
      content: [{
        type: "text",
        text: `Relationship created/updated successfully for ${userKey}:\nType: ${type}\nValue: ${value}`
      }]
    };
  } catch (error) {
    console.error('Error creating user relationship:', error);
    throw new Error(`Failed to create relationship: ${error.message}`);
  }
}

// Manage user relationships: Update
export async function updateUserRelationship(userKey, type, value) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const userResponse = await service.users.get({ userKey });
    const relations = userResponse.data.relations || [];

    const index = relations.findIndex(r => r.type === type);
    if (index === -1) {
      throw new Error(`No relationship of type "${type}" found for this user.`);
    }

    relations[index].value = value;

    await service.users.patch({
      userKey: userKey,
      requestBody: { relations }
    });

    return {
      content: [{
        type: "text",
        text: `Relationship updated successfully for ${userKey}:\nType: ${type}\nNew Value: ${value}`
      }]
    };
  } catch (error) {
    console.error('Error updating user relationship:', error);
    throw new Error(`Failed to update relationship: ${error.message}`);
  }
}

// Manage user relationships: Delete
export async function deleteUserRelationship(userKey, type) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const userResponse = await service.users.get({ userKey });
    const relations = userResponse.data.relations || [];

    const filteredRelations = relations.filter(r => r.type !== type);

    if (relations.length === filteredRelations.length) {
      return {
        content: [{
          type: "text",
          text: `No relationship of type "${type}" was found on ${userKey}.`
        }]
      };
    }

    await service.users.patch({
      userKey: userKey,
      requestBody: { relations: filteredRelations }
    });

    return {
      content: [{
        type: "text",
        text: `Relationship of type "${type}" removed successfully for ${userKey}.`
      }]
    };
  } catch (error) {
    console.error('Error deleting user relationship:', error);
    throw new Error(`Failed to delete relationship: ${error.message}`);
  }
}

// Manage user relationships: List/Retrieve
export async function listUserRelationships(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.get({
      userKey: userKey,
    });

    const user = response.data;
    const relations = user.relations || [];
    if (relations.length === 0) {
      return {
        content: [{
          type: "text",
          text: `No relationships found for user ${userKey}.`
        }]
      };
    }

    const relationList = relations.map(r => `${r.type}: ${r.value}`).join('\n');
    return {
      content: [{
        type: "text",
        text: `Relationships for ${userKey}:\n${relationList}`
      }]
    };
  } catch (error) {
    console.error('Error listing user relationships:', error);
    throw new Error(`Failed to list relationships: ${error.message}`);
  }
}

// Retrieve all account users across all domains
export async function listAllAccountUsers(query, maxResults = 100) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const params = {
      customer: 'my_customer',
      maxResults: maxResults,
      orderBy: 'email',
    };
    if (query) {
      params.query = query;
    }

    const response = await service.users.list(params);

    const users = response.data.users || [];
    if (users.length === 0) {
      return {
        content: [{ type: "text", text: "No users found in the account." }]
      };
    }

    const userList = users.map(user => `${user.primaryEmail} (${user.name?.fullName || 'Unknown'})${user.isAdmin ? ' [ADMIN]' : ''}`).join('\n');
    return {
      content: [{
        type: "text",
        text: `Account Users:\n${userList}`
      }]
    };
  } catch (error) {
    console.error('Error listing all account users:', error);
    throw new Error(`Failed to list all account users: ${error.message}`);
  }
}

// List recently deleted users
export async function listRecentlyDeletedUsers() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.list({
      customer: 'my_customer',
      showDeleted: 'true',
      maxResults: 100,
    });

    const users = response.data.users || [];
    if (users.length === 0) {
      return {
        content: [{ type: "text", text: "No recently deleted users found." }]
      };
    }

    const userList = users.map(user => `${user.primaryEmail} (${user.name?.fullName || 'Unknown'}) - Deleted: ${user.deletionTime || 'Unknown'}`).join('\n');
    return {
      content: [{
        type: "text",
        text: `Recently Deleted Users:\n${userList}`
      }]
    };
  } catch (error) {
    console.error('Error listing recently deleted users:', error);
    throw new Error(`Failed to list recently deleted users: ${error.message}`);
  }
}

// Retrieve a user account under restricted/non-admin basic view
export async function getUserAsNonAdmin(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.get({
      userKey: userKey,
      projection: 'basic'
    });

    const user = response.data;
    const details = [
      `Email: ${user.primaryEmail}`,
      `Name: ${user.name?.fullName || 'Unknown'}`,
      `Org Unit: ${user.orgUnitPath || 'Default'}`,
      `Thumbnail URL: ${user.thumbnailPhotoUrl || 'None'}`,
      `Relations: ${(user.relations || []).map(r => `${r.type}: ${r.value}`).join(', ') || 'None'}`
    ].join('\n');

    return {
      content: [{
        type: "text",
        text: `User Profile (Basic/Non-Admin View):\n${details}`
      }]
    };
  } catch (error) {
    console.error('Error getting user as non-admin:', error);
    throw new Error(`Failed to get user details: ${error.message}`);
  }
}

// Retrieve base64 url details of user photo
export async function getUserPhoto(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.users.photos.get({
      userKey: userKey
    });

    const photo = response.data;
    return {
      content: [{
        type: "text",
        text: `User Photo Details for ${userKey}:\nMIME Type: ${photo.mimeType}\nData (Base64url): ${photo.photoData ? photo.photoData.substring(0, 100) + '...' : 'None'}`
      }]
    };
  } catch (error) {
    if (error.code === 404) {
      return {
        content: [{
          type: "text",
          text: `No profile photo found for user ${userKey}.`
        }]
      };
    }
    console.error('Error getting user photo:', error);
    throw new Error(`Failed to get user photo: ${error.message}`);
  }
}

// Upload/update user photo
export async function updateUserPhoto(userKey, photoBase64) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const cleanBase64 = photoBase64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    await service.users.photos.update({
      userKey: userKey,
      requestBody: {
        photoData: cleanBase64
      }
    });

    return {
      content: [{
        type: "text",
        text: `Profile photo updated successfully for user ${userKey}.`
      }]
    };
  } catch (error) {
    console.error('Error updating user photo:', error);
    throw new Error(`Failed to update user photo: ${error.message}`);
  }
}

// Delete user photo
export async function deleteUserPhoto(userKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.users.photos.delete({
      userKey: userKey
    });

    return {
      content: [{
        type: "text",
        text: `Profile photo deleted successfully for user ${userKey}.`
      }]
    };
  } catch (error) {
    if (error.code === 404) {
      return {
        content: [{
          type: "text",
          text: `No photo to delete for user ${userKey}.`
        }]
      };
    }
    console.error('Error deleting user photo:', error);
    throw new Error(`Failed to delete user photo: ${error.message}`);
  }
}

// MSP Multi-Domain Security Baseline Compliance scorecard
export async function applyDomainSecurityBaseline(domains = [], enforcePasswordPolicy = false) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    let targetDomains = domains;
    if (!targetDomains || targetDomains.length === 0) {
      const domainsResponse = await service.domains.list({ customer: 'my_customer' });
      targetDomains = (domainsResponse.data.domains || []).map(d => d.domainName);
    }

    const scorecard = [];
    scorecard.push(`## Domain Security Compliance Scorecard`);
    scorecard.push(`Target Domains checked: ${targetDomains.join(', ')}`);
    scorecard.push(`Policy enforcement: ${enforcePasswordPolicy ? 'ENFORCE' : 'AUDIT ONLY'}\n`);
    scorecard.push(`| Domain | Total Users | 2FA Enabled | 2FA Enforced | Password Change Req | Status |`);
    scorecard.push(`| :--- | :---: | :---: | :---: | :---: | :---: |`);

    for (const domain of targetDomains) {
      try {
        const usersResponse = await service.users.list({
          domain: domain,
          maxResults: 500
        });

        const users = usersResponse.data.users || [];
        const total = users.length;
        let mfaEnabled = 0;
        let mfaEnforced = 0;
        let passwordReset = 0;

        for (const user of users) {
          if (user.isEnrolledIn2Sv) mfaEnabled++;
          if (user.isEnforcedIn2Sv) mfaEnforced++;
          if (user.changePasswordAtNextLogin) passwordReset++;

          // Enforce baseline if requested
          if (enforcePasswordPolicy && !user.changePasswordAtNextLogin) {
            await service.users.patch({
              userKey: user.primaryEmail,
              requestBody: { changePasswordAtNextLogin: true }
            });
            passwordReset++;
          }
        }

        const percentage = total > 0 ? Math.round((mfaEnabled / total) * 100) : 0;
        const status = percentage >= 80 ? '🟢 Compliant' : '🔴 Non-Compliant';

        scorecard.push(`| ${domain} | ${total} | ${mfaEnabled} (${percentage}%) | ${mfaEnforced} | ${passwordReset} | ${status} |`);
      } catch (err) {
        scorecard.push(`| ${domain} | Error: ${err.message} | | | | |`);
      }
    }

    return {
      content: [{
        type: "text",
        text: scorecard.join('\n')
      }]
    };
  } catch (error) {
    console.error('Error applying security baseline:', error);
    throw new Error(`Failed to audit/apply security baseline: ${error.message}`);
  }
}

// Orchestrated User Offboarding workflow
export async function executeOffboardingWorkflow(userKey, managerKey, createVaultHold = true, archiveLicense = true, dryRun = true) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const log = [];
    log.push(`### Offboarding Workflow Execution Log for: **${userKey}**`);
    log.push(`Manager/Target: **${managerKey}**`);
    log.push(`Execution Mode: **${dryRun ? 'DRY-RUN (No changes made)' : 'LIVE EXECUTION'}**\n`);

    // 1. Validate User and Manager existence
    let user;
    try {
      const userRes = await service.users.get({ userKey });
      user = userRes.data;
      log.push(`[VALIDATION] User exists. ID: ${user.id}`);
    } catch (err) {
      throw new Error(`Offboarded user "${userKey}" does not exist in directory.`);
    }

    let manager;
    try {
      const managerRes = await service.users.get({ userKey: managerKey });
      manager = managerRes.data;
      log.push(`[VALIDATION] Manager exists. ID: ${manager.id}`);
    } catch (err) {
      throw new Error(`Manager/Recipient "${managerKey}" does not exist in directory.`);
    }

    // 2. Suspend Account
    if (dryRun) {
      log.push(`[SUSPENSION] Would suspend user account (suspended: true).`);
    } else {
      await service.users.patch({
        userKey,
        requestBody: { suspended: true }
      });
      log.push(`[SUSPENSION] User suspended successfully.`);
    }

    // 3. Google Drive Data Transfer
    if (dryRun) {
      log.push(`[DRIVE-TRANSFER] Would transfer Drive ownership to manager.`);
    } else {
      try {
        const transferService = google.admin({ version: 'datatransfer_v1', auth });
        const appsResponse = await transferService.applications.list({ maxResults: 10 });
        const driveApp = (appsResponse.data.applications || []).find(app => app.name.toLowerCase().includes('drive'));

        if (driveApp) {
          await transferService.transfers.insert({
            requestBody: {
              oldOwnerUserId: user.id,
              newOwnerUserId: manager.id,
              applicationDataTransfers: [{
                applicationId: driveApp.id,
                applicationTransferParams: [
                  { key: 'shared_drive_transfers', value: ['true'] }
                ]
              }]
            }
          });
          log.push(`[DRIVE-TRANSFER] Drive file transfer job submitted successfully.`);
        } else {
          log.push(`[DRIVE-TRANSFER] Warning: Could not locate Google Drive application ID for transfer.`);
        }
      } catch (err) {
        log.push(`[DRIVE-TRANSFER] Error initiating transfer: ${err.message}`);
      }
    }

    // 4. Vault Legal Hold
    if (createVaultHold) {
      if (dryRun) {
        log.push(`[VAULT-HOLD] Would place a legal hold on user emails in Vault.`);
      } else {
        try {
          const vaultService = google.vault({ version: 'v1', auth });
          let matterId;
          try {
            const mattersResponse = await vaultService.matters.list({ view: 'BASIC', state: 'OPEN' });
            const existingMatter = (mattersResponse.data.matters || []).find(m => m.name === 'Offboarded Users Hold');
            if (existingMatter) {
              matterId = existingMatter.matterId;
            } else {
              const newMatter = await vaultService.matters.create({
                requestBody: {
                  name: 'Offboarded Users Hold',
                  description: 'Legal holds for deprovisioned and offboarded accounts.',
                  state: 'OPEN'
                }
              });
              matterId = newMatter.data.matterId;
            }

            await vaultService.matters.holds.create({
              matterId,
              requestBody: {
                name: `Hold - ${user.primaryEmail}`,
                corpus: 'MAIL',
                accounts: [{ accountId: user.id }]
              }
            });
            log.push(`[VAULT-HOLD] Legal hold successfully applied in matter ID: ${matterId}`);
          } catch (matterErr) {
            log.push(`[VAULT-HOLD] Hold creation failed (Vault licensing may not be enabled): ${matterErr.message}`);
          }
        } catch (err) {
          log.push(`[VAULT-HOLD] Error connecting to Vault: ${err.message}`);
        }
      }
    }

    // 5. Remove User from Groups
    try {
      const groupsRes = await service.groups.list({ userKey });
      const groups = groupsRes.data.groups || [];

      if (groups.length === 0) {
        log.push(`[GROUPS] User has no group memberships to remove.`);
      } else {
        log.push(`[GROUPS] Found ${groups.length} groups.`);
        for (const group of groups) {
          if (dryRun) {
            log.push(`[GROUPS] Would remove user from group: ${group.email}`);
          } else {
            await service.members.delete({
              groupKey: group.id,
              memberKey: user.id
            });
            log.push(`[GROUPS] Removed from group: ${group.email}`);
          }
        }
      }
    } catch (err) {
      log.push(`[GROUPS] Error scanning or clearing group memberships: ${err.message}`);
    }

    // 6. Revoke MDM Devices
    try {
      const devicesRes = await service.mobiledevices.list({
        customerId: 'my_customer',
        query: `email:${user.primaryEmail}`
      });
      const devices = devicesRes.data.mobiledevices || [];

      if (devices.length === 0) {
        log.push(`[MOBILE-DEVICES] No managed mobile devices found for user.`);
      } else {
        log.push(`[MOBILE-DEVICES] Found ${devices.length} managed devices.`);
        for (const device of devices) {
          if (dryRun) {
            log.push(`[MOBILE-DEVICES] Would wipe/revoke device ID: ${device.resourceId} (${device.model || 'Unknown'})`);
          } else {
            await service.mobiledevices.action({
              customerId: 'my_customer',
              resourceId: device.resourceId,
              requestBody: { action: 'wipe' }
            });
            log.push(`[MOBILE-DEVICES] Wiped device ID: ${device.resourceId}`);
          }
        }
      }
    } catch (err) {
      log.push(`[MOBILE-DEVICES] Error auditing/revoking mobile devices: ${err.message}`);
    }

    // 7. Archive License SKU
    if (archiveLicense) {
      if (dryRun) {
        log.push(`[LICENSING] Would reclaim active workspace license and assign Archived User (AU) SKU.`);
      } else {
        try {
          const licensingService = google.licensing({ version: 'v1', auth });
          const licensesRes = await licensingService.licenseAssignments.listForProductAndSku({
            productId: 'Google-Apps',
            skuId: 'Google-Apps-For-Work',
            customerId: 'my_customer'
          });
          const assignment = (licensesRes.data.insertedItems || []).find(item => item.userId === user.primaryEmail);
          if (assignment) {
            await licensingService.licenseAssignments.delete({
              productId: 'Google-Apps',
              skuId: assignment.skuId,
              userId: user.primaryEmail
            });
            await licensingService.licenseAssignments.insert({
              productId: 'Google-Apps',
              skuId: 'Google-Enterprise-Workspace-Archive',
              requestBody: { userId: user.primaryEmail }
            });
            log.push(`[LICENSING] Swapped active license SKU with Archive User SKU successfully.`);
          } else {
            log.push(`[LICENSING] No active standard licensing SKU assignment found to swap.`);
          }
        } catch (err) {
          log.push(`[LICENSING] License archiving failed (Archived licenses may not be purchased): ${err.message}`);
        }
      }
    }

    log.push(`\n**Workflow Status: ${dryRun ? 'SIMULATED SUCCESSFULLY' : 'COMPLETED'}**`);

    return {
      content: [{
        type: "text",
        text: log.join('\n')
      }]
    };
  } catch (error) {
    console.error('Error executing offboarding workflow:', error);
    throw new Error(`Failed to execute offboarding workflow: ${error.message}`);
  }
}

// List all Organizational Units
export async function listOrgUnits() {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.orgunits.list({
      customerId: 'my_customer',
      type: 'all'
    });

    const orgUnits = response.data.organizationUnits || [];
    if (orgUnits.length === 0) {
      return {
        content: [{
          type: "text",
          text: "No organizational units found."
        }]
      };
    }

    const ouList = orgUnits.map(ou => `${ou.name} (Path: ${ou.orgUnitPath}${ou.parentOrgUnitPath ? `, Parent: ${ou.parentOrgUnitPath}` : ''})`).join('\n');
    return {
      content: [{
        type: "text",
        text: `Organizational Units:\n${ouList}`
      }]
    };
  } catch (error) {
    console.error('Error listing organizational units:', error);
    throw new Error(`Failed to list organizational units: ${error.message}`);
  }
}

// Create a new Organizational Unit
export async function createOrgUnit(name, parentOrgUnitPath = '/', description = '') {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.orgunits.insert({
      customerId: 'my_customer',
      requestBody: {
        name: name,
        parentOrgUnitPath: parentOrgUnitPath,
        description: description
      }
    });

    const orgUnit = response.data;
    return {
      content: [{
        type: "text",
        text: `Organizational Unit created successfully:\nName: ${orgUnit.name}\nPath: ${orgUnit.orgUnitPath}\nParent Path: ${orgUnit.parentOrgUnitPath}\nDescription: ${orgUnit.description || 'None'}`
      }]
    };
  } catch (error) {
    console.error('Error creating organizational unit:', error);
    throw new Error(`Failed to create organizational unit: ${error.message}`);
  }
}

// List Google Groups
export async function listGroups(query, maxResults = 100) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const params = {
      customer: 'my_customer',
      maxResults: maxResults,
      orderBy: 'email',
    };
    if (query) {
      params.query = query;
    }

    const response = await service.groups.list(params);
    const groups = response.data.groups || [];
    if (groups.length === 0) {
      return {
        content: [{
          type: "text",
          text: "No groups found."
        }]
      };
    }

    const groupList = groups.map(g => `${g.name} (${g.email})${g.description ? ` - Description: ${g.description}` : ''}`).join('\n');
    return {
      content: [{
        type: "text",
        text: `Groups:\n${groupList}`
      }]
    };
  } catch (error) {
    console.error('Error listing groups:', error);
    throw new Error(`Failed to list groups: ${error.message}`);
  }
}

// Create a new Google Group
export async function createGroup(email, name, description = '') {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.groups.insert({
      requestBody: {
        email: email,
        name: name,
        description: description
      }
    });

    const group = response.data;
    return {
      content: [{
        type: "text",
        text: `Group created successfully:\nName: ${group.name}\nEmail: ${group.email}\nDescription: ${group.description || 'None'}\nID: ${group.id}`
      }]
    };
  } catch (error) {
    console.error('Error creating group:', error);
    throw new Error(`Failed to create group: ${error.message}`);
  }
}

// Update Google Group properties
export async function updateGroup(groupKey, updateData) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const requestBody = {};
    if (updateData.name !== undefined) requestBody.name = updateData.name;
    if (updateData.description !== undefined) requestBody.description = updateData.description;
    if (updateData.email !== undefined) requestBody.email = updateData.email;

    const response = await service.groups.patch({
      groupKey: groupKey,
      requestBody: requestBody
    });

    const group = response.data;
    return {
      content: [{
        type: "text",
        text: `Group updated successfully:\nName: ${group.name}\nEmail: ${group.email}\nDescription: ${group.description || 'None'}`
      }]
    };
  } catch (error) {
    console.error('Error updating group:', error);
    throw new Error(`Failed to update group: ${error.message}`);
  }
}

// List Cloud Identity Policies
export async function listPolicies(filter = '', pageSize = 50, pageToken = '') {
  try {
    const auth = await loadSavedCredentials();
    let url = 'https://cloudidentity.googleapis.com/v1/policies';
    const params = [];
    if (pageSize) {
      params.push(`page_size=${pageSize}`);
    }
    if (filter) {
      params.push(`filter=${encodeURIComponent(filter)}`);
    }
    if (pageToken) {
      params.push(`page_token=${pageToken}`);
    }
    if (params.length > 0) {
      url += `?${params.join('&')}`;
    }

    const response = await auth.request({ url });
    const data = response.data;
    const policies = data.policies || [];
    if (policies.length === 0) {
      return {
        content: [{
          type: "text",
          text: "No policies found."
        }]
      };
    }

    const formatted = JSON.stringify(data, null, 2);
    return {
      content: [{
        type: "text",
        text: formatted
      }]
    };
  } catch (error) {
    console.error('Error listing policies:', error);
    throw new Error(`Failed to list policies: ${error.message}`);
  }
}

// Get a specific Cloud Identity Policy
export async function getPolicy(policyName) {
  try {
    const auth = await loadSavedCredentials();
    const cleanName = policyName.startsWith('policies/') ? policyName : `policies/${policyName}`;
    const url = `https://cloudidentity.googleapis.com/v1/${cleanName}`;

    const response = await auth.request({ url });
    return {
      content: [{
        type: "text",
        text: JSON.stringify(response.data, null, 2)
      }]
    };
  } catch (error) {
    console.error('Error getting policy:', error);
    throw new Error(`Failed to get policy: ${error.message}`);
  }
}

// Create a new Cloud Identity Policy
export async function createPolicy(policyPayload) {
  try {
    const auth = await loadSavedCredentials();
    const url = 'https://cloudidentity.googleapis.com/v1/policies';

    const payload = typeof policyPayload === 'string' ? JSON.parse(policyPayload) : policyPayload;
    if (!payload.customer) {
      payload.customer = 'customers/my_customer';
    }

    const response = await auth.request({
      url: url,
      method: 'POST',
      data: payload
    });

    return {
      content: [{
        type: "text",
        text: `Policy created successfully:\n${JSON.stringify(response.data, null, 2)}`
      }]
    };
  } catch (error) {
    console.error('Error creating policy:', error);
    throw new Error(`Failed to create policy: ${error.message}`);
  }
}

// Patch an existing Cloud Identity Policy
export async function patchPolicy(policyName, policyPayload, updateMask = '') {
  try {
    const auth = await loadSavedCredentials();
    const cleanName = policyName.startsWith('policies/') ? policyName : `policies/${policyName}`;
    let url = `https://cloudidentity.googleapis.com/v1/${cleanName}`;
    if (updateMask) {
      url += `?updateMask=${encodeURIComponent(updateMask)}`;
    }

    const payload = typeof policyPayload === 'string' ? JSON.parse(policyPayload) : policyPayload;

    const response = await auth.request({
      url: url,
      method: 'PATCH',
      data: payload
    });

    return {
      content: [{
        type: "text",
        text: `Policy updated successfully:\n${JSON.stringify(response.data, null, 2)}`
      }]
    };
  } catch (error) {
    console.error('Error patching policy:', error);
    throw new Error(`Failed to patch policy: ${error.message}`);
  }
}

// Delete a Cloud Identity Policy
export async function deletePolicy(policyName) {
  try {
    const auth = await loadSavedCredentials();
    const cleanName = policyName.startsWith('policies/') ? policyName : `policies/${policyName}`;
    const url = `https://cloudidentity.googleapis.com/v1/${cleanName}`;

    await auth.request({
      url: url,
      method: 'DELETE'
    });

    return {
      content: [{
        type: "text",
        text: `Policy ${cleanName} deleted successfully.`
      }]
    };
  } catch (error) {
    console.error('Error deleting policy:', error);
    throw new Error(`Failed to delete policy: ${error.message}`);
  }
}

// Add a member to a Google Group
export async function addGroupMember(groupKey, email, role = 'MEMBER') {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.members.insert({
      groupKey: groupKey,
      requestBody: {
        email: email,
        role: role
      }
    });

    const member = response.data;
    return {
      content: [{
        type: "text",
        text: `Member ${member.email} added to group ${groupKey} with role ${member.role}.`
      }]
    };
  } catch (error) {
    console.error('Error adding group member:', error);
    throw new Error(`Failed to add group member: ${error.message}`);
  }
}

// Remove a member from a Google Group
export async function removeGroupMember(groupKey, memberKey) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    await service.members.delete({
      groupKey: groupKey,
      memberKey: memberKey
    });

    return {
      content: [{
        type: "text",
        text: `Member ${memberKey} removed from group ${groupKey} successfully.`
      }]
    };
  } catch (error) {
    console.error('Error removing group member:', error);
    throw new Error(`Failed to remove group member: ${error.message}`);
  }
}

// List members of a Google Group
export async function listGroupMembers(groupKey, maxResults = 100) {
  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    const response = await service.members.list({
      groupKey: groupKey,
      maxResults: maxResults
    });

    const members = response.data.members || [];
    if (members.length === 0) {
      return {
        content: [{
          type: "text",
          text: `No members found in group ${groupKey}.`
        }]
      };
    }

    const memberList = members.map(m => `${m.email} - Role: ${m.role} - Type: ${m.type}`).join('\n');
    return {
      content: [{
        type: "text",
        text: `Members of group ${groupKey}:\n${memberList}`
      }]
    };
  } catch (error) {
    console.error('Error listing group members:', error);
    throw new Error(`Failed to list group members: ${error.message}`);
  }
}
 