import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const managerPassword = process.env.DEMO_MANAGER_PASSWORD;

const employeePassword = process.env.DEMO_EMPLOYEE_PASSWORD;

const baseUrl = process.env.TEST_APP_URL || 'http://localhost:3000';

if (!url || !key || !managerPassword || !employeePassword) {
  throw new Error('Missing authentication test environment variables.');
}

let passed = 0;

function pass(message) {
  passed++;
  console.log(`[PASS] ${message}`);
}

function createTestClient() {
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

async function assertRedirect(path, destination) {
  const response = await fetch(new URL(path, baseUrl), {
    redirect: 'manual',
    cache: 'no-store',
  });

  assert.ok(
    [301, 302, 303, 307, 308].includes(response.status),
    `Expected redirect for ${path}, received ${response.status}`,
  );

  const location = response.headers.get('location');

  assert.ok(location, 'Missing redirect location');

  assert.equal(new URL(location, baseUrl).pathname, destination);
}

async function signIn(email, password) {
  const client = createTestClient();

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  assert.ifError(error);
  assert.ok(data.user);
  assert.ok(data.session);

  return {
    client,
    user: data.user,
  };
}

async function verify() {
  // Application route tests.

  await assertRedirect('/', '/login');
  pass('Anonymous root request redirects to login');

  await assertRedirect('/manager', '/login');
  pass('Anonymous manager route access blocked');

  await assertRedirect('/employee', '/login');
  pass('Anonymous employee route access blocked');

  const loginResponse = await fetch(new URL('/login', baseUrl), {
    redirect: 'manual',
    cache: 'no-store',
  });

  assert.equal(loginResponse.status, 200);
  pass('Login page is publicly accessible');

  // Invalid credential test.

  const invalidClient = createTestClient();

  const invalidLogin = await invalidClient.auth.signInWithPassword({
    email: 'manager@crystalpeople.example',
    password: `invalid-${crypto.randomUUID()}`,
  });

  assert.ok(invalidLogin.error);
  assert.equal(invalidLogin.data.session, null);

  pass('Invalid credentials rejected');

  // Manager identity and role.

  const manager = await signIn('manager@crystalpeople.example', managerPassword);

  pass('Manager credentials accepted');

  const managerIdentity = await manager.client.auth.getUser();

  assert.ifError(managerIdentity.error);
  assert.equal(managerIdentity.data.user?.id, manager.user.id);

  pass('Manager identity verified');

  const managerProfile = await manager.client
    .from('profiles')
    .select('id, role')
    .eq('id', manager.user.id)
    .single();

  assert.ifError(managerProfile.error);
  assert.equal(managerProfile.data.role, 'manager');

  pass('Manager role retrieved from database');

  // Employee identity and role.

  const employee = await signIn('employee001@crystalpeople.example', employeePassword);

  pass('Employee credentials accepted');

  const employeeIdentity = await employee.client.auth.getUser();

  assert.ifError(employeeIdentity.error);
  assert.equal(employeeIdentity.data.user?.id, employee.user.id);

  pass('Employee identity verified');

  const employeeProfile = await employee.client
    .from('profiles')
    .select('id, role')
    .eq('id', employee.user.id)
    .single();

  assert.ifError(employeeProfile.error);
  assert.equal(employeeProfile.data.role, 'employee');

  pass('Employee role retrieved from database');

  // Verify employee cannot retrieve manager profile.

  const unauthorizedProfile = await employee.client
    .from('profiles')
    .select('id, role')
    .eq('id', manager.user.id);

  assert.ifError(unauthorizedProfile.error);
  assert.equal(unauthorizedProfile.data.length, 0);

  pass('Employee cannot retrieve manager profile');

  // Verify local sign-out.

  const employeeLogout = await employee.client.auth.signOut({
    scope: 'local',
  });

  assert.ifError(employeeLogout.error);

  const employeeSession = await employee.client.auth.getSession();

  assert.ifError(employeeSession.error);
  assert.equal(employeeSession.data.session, null);

  pass('Employee local session cleared on logout');

  const managerLogout = await manager.client.auth.signOut({
    scope: 'local',
  });

  assert.ifError(managerLogout.error);

  const managerSession = await manager.client.auth.getSession();

  assert.ifError(managerSession.error);
  assert.equal(managerSession.data.session, null);

  pass('Manager local session cleared on logout');

  console.log('\n===== AUTH VERIFICATION PASSED =====');
  console.log(`Passed: ${passed}`);
  console.log('Failed: 0');
}

verify().catch((error) => {
  console.error('[FAIL]', error.message);
  console.error(`Passed before failure: ${passed}`);
  process.exitCode = 1;
});
