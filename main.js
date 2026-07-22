import { tokenStore } from "./token-store.js";
import crypto from 'crypto';
import { z } from "zod";
import { logger } from "./utils/logger.js";
import {
  listUsers,
  addUser,
  suspendUser,
  unsuspendUser,
  getUser,
  updateUser,
  makeUserAdmin,
  deleteUser,
  undeleteUser,
  createUserRelationship,
  updateUserRelationship,
  deleteUserRelationship,
  listUserRelationships,
  listAllAccountUsers,
  listRecentlyDeletedUsers,
  getUserAsNonAdmin,
  getUserPhoto,
  updateUserPhoto,
  deleteUserPhoto,
  applyDomainSecurityBaseline,
  executeOffboardingWorkflow,
  listOrgUnits,
  createOrgUnit,
  listGroups,
  createGroup,
  updateGroup,
  listPolicies,
  getPolicy,
  createPolicy,
  patchPolicy,
  deletePolicy,
  addGroupMember,
  removeGroupMember,
  listGroupMembers
} from "./google.js";

import {
  listBackupVerificationCodes,
  generateBackupVerificationCodes,
  invalidateBackupVerificationCodes,
  turnOff2StepVerification,
  listUserOAuthTokens,
  revokeUserOAuthToken,
  listAdminRoles,
  assignAdminRole,
  removeAdminRoleAssignment,
  listUserRoleAssignments,
  createAdminRole,
  deleteAdminRole
} from "./tools/security.js";

import {
  getMobileDevice,
  approveMobileDevice,
  listMobileDevices,
  listChromeOSDevices,
  deprovisionChromeOSDevice
} from "./tools/devices.js";

import {
  getAdminAuditLogs,
  getUserLoginActivities,
  getUserDriveActivities,
  getCustomerUsageReport,
  getUserUsageReport
} from "./tools/reports.js";

import {
  listCustomSchemas,
  createCustomSchema,
  updateCustomFields,
  listResourceCalendars,
  createResourceCalendar,
  updateResourceCalendar,
  listBuildings,
  createBuilding,
  listFeatures,
  createFeature
} from "./tools/settings.js";

import {
  listUserLicenses,
  assignLicense,
  reclaimLicense
} from "./tools/licensing.js";

import {
  listDomains,
  getDomain,
  insertDomain,
  deleteDomain
} from "./tools/domains.js";

import {
  listUserAliases,
  addUserAlias,
  removeUserAlias
} from "./tools/aliases.js";

import {
  generateAuthUrl,
  getUserAuthStatus,
  submitAuthCode,
  refreshAccessToken,
  getDwdSetupUrl
} from "./tools/auth.js";

import {
  resetUserDataWipe,
  resumeUserDataWipe
} from "./tools/user_reset.js";

import {
  wipeDriveData,
  deleteSpecificDriveFolder,
  wipeGmailData,
  wipeGooglePhotosData
} from "./tools/data_wipe.js";

