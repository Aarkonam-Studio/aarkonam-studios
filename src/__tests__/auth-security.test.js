/**
 * Aarkonam Studios — Firestore Security Rules Test Suite
 *
 * These tests run against the **Firebase Emulator** (Firestore + Auth) and
 * validate the rules in `firestore.rules` at runtime.
 *
 * Prerequisites (run from the repo root):
 *   1. npm install --save-dev @firebase/rules-unit-testing firebase-tools
 *   2. Ensure Java 11+ is installed (required by the Firestore emulator).
 *   3. Start the emulators:
 *        npx firebase emulators:start --only firestore,auth
 *   4. Run:
 *        npm test
 *
 * NOTE: These are RUNTIME tests. If the emulator is not running they will
 * fail to connect and MUST be treated as unverified. Static inspection never
 * substitutes for a passing emulator run.
 */
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { afterAll, beforeAll, describe, test } from 'vitest';

const PROJECT_ID = 'aarkonam-demo';

let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: { host: '127.0.0.1', port: 8080 },
    // Load the project rules explicitly so this suite is deterministic even if
    // the running emulator was started without them.
    rules: (await import('fs')).readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

/** Seed a document under a rules-disabled admin context. */
async function seed(path, data) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await setDoc(doc(ctx.firestore(), ...path), data);
  });
}

async function seedRole(uid, role, active = true) {
  await seed(['adminRoles', uid], { role, active });
}

describe('Public read access to games and projects', () => {
  test('Anonymous users can read published games and projects', async () => {
    await seed(['games', 'g1'], { title: 'G1', slug: 'g1', published: true });
    await seed(['projects', 'p1'], { title: 'P1', slug: 'p1', published: true });

    const anon = testEnv.unauthenticatedContext();
    await assertSucceeds(getDoc(doc(anon.firestore(), 'games/g1')));
    await assertSucceeds(getDoc(doc(anon.firestore(), 'projects/p1')));

    // Published-only query succeeds for anonymous visitors.
    await assertSucceeds(
      getDocs(query(collection(anon.firestore(), 'games'), where('published', '==', true)))
    );
    await assertSucceeds(
      getDocs(query(collection(anon.firestore(), 'projects'), where('published', '==', true)))
    );
  });

  test('Anonymous users cannot read unpublished games or projects', async () => {
    await seed(['games', 'gHidden'], { title: 'Hidden', slug: 'gHidden', published: false });
    await seed(['projects', 'pHidden'], { title: 'Hidden', slug: 'pHidden', published: false });

    const anon = testEnv.unauthenticatedContext();
    await assertFails(getDoc(doc(anon.firestore(), 'games/gHidden')));
    await assertFails(getDoc(doc(anon.firestore(), 'projects/pHidden')));

    // An unrestricted query that could match unpublished docs is denied.
    await assertFails(getDocs(query(collection(anon.firestore(), 'games'))));
    await assertFails(getDocs(query(collection(anon.firestore(), 'projects'))));
  });

  test('Anonymous users cannot read admin roles, enquiries, or audit logs', async () => {
    await seed(['adminRoles', 'owner-user'], { role: 'owner', active: true });
    await seed(['enquiries', 'e1'], { name: 'N', email: 'e@x.com', message: 'hello world message' });
    await seed(['auditLogs', 'a1'], { action: 'x' });

    const anon = testEnv.unauthenticatedContext();
    await assertFails(getDoc(doc(anon.firestore(), 'adminRoles/owner-user')));
    await assertFails(getDoc(doc(anon.firestore(), 'enquiries/e1')));
    await assertFails(getDoc(doc(anon.firestore(), 'auditLogs/a1')));

    const viewerRole = testEnv.authenticatedContext('viewer-user');
    await seedRole('viewer-user', 'viewer', true);
    await assertFails(getDoc(doc(viewerRole.firestore(), 'enquiries/e1')));
    await assertFails(getDoc(doc(viewerRole.firestore(), 'auditLogs/a1')));
  });
});

