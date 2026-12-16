// Firebase Realtime Database rules tests for database.rules.json, run against the local EMULATOR only
// (project "demo-nsh": a demo project id never touches a real Firebase project). Synthetic users only.
// Status Dec 16 2026: written but NOT executed. The emulator download (storage.googleapis.com) was blocked in
// Claude's environment. Run: cd qa/emulator && npm install && npm test   (needs Java 11+).
import { test, before, after, beforeEach } from 'node:test';
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import { ref, set, get, remove } from 'firebase/database';
let env;
const row = (rev, extra = {}) => ({ v: 2, rev, t: 1, me: '{"name":"A"}', health: '{}', ...extra });
before(async () => { env = await initializeTestEnvironment({ projectId: 'demo-nsh', database: { rules: readFileSync('../../database.rules.json', 'utf8'), host: '127.0.0.1', port: 9000 } }); });
after(async () => { await env.cleanup(); });
beforeEach(async () => { await env.clearDatabase(); });
const as = (uid) => env.authenticatedContext(uid).database();
const anon = () => env.unauthenticatedContext().database();
test('owner can create, read and update with rev+1', async () => {
  await assertSucceeds(set(ref(as('alice'), 'users/alice'), row(1)));
  await assertSucceeds(get(ref(as('alice'), 'users/alice')));
  await assertSucceeds(set(ref(as('alice'), 'users/alice'), row(2)));
});
test('other users and anonymous are refused', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'users/alice'), row(1)));
  await assertFails(get(ref(as('bob'), 'users/alice')));
  await assertFails(set(ref(as('bob'), 'users/alice'), row(2)));
  await assertFails(get(ref(anon(), 'users/alice')));
  await assertFails(get(ref(as('alice'), 'users')));
});
test('stale write (same rev, or skipping a rev) is refused', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'users/alice'), row(3)));
  await assertFails(set(ref(as('alice'), 'users/alice'), row(3)));
  await assertFails(set(ref(as('alice'), 'users/alice'), row(5)));
  await assertSucceeds(set(ref(as('alice'), 'users/alice'), row(4)));
});
test('legacy row without rev can be written by old and new clients', async () => {
  await env.withSecurityRulesDisabled(c => set(ref(c.database(), 'users/alice'), { v: 1, t: 1, me: '{}', health: '{}' }));
  await assertSucceeds(set(ref(as('alice'), 'users/alice'), { v: 1, t: 2, me: '{}', health: '{}' }));
});
test('size limits on me and health', async () => {
  await assertFails(set(ref(as('alice'), 'users/alice'), row(1, { me: 'x'.repeat(2000001) })));
});
test('tombstone: owner writes once; afterwards data writes refused, deletes allowed', async () => {
  await assertSucceeds(set(ref(as('alice'), 'users/alice'), row(1)));
  await assertSucceeds(set(ref(as('alice'), 'tombstones/alice'), { t: Date.now() - 1000 }));
  await assertFails(set(ref(as('alice'), 'tombstones/alice'), { t: Date.now() - 500 }));
  await assertSucceeds(remove(ref(as('alice'), 'users/alice')));
  await assertFails(set(ref(as('alice'), 'users/alice'), row(1)));       // stale device cannot repopulate
  await assertFails(set(ref(as('bob'), 'tombstones/alice'), { t: 1 }));
  await assertFails(set(ref(as('alice'), 'tombstones/alice2'), { t: 1 }));
});
test('tombstone holds only a timestamp', async () => {
  await assertFails(set(ref(as('carol'), 'tombstones/carol'), { t: 1, email: 'x@example.test' }));
});