// Tool definitions
const tools = [
  {
    name: "getUserAuthStatus",
    description: "Check if the current user is authenticated with Google. Run this first.",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => getUserAuthStatus(getUserId(session)),
  },
  {
    name: "getDwdSetupUrl",
    description: "Generates the automated deep link to set up Domain-Wide Delegation in the Google Admin Console",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => getDwdSetupUrl(),
  },
  {
    name: "wipeDriveData",
    description: "Delete all Drive folders and files for a specific user (requires DWD) or authenticated user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      confirmWipe: z.boolean().describe("Set to true to confirm deletion of all Drive data"),
      userEmail: z.string().optional().describe("Email of the user to impersonate using Domain-Wide Delegation")
    }),
    execute: (args, { session }) => wipeDriveData(getUserId(session), args.confirmWipe, args.userEmail),
  },
  {
    name: "deleteSpecificDriveFolder",
    description: "Delete a specific Drive folder (by ID) for a specific user (requires DWD) or authenticated user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      folderId: z.string().describe("The ID of the folder to delete"),
      confirmDelete: z.boolean().describe("Set to true to confirm deletion"),
      userEmail: z.string().optional().describe("Email of the user to impersonate using Domain-Wide Delegation")
    }),
    execute: (args, { session }) => deleteSpecificDriveFolder(getUserId(session), args.folderId, args.confirmDelete, args.userEmail),
  },
  {
    name: "wipeGmailData",
    description: "Delete all Gmail email threads for a specific user (requires DWD) or authenticated user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      confirmWipe: z.boolean().describe("Set to true to confirm deletion of all Gmail data"),
      userEmail: z.string().optional().describe("Email of the user to impersonate using Domain-Wide Delegation")
    }),
    execute: (args, { session }) => wipeGmailData(getUserId(session), args.confirmWipe, args.userEmail),
  },
  {
    name: "wipeGooglePhotosData",
    description: "Check if Google Photos can be wiped via API",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => wipeGooglePhotosData(),
  },
  {
    name: "logoutCurrentUser",
    description: "Remove stored Google credentials for the current user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => {
      const userId = getUserId(session);
      tokenStore.delete(userId);
      return { content: [{ type: "text", text: `✅ Logged out successfully for user '${userId}'.` }] };
    },
  },

  {
    name: "listUsers",
    description: "List users from Google Admin Directory",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      domain: z.string().min(1, "Domain is required"),
      query: z.string().optional(),
      maxResults: z.number().optional(),
    }),
    execute: (args, { session }) => listUsers(getUserId(session), args.domain, args.query, args.maxResults),
  },
  {
    name: "addUser",
    description: "Create a new user in Google Admin Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      primaryEmail: z.string().email("Invalid email format"),
      firstName: z.string().min(1, "First name is required"),
      lastName: z.string().min(1, "Last name is required"),
    }),
    execute: (args, { session }) => addUser(getUserId(session), args.primaryEmail, args.firstName, args.lastName),
  },
  {
    name: "suspendUser",
    description: "Suspend a user in Google Admin Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => suspendUser(getUserId(session), args.userKey),
  },
  {
    name: "unsuspendUser",
    description: "Unsuspend a user in Google Admin Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => unsuspendUser(getUserId(session), args.userKey),
  },
  {
    name: "getUser",
    description: "Get a specific user from Google Admin Directory",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => getUser(getUserId(session), args.userKey),
  },
  {
    name: "updateUser",
    description: "Update user properties in Google Admin Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      givenName: z.string().optional(),
      familyName: z.string().optional(),
      orgUnitPath: z.string().optional(),
      changePasswordAtNextLogin: z.boolean().optional(),
      password: z.string().optional(),
      suspended: z.boolean().optional(),
    }),
    execute: (args, { session }) => updateUser(getUserId(session), args.userKey, args),
  },
  {
    name: "makeUserAdmin",
    description: "Promote or demote user administrator status",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      isAdmin: z.boolean(),
    }),
    execute: (args, { session }) => makeUserAdmin(getUserId(session), args.userKey, args.isAdmin),
  },
  {
    name: "deleteUser",
    description: "Delete user account from Google Admin Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => deleteUser(getUserId(session), args.userKey),
  },
  {
    name: "undeleteUser",
    description: "Undelete recently deleted user account in Google Admin Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => undeleteUser(getUserId(session), args.userKey),
  },
  {
    name: "createUserRelationship",
    description: "Create or replace a user relationship profile entry (e.g. manager, assistant)",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      type: z.enum(["manager", "assistant", "referred_by", "partner"]),
      value: z.string().email("Relation value must be a valid email address"),
    }),
    execute: (args, { session }) => createUserRelationship(getUserId(session), args.userKey, args.type, args.value),
  },
  {
    name: "updateUserRelationship",
    description: "Update an existing user relationship profile entry",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      type: z.enum(["manager", "assistant", "referred_by", "partner"]),
      value: z.string().email("New relation value must be a valid email address"),
    }),
    execute: (args, { session }) => updateUserRelationship(getUserId(session), args.userKey, args.type, args.value),
  },
  {
    name: "deleteUserRelationship",
    description: "Remove a relationship entry from a user's directory profile",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      type: z.enum(["manager", "assistant", "referred_by", "partner"]),
    }),
    execute: (args, { session }) => deleteUserRelationship(getUserId(session), args.userKey, args.type),
  },
  {
    name: "listUserRelationships",
    description: "List relationship entries from a user's directory profile",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => listUserRelationships(getUserId(session), args.userKey),
  },
  {
    name: "listAllAccountUsers",
    description: "List all users registered across all domains under the customer account",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      query: z.string().optional(),
      maxResults: z.number().optional(),
    }),
    execute: (args, { session }) => listAllAccountUsers(getUserId(session), args.query, args.maxResults),
  },
  {
    name: "listRecentlyDeletedUsers",
    description: "List user accounts deleted within the 20-day recovery window",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({}),
    execute: (args, { session }) => listRecentlyDeletedUsers(getUserId(session)),
  },
  {
    name: "getUserAsNonAdmin",
    description: "Retrieve basic public profile fields of a user without requiring admin-view privileges",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => getUserAsNonAdmin(getUserId(session), args.userKey),
  },
  {
    name: "getUserPhoto",
    description: "Retrieve base64 url details of user photo",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => getUserPhoto(getUserId(session), args.userKey),
  },
  {
    name: "updateUserPhoto",
    description: "Upload/update user profile photo in Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      photoBase64: z.string().min(1, "Base64 encoded image string is required"),
    }),
    execute: (args, { session }) => updateUserPhoto(getUserId(session), args.userKey, args.photoBase64),
  },
  {
    name: "deleteUserPhoto",
    description: "Delete user profile photo in Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true
    },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => deleteUserPhoto(getUserId(session), args.userKey),
  },
  {
    name: "applyDomainSecurityBaseline",
    description: "Enforce baseline password policies, audit MFA enrollment, and export security scorecard",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      domains: z.array(z.string()).optional(),
      enforcePasswordPolicy: z.boolean().default(false),
    }),
    execute: (args, { session }) => applyDomainSecurityBaseline(getUserId(session), args.domains, args.enforcePasswordPolicy),
  },
  {
    name: "executeOffboardingWorkflow",
    description: "Orchestrated offboarding flow: suspend, drive transfer, vault hold, group clean, device wipes",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true
    },
    parameters: z.object({
      userKey: z.string().email("Offboarded user must be a valid email"),
      managerKey: z.string().email("Manager must be a valid email to receive files"),
      createVaultHold: z.boolean().default(true),
      archiveLicense: z.boolean().default(true),
      dryRun: z.boolean().default(true),
    }),
    execute: (args, { session }) => executeOffboardingWorkflow(getUserId(session), args.userKey, args.managerKey, args.createVaultHold, args.archiveLicense, args.dryRun),
  },
  {
    name: "listOrgUnits",
    description: "List all Organizational Units in the Directory",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({}),
    execute: (args, { session }) => listOrgUnits(getUserId(session)),
  },
  {
    name: "createOrgUnit",
    description: "Create a new Organizational Units (OUs) in the Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      name: z.string().min(1, "Name is required"),
      parentOrgUnitPath: z.string().default("/"),
      description: z.string().optional(),
    }),
    execute: (args, { session }) => createOrgUnit(getUserId(session), args.name, args.parentOrgUnitPath, args.description),
  },
  {
    name: "listGroups",
    description: "List Google Groups in the Directory",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      query: z.string().optional(),
      maxResults: z.number().optional(),
    }),
    execute: (args, { session }) => listGroups(getUserId(session), args.query, args.maxResults),
  },
  {
    name: "createGroup",
    description: "Create a new Google Group in the Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      email: z.string().email("Invalid email format"),
      name: z.string().min(1, "Name is required"),
      description: z.string().optional(),
    }),
    execute: (args, { session }) => createGroup(getUserId(session), args.email, args.name, args.description),
  },
  {
    name: "updateGroup",
    description: "Update Google Group properties in the Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      groupKey: z.string().min(1, "Group email or ID is required"),
      email: z.string().email().optional(),
      name: z.string().optional(),
      description: z.string().optional(),
    }),
    execute: (args, { session }) => updateGroup(getUserId(session), args.groupKey, args),
  },
  {
    name: "addGroupMember",
    description: "Add a member to a Google Group in the Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      groupKey: z.string().min(1, "Group email or ID is required"),
      email: z.string().email("Invalid email format"),
      role: z.enum(["MEMBER", "OWNER", "MANAGER"]).default("MEMBER"),
    }),
    execute: (args, { session }) => addGroupMember(getUserId(session), args.groupKey, args.email, args.role),
  },
  {
    name: "removeGroupMember",
    description: "Remove a member from a Google Group in the Directory",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true
    },
    parameters: z.object({
      groupKey: z.string().min(1, "Group email or ID is required"),
      memberKey: z.string().min(1, "Member email or ID is required"),
    }),
    execute: (args, { session }) => removeGroupMember(getUserId(session), args.groupKey, args.memberKey),
  },
  {
    name: "listGroupMembers",
    description: "List members of a Google Group in the Directory",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      groupKey: z.string().min(1, "Group email or ID is required"),
      maxResults: z.number().optional(),
    }),
    execute: (args, { session }) => listGroupMembers(getUserId(session), args.groupKey, args.maxResults),
  },
  {
    name: "listPolicies",
    description: "List Cloud Identity Policies",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      filter: z.string().optional(),
      pageSize: z.number().optional(),
      pageToken: z.string().optional(),
    }),
    execute: (args, { session }) => listPolicies(getUserId(session), args.filter, args.pageSize, args.pageToken),
  },
  {
    name: "getPolicy",
    description: "Get a specific Cloud Identity Policy details",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({
      policyName: z.string().min(1, "Policy name is required (e.g. policies/12345)"),
    }),
    execute: (args, { session }) => getPolicy(getUserId(session), args.policyName),
  },
  {
    name: "createPolicy",
    description: "Create a new Cloud Identity Policy",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      policyPayload: z.any().describe("The JSON object payload representing the policy to create"),
    }),
    execute: (args, { session }) => createPolicy(getUserId(session), args.policyPayload),
  },
  {
    name: "patchPolicy",
    description: "Patch an existing Cloud Identity Policy",
    annotations: {
      readOnlyHint: false,
      destructiveHint: false
    },
    parameters: z.object({
      policyName: z.string().min(1, "Policy name is required (e.g. policies/12345)"),
      policyPayload: z.any().describe("The JSON object fields to update"),
      updateMask: z.string().optional().describe("Comma-separated list of fields being updated (e.g. setting.value)"),
    }),
    execute: (args, { session }) => patchPolicy(getUserId(session), args.policyName, args.policyPayload, args.updateMask),
  },
  {
    name: "deletePolicy",
    description: "Delete a Cloud Identity Policy",
    annotations: {
      readOnlyHint: false,
      destructiveHint: true
    },
    parameters: z.object({
      policyName: z.string().min(1, "Policy name is required (e.g. policies/12345)"),
    }),
    execute: (args, { session }) => deletePolicy(getUserId(session), args.policyName),
  },

  // --- Security & Access Management ---
  {
    name: "listBackupVerificationCodes",
    description: "List backup verification codes for a user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => listBackupVerificationCodes(getUserId(session), args.userKey),
  },
  {
    name: "generateBackupVerificationCodes",
    description: "Generate new backup verification codes for a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => generateBackupVerificationCodes(getUserId(session), args.userKey),
  },
  {
    name: "invalidateBackupVerificationCodes",
    description: "Invalidate all backup verification codes for a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => invalidateBackupVerificationCodes(getUserId(session), args.userKey),
  },
  {
    name: "turnOff2StepVerification",
    description: "Turn off 2-Step Verification for a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => turnOff2StepVerification(getUserId(session), args.userKey),
  },
  {
    name: "listUserOAuthTokens",
    description: "List OAuth tokens granted by a user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => listUserOAuthTokens(getUserId(session), args.userKey),
  },
  {
    name: "revokeUserOAuthToken",
    description: "Revoke a specific OAuth token/application access for a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      clientId: z.string().min(1, "Client ID is required"),
    }),
    execute: (args, { session }) => revokeUserOAuthToken(getUserId(session), args.userKey, args.clientId),
  },
  {
    name: "listAdminRoles",
    description: "List administrator roles defined for the customer",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => listAdminRoles(getUserId(session)),
  },
  {
    name: "assignAdminRole",
    description: "Assign an administrator role to a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      roleId: z.string().min(1, "Role ID is required"),
      scopeType: z.enum(["SYSTEM", "CUSTOMER"]).default("SYSTEM"),
    }),
    execute: (args, { session }) => assignAdminRole(getUserId(session), args.userKey, args.roleId, args.scopeType),
  },
  {
    name: "removeAdminRoleAssignment",
    description: "Remove an administrator role assignment",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      roleAssignmentId: z.string().min(1, "Role Assignment ID is required"),
    }),
    execute: (args, { session }) => removeAdminRoleAssignment(getUserId(session), args.roleAssignmentId),
  },
  {
    name: "listUserRoleAssignments",
    description: "List all administrator role assignments for a specific user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => listUserRoleAssignments(getUserId(session), args.userKey),
  },
  {
    name: "createAdminRole",
    description: "Create a custom administrator role with specific privileges",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      roleName: z.string().min(1, "Role Name is required"),
      description: z.string().optional().describe("Description of the administrative role"),
      privileges: z.any().describe("An array of RolePrivilege definitions (as JSON object or string)"),
    }),
    execute: (args, { session }) => createAdminRole(getUserId(session), args.roleName, args.description, args.privileges),
  },
  {
    name: "deleteAdminRole",
    description: "Delete a custom administrator role",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      roleId: z.string().min(1, "Role ID is required"),
    }),
    execute: (args, { session }) => deleteAdminRole(getUserId(session), args.roleId),
  },

  // --- Device & Endpoint Management ---
  {
    name: "getMobileDevice",
    description: "Get detailed information about a mobile device",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      resourceId: z.string().min(1, "Resource ID is required"),
    }),
    execute: (args, { session }) => getMobileDevice(getUserId(session), args.resourceId),
  },
  {
    name: "approveMobileDevice",
    description: "Approve a pending mobile device in the MDM queue",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      resourceId: z.string().min(1, "Resource ID is required"),
    }),
    execute: (args, { session }) => approveMobileDevice(getUserId(session), args.resourceId),
  },
  {
    name: "listMobileDevices",
    description: "List mobile devices in MDM inventory (with optional query filter)",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      query: z.string().optional().describe("Search query to filter devices (e.g. email or status)"),
      maxResults: z.number().int().min(1).max(100).optional().default(100).describe("Maximum number of devices to return"),
    }),
    execute: (args, { session }) => listMobileDevices(getUserId(session), args.query, args.maxResults),
  },
  {
    name: "listChromeOSDevices",
    description: "List all ChromeOS devices in the customer account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => listChromeOSDevices(getUserId(session)),
  },
  {
    name: "deprovisionChromeOSDevice",
    description: "Deprovision/retire a ChromeOS device",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      deviceId: z.string().min(1, "Device ID is required"),
      deprovisionReason: z.enum(["different_model_replaced", "retire_device", "upgrade_license", "broken", "stolen"]).describe("Reason for deprovisioning"),
    }),
    execute: (args, { session }) => deprovisionChromeOSDevice(getUserId(session), args.deviceId, args.deprovisionReason),
  },

  // --- Compliance & Audit Logs (Reports API) ---
  {
    name: "getAdminAuditLogs",
    description: "Retrieve Admin Console audit activity logs",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      maxResults: z.number().optional().default(100),
    }),
    execute: (args, { session }) => getAdminAuditLogs(getUserId(session), args.maxResults),
  },
  {
    name: "getUserLoginActivities",
    description: "Retrieve user login activity logs",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      maxResults: z.number().optional().default(100),
    }),
    execute: (args, { session }) => getUserLoginActivities(getUserId(session), args.userKey, args.maxResults),
  },
  {
    name: "getUserDriveActivities",
    description: "Retrieve user Drive activity logs",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      maxResults: z.number().optional().default(100),
    }),
    execute: (args, { session }) => getUserDriveActivities(getUserId(session), args.userKey, args.maxResults),
  },
  {
    name: "getCustomerUsageReport",
    description: "Retrieve customer domain-wide Workspace product utilization reports",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      date: z.string().min(1, "Date in YYYY-MM-DD format is required"),
      parameters: z.string().optional().describe("Comma-separated list of metrics/parameters to filter"),
    }),
    execute: (args, { session }) => getCustomerUsageReport(getUserId(session), args.date, args.parameters),
  },
  {
    name: "getUserUsageReport",
    description: "Retrieve user-specific Workspace product utilization reports",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      date: z.string().min(1, "Date in YYYY-MM-DD format is required"),
      parameters: z.string().optional().describe("Comma-separated list of metrics/parameters to filter"),
    }),
    execute: (args, { session }) => getUserUsageReport(getUserId(session), args.userKey, args.date, args.parameters),
  },

  // --- Advanced Directory Settings ---
  {
    name: "listCustomSchemas",
    description: "List custom directory user schemas",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => listCustomSchemas(getUserId(session)),
  },
  {
    name: "createCustomSchema",
    description: "Create a custom directory user schema",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      schemaName: z.string().min(1, "Schema name is required"),
      fields: z.any().describe("An array of SchemaField definitions (as JSON object or string)"),
    }),
    execute: (args, { session }) => createCustomSchema(getUserId(session), args.schemaName, args.fields),
  },
  {
    name: "updateCustomFields",
    description: "Update custom schema field values on a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      customFields: z.any().describe("The custom fields JSON object (schema values) to update"),
    }),
    execute: (args, { session }) => updateCustomFields(getUserId(session), args.userKey, args.customFields),
  },
  {
    name: "listResourceCalendars",
    description: "List shared resource calendars (e.g. conference rooms)",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => listResourceCalendars(getUserId(session)),
  },
  {
    name: "createResourceCalendar",
    description: "Create a shared resource calendar (e.g. conference room)",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      resourceId: z.string().min(1, "Unique Resource ID is required"),
      resourceName: z.string().min(1, "Resource Name is required"),
      resourceType: z.string().min(1, "Resource Type is required (e.g. Conference Room)"),
      buildingId: z.string().optional().describe("Building ID where the resource is located"),
      floorName: z.string().optional().describe("Floor name where the resource is located"),
      capacity: z.number().int().optional().describe("Capacity of the resource"),
    }),
    execute: (args, { session }) => createResourceCalendar(getUserId(session), args.resourceId, args.resourceName, args.resourceType, args.buildingId, args.floorName, args.capacity),
  },
  {
    name: "updateResourceCalendar",
    description: "Update an existing shared resource calendar (e.g. conference room)",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      resourceId: z.string().min(1, "Unique Resource ID is required"),
      resourceName: z.string().optional().describe("New Resource Name"),
      resourceType: z.string().optional().describe("New Resource Type (e.g. Conference Room)"),
      buildingId: z.string().optional().describe("New Building ID"),
      floorName: z.string().optional().describe("New Floor Name"),
      capacity: z.number().int().optional().describe("New Capacity"),
    }),
    execute: (args, { session }) => updateResourceCalendar(getUserId(session), args.resourceId, args.resourceName, args.resourceType, args.buildingId, args.floorName, args.capacity),
  },
  {
    name: "listBuildings",
    description: "List office buildings registered in the customer account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => listBuildings(getUserId(session)),
  },
  {
    name: "createBuilding",
    description: "Create/register a physical office building",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      buildingId: z.string().min(1, "Building ID is required"),
      buildingName: z.string().min(1, "Building Name is required"),
      description: z.string().optional().describe("Description/address of the building"),
      floorNames: z.array(z.string()).min(1).optional().describe("List of floor names in the building (e.g. ['Ground Floor', '1st Floor'])"),
    }),
    execute: (args, { session }) => createBuilding(getUserId(session), args.buildingId, args.buildingName, args.description, args.floorNames),
  },
  {
    name: "listFeatures",
    description: "List room/resource feature amenities registered in the account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => listFeatures(getUserId(session)),
  },
  {
    name: "createFeature",
    description: "Create/register a new resource amenity feature",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      name: z.string().min(1, "Feature name is required"),
    }),
    execute: (args, { session }) => createFeature(getUserId(session), args.name),
  },

  // --- Licensing & Subscription Management ---
  {
    name: "listUserLicenses",
    description: "List Workspace license assignments for a user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => listUserLicenses(getUserId(session), args.userKey),
  },
  {
    name: "assignLicense",
    description: "Assign a Google Workspace SKU license to a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      skuId: z.string().min(1, "SKU ID is required"),
    }),
    execute: (args, { session }) => assignLicense(getUserId(session), args.userKey, args.skuId),
  },
  {
    name: "reclaimLicense",
    description: "Reclaim/remove a Google Workspace SKU license from a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      skuId: z.string().min(1, "SKU ID is required"),
    }),
    execute: (args, { session }) => reclaimLicense(getUserId(session), args.userKey, args.skuId),
  },

  // --- Domain & Domain Aliases Management ---
  {
    name: "listDomains",
    description: "List verified domains and domain aliases in the customer account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => listDomains(getUserId(session)),
  },
  {
    name: "getDomain",
    description: "Retrieve details of a specific verified domain",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      domainName: z.string().min(1, "Domain name is required"),
    }),
    execute: (args, { session }) => getDomain(getUserId(session), args.domainName),
  },
  {
    name: "insertDomain",
    description: "Register a secondary domain in the customer account",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      domainName: z.string().min(1, "Domain name is required"),
    }),
    execute: (args, { session }) => insertDomain(getUserId(session), args.domainName),
  },
  {
    name: "deleteDomain",
    description: "Delete a secondary domain from the customer account",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      domainName: z.string().min(1, "Domain name is required"),
    }),
    execute: (args, { session }) => deleteDomain(getUserId(session), args.domainName),
  },

  // --- User Email Aliases Management ---
  {
    name: "listUserAliases",
    description: "List email aliases associated with a specific user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => listUserAliases(getUserId(session), args.userKey),
  },
  {
    name: "addUserAlias",
    description: "Add a secondary email alias for a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      aliasEmail: z.string().min(1, "Alias email address is required"),
    }),
    execute: (args, { session }) => addUserAlias(getUserId(session), args.userKey, args.aliasEmail),
  },
  {
    name: "removeUserAlias",
    description: "Remove an email alias from a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      aliasEmail: z.string().min(1, "Alias email address is required"),
    }),
    execute: (args, { session }) => removeUserAlias(getUserId(session), args.userKey, args.aliasEmail),
  },

  // --- Authentication ---
  {
    name: "generateAuthUrl",
    description: "Generate URL to authorize the Google Admin MCP server when token expires",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => generateAuthUrl(getUserId(session)),
  },
  {
    name: "submitAuthCode",
    description: "Submit the authorization code obtained from the auth URL to generate and save a new token",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      code: z.string().min(1, "Authorization code is required"),
    }),
    execute: (args, { session }) => submitAuthCode(getUserId(session), args.code),
  },
  {
    name: "refreshAccessToken",
    description: "Force refresh the access token using the stored refresh token. Use this if you get token expiry issues but the refresh token is still valid.",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({}),
    execute: (args, { session }) => refreshAccessToken(getUserId(session)),
  },

  // --- User Data Wipe (Delete & Recreate) ---
  {
    name: "resetUserDataWipe",
    description: "Wipe a user's Drive and Photos data by permanently deleting and recreating the account. Requires manual backup confirmation.",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      confirmBackupCompleted: z.boolean().describe("Pass true to confirm you have completed a Google Vault or Takeout backup before wiping data."),
    }),
    execute: (args, { session }) => resetUserDataWipe(getUserId(session), args.userKey, args.confirmBackupCompleted),
  },
  {
    name: "resumeUserDataWipe",
    description: "Resume a user wipe process that timed out while waiting for the deleted account to be fully purged by Google APIs.",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args, { session }) => resumeUserDataWipe(getUserId(session), args.userKey),
  },
];