describe('Admin role management', () => {
  test('Ordinary authenticated user cannot create or modify admin role documents', async () => {
    await seedRole('ordinary-user', 'editor', true);
    const user = testEnv.authenticatedContext('ordinary-user');

    // Can't create a role for anyone.
    await assertFails(setDoc(doc(user.firestore(), 'adminRoles/another-user'), { role: 'admin', active: true }));
    // Can't modify or delete their own role.
    await assertFails(updateDoc(doc(user.firestore(), 'adminRoles/ordinary-user'), { role: 'owner' }));
    await assertFails(deleteDoc(doc(user.firestore(), 'adminRoles/ordinary-user')));
  });

  test('An editor cannot manage role documents or grant owner privileges', async () => {
    await seedRole('editor-user', 'editor', true);
    const editor = testEnv.authenticatedContext('editor-user');

    await assertFails(setDoc(doc(editor.firestore(), 'adminRoles/new-user'), { role: 'owner', active: true }));
    await assertFails(updateDoc(doc(editor.firestore(), 'adminRoles/other-user'), { role: 'owner', active: true }));
    await assertFails(deleteDoc(doc(editor.firestore(), 'adminRoles/other-user')));
  });

  test('An owner can manage other users role documents but not their own', async () => {
    await seedRole('owner-user', 'owner', true);
    const owner = testEnv.authenticatedContext('owner-user');

    // Owner can create and update another user's role.
    await assertSucceeds(setDoc(doc(owner.firestore(), 'adminRoles/team-member'), { role: 'editor', active: true }));
    await assertSucceeds(updateDoc(doc(owner.firestore(), 'adminRoles/team-member'), { role: 'viewer', active: true }));
    await assertSucceeds(deleteDoc(doc(owner.firestore(), 'adminRoles/team-member')));

    // Owner can never change their own role (prevents self-promotion/demotion).
    await assertFails(updateDoc(doc(owner.firestore(), 'adminRoles/owner-user'), { role: 'owner', active: false }));
    await assertFails(deleteDoc(doc(owner.firestore(), 'adminRoles/owner-user')));
  });

  test('An admin (non-owner) cannot manage role documents', async () => {
    await seedRole('admin-user', 'admin', true);
    const admin = testEnv.authenticatedContext('admin-user');
    await assertFails(setDoc(doc(admin.firestore(), 'adminRoles/someone'), { role: 'editor', active: true }));

    await assertFails(updateDoc(doc(admin.firestore(), 'adminRoles/someone'), { role: 'owner', active: true }));
  });

  test('An inactive admin role grants no admin access', async () => {
    await seedRole('inactive-user', 'admin', false);
    const user = testEnv.authenticatedContext('inactive-user');

    await assertFails(getDoc(doc(user.firestore(), 'adminRoles/inactive-user')));
    await assertFails(getDoc(doc(user.firestore(), 'enquiries/someEnquiry')));
    // Inactive roles cannot manage content either.
    await assertFails(setDoc(doc(user.firestore(), 'games/attempt'), { title: 'x', published: true }));
  });
});

describe('Role-scoped content permissions', () => {
  test('Editors can write games/projects but not admin-only collections', async () => {
    await seedRole('editor-user', 'editor', true);
    const editor = testEnv.authenticatedContext('editor-user');

    await assertSucceeds(setDoc(doc(editor.firestore(), 'games/editor-game'), { title: 'E', slug: 'e', published: true }));
    await assertSucceeds(setDoc(doc(editor.firestore(), 'projects/editor-proj'), { title: 'E', slug: 'e', published: true }));

    // teamMembers, announcements, siteSettings require admin/owner.
    await assertFails(setDoc(doc(editor.firestore(), 'teamMembers/m1'), { name: 'N' }));
    await assertFails(setDoc(doc(editor.firestore(), 'announcements/a1'), { text: 'x' }));
    await assertFails(setDoc(doc(editor.firestore(), 'siteSettings/home'), { headline: 'x' }));
  });

  test('Admins (owner/admin) can manage admin-only collections', async () => {
    await seedRole('admin-user', 'admin', true);
    const admin = testEnv.authenticatedContext('admin-user');

    await assertSucceeds(setDoc(doc(admin.firestore(), 'teamMembers/m1'), { name: 'N', published: true }));
    await assertSucceeds(setDoc(doc(admin.firestore(), 'announcements/a1'), { text: 'x', published: true }));
    await assertSucceeds(setDoc(doc(admin.firestore(), 'siteSettings/home'), { headline: 'x' }));

    const owner = testEnv.authenticatedContext('owner-user');
    await seedRole('owner-user', 'owner', true);
    await assertSucceeds(setDoc(doc(owner.firestore(), 'siteSettings/home'), { headline: 'y' }));
  });

  test('Viewers are read-only', async () => {
    await seedRole('viewer-user', 'viewer', true);
    const viewer = testEnv.authenticatedContext('viewer-user');

    await assertSucceeds(getDoc(doc(viewer.firestore(), 'games/g1')));
    await assertFails(setDoc(doc(viewer.firestore(), 'games/viewer-write'), { title: 'x', published: true }));
    await assertFails(updateDoc(doc(viewer.firestore(), 'games/g1'), { published: false }));
  });
});

describe('Enquiries', () => {
  test('Public users can submit valid enquiries but not read them', async () => {
    const anon = testEnv.unauthenticatedContext();
    await assertSucceeds(
      setDoc(doc(anon.firestore(), 'enquiries/new1'), {
        name: 'Ada',
        email: 'ada@example.com',
        message: 'This is a sufficiently long enquiry message.'
      })
    );
    await assertFails(getDoc(doc(anon.firestore(), 'enquiries/new1')));
  });

  test('Malformed enquiries are rejected', async () => {
    const anon = testEnv.unauthenticatedContext();
    await assertFails(
      setDoc(doc(anon.firestore(), 'enquiries/bad'), {
        name: '',
        email: 'not-an-email',
        message: 'short'
      })
    );
  });
});
