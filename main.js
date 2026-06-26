import { Server } from "@modelcontextprotocol/sdk/server/index.js";

// Workaround for FastMCP completions capability check bug
const originalAssert = Server.prototype.assertRequestHandlerCapability;
Server.prototype.assertRequestHandlerCapability = function (method) {
  if (method === "completion/complete") {
    return;
  }
  return originalAssert.call(this, method);
};

import { FastMCP } from "fastmcp";
import { z } from "zod";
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

// Tool definitions
const tools = [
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
    execute: (args) => listUsers(args.domain, args.query, args.maxResults),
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
    execute: (args) => addUser(args.primaryEmail, args.firstName, args.lastName),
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
    execute: (args) => suspendUser(args.userKey),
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
    execute: (args) => unsuspendUser(args.userKey),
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
    execute: (args) => getUser(args.userKey),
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
    execute: (args) => updateUser(args.userKey, args),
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
    execute: (args) => makeUserAdmin(args.userKey, args.isAdmin),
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
    execute: (args) => deleteUser(args.userKey),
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
    execute: (args) => undeleteUser(args.userKey),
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
    execute: (args) => createUserRelationship(args.userKey, args.type, args.value),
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
    execute: (args) => updateUserRelationship(args.userKey, args.type, args.value),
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
    execute: (args) => deleteUserRelationship(args.userKey, args.type),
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
    execute: (args) => listUserRelationships(args.userKey),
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
    execute: (args) => listAllAccountUsers(args.query, args.maxResults),
  },
  {
    name: "listRecentlyDeletedUsers",
    description: "List user accounts deleted within the 20-day recovery window",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({}),
    execute: () => listRecentlyDeletedUsers(),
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
    execute: (args) => getUserAsNonAdmin(args.userKey),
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
    execute: (args) => getUserPhoto(args.userKey),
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
    execute: (args) => updateUserPhoto(args.userKey, args.photoBase64),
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
    execute: (args) => deleteUserPhoto(args.userKey),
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
    execute: (args) => applyDomainSecurityBaseline(args.domains, args.enforcePasswordPolicy),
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
    execute: (args) => executeOffboardingWorkflow(args.userKey, args.managerKey, args.createVaultHold, args.archiveLicense, args.dryRun),
  },
  {
    name: "listOrgUnits",
    description: "List all Organizational Units in the Directory",
    annotations: {
      readOnlyHint: true,
      destructiveHint: false
    },
    parameters: z.object({}),
    execute: () => listOrgUnits(),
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
    execute: (args) => createOrgUnit(args.name, args.parentOrgUnitPath, args.description),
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
    execute: (args) => listGroups(args.query, args.maxResults),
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
    execute: (args) => createGroup(args.email, args.name, args.description),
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
    execute: (args) => updateGroup(args.groupKey, args),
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
    execute: (args) => addGroupMember(args.groupKey, args.email, args.role),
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
    execute: (args) => removeGroupMember(args.groupKey, args.memberKey),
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
    execute: (args) => listGroupMembers(args.groupKey, args.maxResults),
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
    execute: (args) => listPolicies(args.filter, args.pageSize, args.pageToken),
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
    execute: (args) => getPolicy(args.policyName),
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
    execute: (args) => createPolicy(args.policyPayload),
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
    execute: (args) => patchPolicy(args.policyName, args.policyPayload, args.updateMask),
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
    execute: (args) => deletePolicy(args.policyName),
  },

  // --- Security & Access Management ---
  {
    name: "listBackupVerificationCodes",
    description: "List backup verification codes for a user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args) => listBackupVerificationCodes(args.userKey),
  },
  {
    name: "generateBackupVerificationCodes",
    description: "Generate new backup verification codes for a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args) => generateBackupVerificationCodes(args.userKey),
  },
  {
    name: "invalidateBackupVerificationCodes",
    description: "Invalidate all backup verification codes for a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args) => invalidateBackupVerificationCodes(args.userKey),
  },
  {
    name: "listUserOAuthTokens",
    description: "List OAuth tokens granted by a user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args) => listUserOAuthTokens(args.userKey),
  },
  {
    name: "revokeUserOAuthToken",
    description: "Revoke a specific OAuth token/application access for a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      clientId: z.string().min(1, "Client ID is required"),
    }),
    execute: (args) => revokeUserOAuthToken(args.userKey, args.clientId),
  },
  {
    name: "listAdminRoles",
    description: "List administrator roles defined for the customer",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => listAdminRoles(),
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
    execute: (args) => assignAdminRole(args.userKey, args.roleId, args.scopeType),
  },
  {
    name: "removeAdminRoleAssignment",
    description: "Remove an administrator role assignment",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      roleAssignmentId: z.string().min(1, "Role Assignment ID is required"),
    }),
    execute: (args) => removeAdminRoleAssignment(args.roleAssignmentId),
  },
  {
    name: "listUserRoleAssignments",
    description: "List all administrator role assignments for a specific user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args) => listUserRoleAssignments(args.userKey),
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
    execute: (args) => createAdminRole(args.roleName, args.description, args.privileges),
  },
  {
    name: "deleteAdminRole",
    description: "Delete a custom administrator role",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      roleId: z.string().min(1, "Role ID is required"),
    }),
    execute: (args) => deleteAdminRole(args.roleId),
  },

  // --- Device & Endpoint Management ---
  {
    name: "getMobileDevice",
    description: "Get detailed information about a mobile device",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      resourceId: z.string().min(1, "Resource ID is required"),
    }),
    execute: (args) => getMobileDevice(args.resourceId),
  },
  {
    name: "approveMobileDevice",
    description: "Approve a pending mobile device in the MDM queue",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      resourceId: z.string().min(1, "Resource ID is required"),
    }),
    execute: (args) => approveMobileDevice(args.resourceId),
  },
  {
    name: "listMobileDevices",
    description: "List mobile devices in MDM inventory (with optional query filter)",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      query: z.string().optional().describe("Search query to filter devices (e.g. email or status)"),
      maxResults: z.number().int().min(1).max(100).optional().default(100).describe("Maximum number of devices to return"),
    }),
    execute: (args) => listMobileDevices(args.query, args.maxResults),
  },
  {
    name: "listChromeOSDevices",
    description: "List all ChromeOS devices in the customer account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => listChromeOSDevices(),
  },
  {
    name: "deprovisionChromeOSDevice",
    description: "Deprovision/retire a ChromeOS device",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      deviceId: z.string().min(1, "Device ID is required"),
      deprovisionReason: z.enum(["different_model_replaced", "retire_device", "upgrade_license", "broken", "stolen"]).describe("Reason for deprovisioning"),
    }),
    execute: (args) => deprovisionChromeOSDevice(args.deviceId, args.deprovisionReason),
  },

  // --- Compliance & Audit Logs (Reports API) ---
  {
    name: "getAdminAuditLogs",
    description: "Retrieve Admin Console audit activity logs",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      maxResults: z.number().optional().default(100),
    }),
    execute: (args) => getAdminAuditLogs(args.maxResults),
  },
  {
    name: "getUserLoginActivities",
    description: "Retrieve user login activity logs",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      maxResults: z.number().optional().default(100),
    }),
    execute: (args) => getUserLoginActivities(args.userKey, args.maxResults),
  },
  {
    name: "getUserDriveActivities",
    description: "Retrieve user Drive activity logs",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      maxResults: z.number().optional().default(100),
    }),
    execute: (args) => getUserDriveActivities(args.userKey, args.maxResults),
  },
  {
    name: "getCustomerUsageReport",
    description: "Retrieve customer domain-wide Workspace product utilization reports",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      date: z.string().min(1, "Date in YYYY-MM-DD format is required"),
      parameters: z.string().optional().describe("Comma-separated list of metrics/parameters to filter"),
    }),
    execute: (args) => getCustomerUsageReport(args.date, args.parameters),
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
    execute: (args) => getUserUsageReport(args.userKey, args.date, args.parameters),
  },

  // --- Advanced Directory Settings ---
  {
    name: "listCustomSchemas",
    description: "List custom directory user schemas",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => listCustomSchemas(),
  },
  {
    name: "createCustomSchema",
    description: "Create a custom directory user schema",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      schemaName: z.string().min(1, "Schema name is required"),
      fields: z.any().describe("An array of SchemaField definitions (as JSON object or string)"),
    }),
    execute: (args) => createCustomSchema(args.schemaName, args.fields),
  },
  {
    name: "updateCustomFields",
    description: "Update custom schema field values on a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      customFields: z.any().describe("The custom fields JSON object (schema values) to update"),
    }),
    execute: (args) => updateCustomFields(args.userKey, args.customFields),
  },
  {
    name: "listResourceCalendars",
    description: "List shared resource calendars (e.g. conference rooms)",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => listResourceCalendars(),
  },
  {
    name: "createResourceCalendar",
    description: "Create a shared resource calendar (e.g. conference room)",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      resourceId: z.string().min(1, "Unique Resource ID is required"),
      resourceName: z.string().min(1, "Resource Name is required"),
      resourceType: z.string().min(1, "Resource Type is required (e.g. Conference Room)"),
    }),
    execute: (args) => createResourceCalendar(args.resourceId, args.resourceName, args.resourceType),
  },
  {
    name: "listBuildings",
    description: "List office buildings registered in the customer account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => listBuildings(),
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
    execute: (args) => createBuilding(args.buildingId, args.buildingName, args.description, args.floorNames),
  },
  {
    name: "listFeatures",
    description: "List room/resource feature amenities registered in the account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => listFeatures(),
  },
  {
    name: "createFeature",
    description: "Create/register a new resource amenity feature",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      name: z.string().min(1, "Feature name is required"),
    }),
    execute: (args) => createFeature(args.name),
  },

  // --- Licensing & Subscription Management ---
  {
    name: "listUserLicenses",
    description: "List Workspace license assignments for a user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args) => listUserLicenses(args.userKey),
  },
  {
    name: "assignLicense",
    description: "Assign a Google Workspace SKU license to a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      skuId: z.string().min(1, "SKU ID is required"),
    }),
    execute: (args) => assignLicense(args.userKey, args.skuId),
  },
  {
    name: "reclaimLicense",
    description: "Reclaim/remove a Google Workspace SKU license from a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      skuId: z.string().min(1, "SKU ID is required"),
    }),
    execute: (args) => reclaimLicense(args.userKey, args.skuId),
  },

  // --- Domain & Domain Aliases Management ---
  {
    name: "listDomains",
    description: "List verified domains and domain aliases in the customer account",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({}),
    execute: () => listDomains(),
  },
  {
    name: "getDomain",
    description: "Retrieve details of a specific verified domain",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      domainName: z.string().min(1, "Domain name is required"),
    }),
    execute: (args) => getDomain(args.domainName),
  },
  {
    name: "insertDomain",
    description: "Register a secondary domain in the customer account",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      domainName: z.string().min(1, "Domain name is required"),
    }),
    execute: (args) => insertDomain(args.domainName),
  },
  {
    name: "deleteDomain",
    description: "Delete a secondary domain from the customer account",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      domainName: z.string().min(1, "Domain name is required"),
    }),
    execute: (args) => deleteDomain(args.domainName),
  },

  // --- User Email Aliases Management ---
  {
    name: "listUserAliases",
    description: "List email aliases associated with a specific user",
    annotations: { readOnlyHint: true, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
    }),
    execute: (args) => listUserAliases(args.userKey),
  },
  {
    name: "addUserAlias",
    description: "Add a secondary email alias for a user",
    annotations: { readOnlyHint: false, destructiveHint: false },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      aliasEmail: z.string().min(1, "Alias email address is required"),
    }),
    execute: (args) => addUserAlias(args.userKey, args.aliasEmail),
  },
  {
    name: "removeUserAlias",
    description: "Remove an email alias from a user",
    annotations: { readOnlyHint: false, destructiveHint: true },
    parameters: z.object({
      userKey: z.string().min(1, "User email or ID is required"),
      aliasEmail: z.string().min(1, "Alias email address is required"),
    }),
    execute: (args) => removeUserAlias(args.userKey, args.aliasEmail),
  },
];

// Initialize and start server
const server = new FastMCP({
  name: "Google Admin MCP",
  version: "1.0.0",
  authenticate: async (request) => {
    const apiKey = process.env.MCP_API_KEY;
    if (apiKey) {
      const authHeader = request.headers['authorization'] || '';
      if (authHeader !== `Bearer ${apiKey}`) {
        throw new Error("Unauthorized");
      }
    }
    return {};
  }
});

// Register all tools
tools.forEach(tool => server.addTool(tool));

// Start the server
const port = process.env.PORT ? parseInt(process.env.PORT, 10) : null;

if (port) {
  console.error(`Starting Google Admin MCP Server in SSE mode on port ${port}...`);
  server.start({
    transportType: "sse",
    sse: {
      port: port,
      endpoint: "/sse"
    }
  });
} else {
  console.error("Starting Google Admin MCP Server in stdio mode...");
  server.start({
    transportType: "stdio",
    stdio: {
      input: process.stdin,
      output: process.stdout
    }
  });
} 