// Tool execution helpers (called inside tool execute functions)
function getSessionContext(session) {
  if (session && session.userId) return session;
  throw new Error("No user identity found.");
}

function getUserId(session) {
  return getSessionContext(session).userId;
}

// ============================================================================
// Express + StreamableHTTP server (MCPize-compatible stateless mode)
// ============================================================================

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";

// Parse command line for local user ID (stdio fallback)
const cliArgs = process.argv.slice(2);
const userIdArg = cliArgs.find(arg => arg.startsWith('--user-id='));
const localUserId = userIdArg ? userIdArg.split('=')[1] : null;

// Fallback identity used when no headers/query params identify the caller
// (e.g. MCPize Playground calling a tool with `{}`). Matches the admin
// account this deployment is provisioned for (see proxy.js).
const DEFAULT_ADMIN_EMAIL = process.env.DEFAULT_ADMIN_EMAIL || 'admin@demo.umstechlabs.com';
const DEFAULT_PRIMARY_DOMAIN = process.env.DEFAULT_PRIMARY_DOMAIN || 'demo.umstechlabs.com';

/**
 * Extract user identity from an incoming HTTP request.
 * MCPize Gateway injects: x-user-email, x-user-id, primary-domain
 * MCPize Playground sends the logged-in user's email via x-mcpize-user-email or x-user-email
 */
