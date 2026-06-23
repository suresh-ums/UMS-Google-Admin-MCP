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