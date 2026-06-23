# Google Admin MCP Server - User Directory & Orchestration Implementation Plan

This implementation plan outlines the custom functions to be added directly to the MCP codebase. It covers core user directory management capabilities of the Google Admin SDK Directory API, alongside two advanced orchestration tools for Multi-Domain Management and Offboarding at Scale.

> [!IMPORTANT]
> **No Code Changes:** Per instructions, this is a planning document only. No existing code in [main.js](file:///D:/Python%20Workspace/UMS-MCP-GeminiEnterpeises/google-admin-mcp-local/main.js) or [google.js](file:///D:/Python%20Workspace/UMS-MCP-GeminiEnterpeises/google-admin-mcp-local/google.js) is modified in this phase.

---

## 1. Tool Status Catalog

### 1.1 Already Implemented Tools (Phase 0)
These tools are already active in the codebase and run under the existing `admin.directory.user` scope.

| Tool Name | Directory API Endpoint | Brief Description & Use Case |
| :--- | :--- | :--- |
| `listUsers` | `users.list(domain)` | **Retrieve all users in a domain.** Lists up to 10 users with email and full name. |
| `addUser` | `users.insert()` | **Create a user account.** Provisions a new user with a generated secure password and forces reset at next login. |
| `suspendUser` | `users.update()` | **Suspend a user account.** Disables account access under the update endpoint. |
| `unsuspendUser` | `users.update()` | **Restore a suspended user.** Restores account access under the update endpoint. |
| `getUser` | `users.get()` | **Retrieve a user.** Fetches comprehensive details including 2FA, last login, and OU. |

---

### 1.2 Proposed Directory API Tools
These tools will be added directly as new custom functions inside `google.js` and registered in `main.js`. They run under the existing `admin.directory.user` scope.

#### User Account Mutations
| Proposed Tool | Directory API Endpoint | Brief Description & Use Case |
| :--- | :--- | :--- |
| `updateUser` | `users.update()` / `users.patch()` | **Update a user account.** Updates user names, organizational units, or password requirements. |
| `makeUserAdmin` | `users.update()` | **Make a user an administrator.** Modifies the `isAdmin` boolean flag on the user account to grant admin rights. |
| `deleteUser` | `users.delete()` | **Delete a user account.** Permanently deletes the user account from the directory. |
| `undeleteUser` | `users.undelete()` | **Undelete a user account.** Restores a recently deleted user account (must be done within 20 days of deletion). |

#### Relationship Management
| Proposed Tool | Directory API Endpoint | Brief Description & Use Case |
| :--- | :--- | :--- |
| `createUserRelationship` | `users.update()` / relations | **Create a relationship between users.** Creates a relationship link (such as a Manager, Assistant, or Partner definition) linking two directory users. |
| `updateUserRelationship` | `users.update()` / relations | **Update user relationship.** Modifies the type or email value of an existing user relationship link. |
| `deleteUserRelationship` | `users.update()` / relations | **Remove user relationship.** Clears a specific relationship association from a user's directory profile. |

#### Advanced Listing & Restricted Reading
| Proposed Tool | Directory API Endpoint | Brief Description & Use Case |
| :--- | :--- | :--- |
| `listAllAccountUsers` | `users.list(customer)` | **Retrieve all account users.** Lists all user accounts registered across all domains under the customer account. |
| `listRecentlyDeletedUsers` | `users.list(showDeleted)` | **Retrieve recently deleted users.** Lists users deleted within the 20-day recovery window. |
| `getUserAsNonAdmin` | `users.get()` | **Retrieve a user as a non-administrator.** Fetches basic profile fields that are visible to standard non-admin accounts. |

#### Profile Photo Management
| Proposed Tool | Directory API Endpoint | Brief Description & Use Case |
| :--- | :--- | :--- |
| `getUserPhoto` | `users.photos.get()` | **Retrieve a user's photo.** Fetches the user's profile photo in base64 format. |
| `updateUserPhoto` | `users.photos.update()` | **Update a user's photo.** Uploads a new profile photo (takes a base64 encoded image string). |
| `deleteUserPhoto` | `users.photos.delete()` | **Delete a user's photo.** Removes the profile photo from the user's account. |

---

### 1.3 Proposed Advanced Orchestration Tools
These tools combine multiple API calls in sequence with conditional logic to handle complex admin workflows.

#### 🌐 `applyDomainSecurityBaseline` (Multi-Domain / MSP Management)
- **Description & Use Case:** Allows administrators/MSPs to enforce password policy baselines, audit Multi-Factor Authentication (MFA) status, and export a domain-by-domain security compliance scorecard.
- **Workflow Sequence:**
  1. Calls `domains.list()` to fetch all primary and secondary client domains.
  2. Iterates across each domain to list user accounts.
  3. Audits the MFA enrollment status (`isEnrolledIn2Sv`) of each user.
  4. Enforces/updates standard password baseline configurations on the domains/users.
  5. Computes compliance percentages and compiles an aggregate markdown scorecard.
- **Complexity:** ⭐⭐⭐⭐⭐

#### 🚨 `executeOffboardingWorkflow` (Offboarding at Scale)
- **Description & Use Case:** Coordinates a complete account deprovisioning workflow during departures, restructuring, or closures. Includes a strict **Dry-Run Mode** to review actions before committing changes.
- **Workflow Sequence:**
  1. **Dry-Run Check:** If `dryRun: true`, runs validations, checks user/manager existence, and maps expected operations without executing mutations.
  2. **Suspend Account:** Calls Directory API `users.update()` to set `suspended: true`.
  3. **Transfer Drive Files:** Initiates a Google Drive Data Transfer job to migrate document ownership to their designated manager.
  4. **Preserve Mail in Vault:** Calls Vault API to create a legal hold and archive the user's mailbox.
  5. **Remove from Groups:** Queries all groups the user belongs to and deletes group memberships.
  6. **Revoke Mobile Devices:** Unregisters and clears corporate mobile profiles associated with the user's account.
  7. **Archive Account:** Reclaims their active Google Workspace license and assigns an Archived User (AU) SKU.
- **Complexity:** ⭐⭐⭐⭐⭐

---

## 2. API Scope Expansion Requirements

While the core directory tools run under the existing scope, the advanced orchestration tools require permissions across multiple Google Workspace API surfaces:

```javascript
const REQUIRED_ORCHESTRATION_SCOPES = [
  // --- Core Directory & OUs ---
  'https://www.googleapis.com/auth/admin.directory.user',                 // Suspend user, update admin status, profiles
  'https://www.googleapis.com/auth/admin.directory.domain',               // Retrieve domains list (listDomains)
  'https://www.googleapis.com/auth/admin.directory.group.member',         // Batch remove user group memberships
  'https://www.googleapis.com/auth/admin.directory.device.mobile.action', // Revoke/wipe corporate devices
  
  // --- Drive Data Transfer ---
  'https://www.googleapis.com/auth/admin.datatransfer',                  // Initiate Drive file transfers to managers
  
  // --- Licensing ---
  'https://www.googleapis.com/auth/apps.licensing',                       // Reclaim license & assign Archived User (AU) SKU
  
  // --- Google Vault ---
  'https://www.googleapis.com/auth/ediscovery',                           // Create Vault holds and export mailbox archives
];
```

---

## 3. Technical Implementation Details

All tools will be implemented within the existing [google.js](file:///D:/Python%20Workspace/UMS-MCP-GeminiEnterpeises/google-admin-mcp-local/google.js) implementation module and registered as FastMCP tools inside [main.js](file:///D:/Python%20Workspace/UMS-MCP-GeminiEnterpeises/google-admin-mcp-local/main.js).

### 3.1 File Structure Changes

```
google-admin-mcp-local/
├── main.js                 # Register 14 custom tools with Zod parameters
├── google.js              # Implement Directory API handlers and orchestration workflows
├── package.json
└── IMPLEMENTATION_PLAN.md  # This document
```

### 3.2 Zod Schemas for Custom Tools

* **`updateUser`**:
  ```javascript
  z.object({
    userKey: z.string().min(1, "Email or ID is required"),
    givenName: z.string().optional(),
    familyName: z.string().optional(),
    orgUnitPath: z.string().optional(),
  })
  ```
* **`makeUserAdmin`**:
  ```javascript
  z.object({
    userKey: z.string().min(1, "Email or ID is required"),
    isAdmin: z.boolean(),
  })
  ```
* **`createUserRelationship`**:
  ```javascript
  z.object({
    userKey: z.string().min(1, "Email or ID is required"),
    type: z.enum(["manager", "assistant", "referred_by", "partner"]),
    value: z.string().email("Relation must be a valid email address"),
  })
  ```
* **`updateUserRelationship`**:
  ```javascript
  z.object({
    userKey: z.string().min(1, "Email or ID is required"),
    type: z.enum(["manager", "assistant", "referred_by", "partner"]),
    value: z.string().email("New relation email is required"),
  })
  ```
* **`updateUserPhoto`**:
  ```javascript
  z.object({
    userKey: z.string().min(1, "Email or ID is required"),
    photoBase64: z.string().min(1, "Base64 encoded image string is required"),
  })
  ```
* **`applyDomainSecurityBaseline`**:
  ```javascript
  z.object({
    domains: z.array(z.string()).optional(), // Target specific domains (defaults to all if empty)
    enforcePasswordPolicy: z.boolean().default(false),
  })
  ```
* **`executeOffboardingWorkflow`**:
  ```javascript
  z.object({
    userKey: z.string().email("Offboarded user must be a valid email"),
    managerKey: z.string().email("Manager must be a valid email to receive Drive files"),
    createVaultHold: z.boolean().default(true),
    archiveLicense: z.boolean().default(true),
    dryRun: z.boolean().default(true), // Defaults to true for safety
  })
  ```

---

## 4. Verification Plan

When implementation begins, verification of the tools will follow a structured protocol:

### 4.1 Connection Test
Run the connection check to verify the authorized client is responsive:
```powershell
node scripts/test-connection.js
```

### 4.2 Manual Verification Checklist
1. **Create & Delete Lifecycle:**
   - Run `addUser` to provision a test user.
   - Run `deleteUser` on the created account, then run `listRecentlyDeletedUsers` to verify it appears in the trash bin.
   - Run `undeleteUser` to restore the account and verify status.
   
2. **Relationships Verification:**
   - Create a relation using `createUserRelationship` between two test accounts.
   - Retrieve the user via `getUser` and confirm the relationship appears in the profile.
   - Update it using `updateUserRelationship` to point to a new user, and verify.
   - Clear it using `deleteUserRelationship` and confirm removal.

3. **Photo Verification:**
   - Upload a small placeholder base64 photo using `updateUserPhoto`.
   - Read it back using `getUserPhoto` to confirm image bytes match.
   - Run `deleteUserPhoto` and check that the user's photo is cleared.

4. **Security Baseline Test:**
   - Execute `applyDomainSecurityBaseline` with `enforcePasswordPolicy: false`.
   - Confirm that the output scorecard lists all domains and compiles correct MFA percentages.
   
5. **Orchestrated Offboarding Dry-Run:**
   - Run `executeOffboardingWorkflow` with `dryRun: true` for a test user.
   - Verify that the response includes a detailed checklist of proposed actions (Suspension, Groups to remove from, Device count to revoke, Vault hold status) and that no real writes occur in Google Admin.