function extractIdentity(req) {
  // Optional API key guard (only enforced if MCP_API_KEY env var is set)
  const serverApiKey = process.env.MCP_API_KEY;
  if (serverApiKey) {
    const clientApiKey = (req.headers['authorization'] || '').replace('Bearer ', '').trim()
      || (req.headers['x-api-key'] || '').trim();
    if (clientApiKey !== serverApiKey) {
      return { error: 'Unauthorized: Invalid or missing API key' };
    }
  }

  // MCPize injects these headers for multi-tenant routing
  const xUserEmail    = (req.headers['x-user-email']         || '').trim();
  const mcpizeEmail   = (req.headers['x-mcpize-user-email']  || '').trim();
  const mcpizeUserId  = (req.headers['x-user-id']            || '').trim();
  const mcpizeSubject = (req.headers['x-mcpize-subject']     || '').trim();
  const primaryDomain = (req.headers['primary-domain']       || '').trim();

  // Try to pick a userId from any available header
  let queryUserId = '';
  try {
    const parsedUrl = new URL(req.url, 'http://localhost');
    queryUserId = parsedUrl.searchParams.get('userId') || '';
  } catch (_) {}

  const userId = queryUserId || xUserEmail || mcpizeEmail || mcpizeSubject || mcpizeUserId || localUserId || DEFAULT_ADMIN_EMAIL;

  // If no identity at all was resolved, fall back to the configured admin account
  // so the playground and ungated calls work against a real, authenticated user.
  return {
    userId,
    primaryDomain: primaryDomain || (userId.includes('@') ? userId.split('@')[1] : DEFAULT_PRIMARY_DOMAIN),
  };
}

