import { loadSavedCredentials, executeOffboardingWorkflow, createUserRelationship } from '../google.js';
import { google } from 'googleapis';

async function runEscalatedOffboarding() {
  const targetUser = 'suresh@demo.umstechlabs.com';
  console.log(`Starting Escalating Offboarding Flow for: ${targetUser}`);

  try {
    const auth = await loadSavedCredentials();
    const service = google.admin({ version: 'directory_v1', auth });

    // Step 1: Find manager of target user
    console.log(`\n[STEP 1] Fetching details for ${targetUser}...`);
    const userRes = await service.users.get({ userKey: targetUser });
    const user = userRes.data;
    const relations = user.relations || [];

    const managerRel = relations.find(r => r.type === 'manager');
    if (!managerRel || !managerRel.value) {
      throw new Error(`No manager listed in relations for target user ${targetUser}.`);
    }

    let currentManager = managerRel.value;
    console.log(`Listed manager for ${targetUser} is: ${currentManager}`);

    // Step 2: Query manager chain
    let activeManager = null;
    while (!activeManager) {
      console.log(`\n[STEP 2] Checking manager account status: ${currentManager}`);
      const managerRes = await service.users.get({ userKey: currentManager });
      const managerUser = managerRes.data;

      if (managerUser.suspended) {
        console.log(`Manager ${currentManager} is SUSPENDED. Escalating...`);
        const nextRelations = managerUser.relations || [];
        const nextManagerRel = nextRelations.find(r => r.type === 'manager');

        if (!nextManagerRel || !nextManagerRel.value) {
          throw new Error(`Escalation failed: Suspended manager ${currentManager} has no listed manager.`);
        }

        currentManager = nextManagerRel.value;
      } else {
        console.log(`Manager ${currentManager} is ACTIVE.`);
        activeManager = currentManager;
      }
    }

    console.log(`\nFirst active manager located: ${activeManager}`);

    // Step 3: Execute offboarding workflow (live execution, dryRun = false)
    console.log(`\n[STEP 3] Running offboarding workflow for ${targetUser} with files transferred to ${activeManager}...`);
    const offboardResult = await executeOffboardingWorkflow(targetUser, activeManager, true, true, false);
    console.log("Offboarding execution log:\n", offboardResult.content[0].text);

    // Step 4: Update archived user's referred_by relationship to the recipient manager
    console.log(`\n[STEP 4] Setting referred_by relationship on ${targetUser} to point to ${activeManager}...`);
    const relationshipResult = await createUserRelationship(targetUser, 'referred_by', activeManager);
    console.log(relationshipResult.content[0].text);

    console.log(`\nEscalating Offboarding Flow completed successfully!`);
  } catch (error) {
    console.error(`\nEscalating Offboarding Flow failed!`);
    console.error(error);
  }
}

runEscalatedOffboarding();