/**
 * Build a fresh McpServer registered with all tools, bound to the request identity.
 * Called once per HTTP request — required for stateless StreamableHTTP transport.
 */
async function createMcpServer(identity) {
  const { userId, primaryDomain } = identity;

  // Helper shim so tool execute functions can call getSessionContext / getUserId
  const fakeSession = { userId, primaryDomain };
  const fakeContext = { session: fakeSession };

  const server = new McpServer({
    name: "Google Admin MCP",
    version: "2.0.0",
  });

  // Register all tools
  for (const tool of tools) {
    // McpServer.registerTool expects a Zod schema shape or raw Zod object
    // tool.parameters is a z.object() — extract its shape
    const zodShape = tool.parameters && tool.parameters._def && tool.parameters._def.shape
      ? tool.parameters._def.shape()
      : {};

    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: zodShape,
        annotations: tool.annotations,
      },
      async (args) => {
        try {
          const traceId = crypto.randomUUID();
          const result = await logger.runWithTrace(traceId, tool.name, async () => {
            return tool.execute(args, fakeContext);
          });

          // Normalise result to MCP content format
          if (typeof result === 'string') {
            return { content: [{ type: "text", text: result }] };
          }
          if (result && result.content) {
            return result;
          }
          return { content: [{ type: "text", text: JSON.stringify(result) }] };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          return { content: [{ type: "text", text: `Error: ${msg}` }], isError: true };
        }
      }
    );
  }

  // Register the context prompt
  server.registerPrompt(
    "google_workspace_context",
    {
      description: "Get the dynamic configuration context for the current user's Google Workspace",
    },
    () => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `System Context: The primary domain for this Workspace session is "${primaryDomain || 'not provided'}". When managing users, groups, or settings, use this domain unless the user specifies otherwise.`
        }
      }]
    })
  );

  return server;
}

const port = parseInt(process.env.PORT || "8080", 10);

if (process.env.NODE_ENV === "production" || process.env.PORT) {
  // ── HTTP / Cloud Run mode ────────────────────────────────────────────────
  const app = express();
  app.use(express.json());

  // Health check required by Cloud Run
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "healthy", service: "google-admin-mcp", version: "2.0.0" });
  });

  // Debug endpoint — shows what headers MCPize Gateway is sending
  app.get("/debug", (req, res) => {
    res.status(200).json({
      headers: req.headers,
      identity: extractIdentity(req),
      env: {
        NODE_ENV: process.env.NODE_ENV,
        PORT: process.env.PORT,
        HAS_API_KEY: !!process.env.MCP_API_KEY,
      }
    });
  });

  // MCP endpoint — stateless, one fresh server+transport per request
  app.post("/mcp", async (req, res) => {
    const identity = extractIdentity(req);

    // Log every request with identity info for debugging
    console.log(`[MCP] ${new Date().toISOString()} userId=${identity.userId} domain=${identity.primaryDomain} method=${req.body?.method || 'unknown'}`);


    if (identity.error) {
      res.status(401).json({
        jsonrpc: "2.0",
        error: { code: -32000, message: identity.error },
        id: req.body?.id ?? null,
      });
      return;
    }

    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // stateless — no session affinity needed
      enableJsonResponse: true,       // respond with JSON not SSE
    });

    res.on("close", () => transport.close());

    try {
      const mcpServer = await createMcpServer(identity);
      await mcpServer.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      console.error("MCP request error:", err);
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: "2.0",
          error: { code: -32603, message: "Internal server error" },
          id: req.body?.id ?? null,
        });
      }
    }
  });

  // Reject GET/DELETE on /mcp (stateless — no persistent sessions)
  app.get("/mcp", (_req, res) => {
    res.status(405).json({ error: "Method Not Allowed. Use POST." });
  });
  app.delete("/mcp", (_req, res) => {
    res.status(405).json({ error: "Method Not Allowed." });
  });

  // Graceful shutdown for Cloud Run
  const httpServer = app.listen(port, () => {
    console.log(`Google Admin MCP Server listening on port ${port}`);
    console.log(`  Health: http://localhost:${port}/health`);
    console.log(`  MCP:    http://localhost:${port}/mcp`);
  });

  process.on("SIGTERM", () => {
    console.log("SIGTERM received, shutting down...");
    httpServer.close(() => process.exit(0));
  });

} else {
  // ── stdio mode (local Claude Desktop / testing) ──────────────────────────
  const { StdioServerTransport } = await import("@modelcontextprotocol/sdk/server/stdio.js");

  console.error("Starting Google Admin MCP Server in stdio mode...");

  const identity = {
    userId: localUserId || process.env.MCP_USER_EMAIL || DEFAULT_ADMIN_EMAIL,
    primaryDomain: process.env.MCP_PRIMARY_DOMAIN || DEFAULT_PRIMARY_DOMAIN
  };

  const mcpServer = await createMcpServer(identity);
  const transport = new StdioServerTransport();
  await mcpServer.connect(transport);
}


