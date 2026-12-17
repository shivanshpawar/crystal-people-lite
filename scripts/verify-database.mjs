import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const managerPassword = process.env.DEMO_MANAGER_PASSWORD;
const employeePassword = process.env.DEMO_EMPLOYEE_PASSWORD;

if (!url || !key || !managerPassword || !employeePassword) {
  throw new Error('Missing database verification environment variables.');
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

async function signIn(email, password) {
  const client = createTestClient();

  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });

  assert.ifError(error);
  assert.ok(data.user);

  return {
    client,
    user: data.user,
  };
}

function pass(message) {
  console.log(`[PASS] ${message}`);
}

async function verify() {
  const anonymous = createTestClient();

  const anonymousProfiles = await anonymous.from('profiles').select('id');

  assert.ok(anonymousProfiles.error || anonymousProfiles.data?.length === 0);

  pass('Anonymous profile access blocked');

  const anonymousReviews = await anonymous.from('reviews').select('id');

  assert.ok(anonymousReviews.error || anonymousReviews.data?.length === 0);

  pass('Anonymous review access blocked');

  const manager = await signIn('manager@crystalpeople.example', managerPassword);

  pass('Manager authentication');

  const employee = await signIn('employee001@crystalpeople.example', employeePassword);

  pass('Employee authentication');

  const managerProfiles = await manager.client
    .from('profiles')
    .select('id, role, employee_code')
    .eq('role', 'employee');

  assert.ifError(managerProfiles.error);
  assert.equal(managerProfiles.data.length, 20);

  pass('Manager can view all 20 employees');

  const employeeProfiles = await employee.client.from('profiles').select('id, role');

  assert.ifError(employeeProfiles.error);
  assert.equal(employeeProfiles.data.length, 1);
  assert.equal(employeeProfiles.data[0].id, employee.user.id);
  assert.equal(employeeProfiles.data[0].role, 'employee');

  pass('Employee can only view their own profile');

  const managerReviews = await manager.client.from('reviews').select('*');

  assert.ifError(managerReviews.error);
  assert.equal(managerReviews.data.length, 112);

  pass('Manager can view all 112 seeded reviews');

  const employeeReviews = await employee.client.from('reviews').select('*');

  assert.ifError(employeeReviews.error);
  assert.equal(employeeReviews.data.length, 6);

  assert.ok(employeeReviews.data.every((review) => review.employee_id === employee.user.id));

  pass('Employee can only view their own six reviews');

  const anotherEmployee = managerProfiles.data.find((profile) => profile.id !== employee.user.id);

  assert.ok(anotherEmployee);

  const unauthorizedReviews = await employee.client
    .from('reviews')
    .select('*')
    .eq('employee_id', anotherEmployee.id);

  assert.ifError(unauthorizedReviews.error);
  assert.equal(unauthorizedReviews.data.length, 0);

  pass('Cross-employee review access blocked');

  const roleEscalation = await employee.client
    .from('profiles')
    .update({ role: 'manager' })
    .eq('id', employee.user.id);

  assert.ok(roleEscalation.error);

  pass('Employee role escalation blocked');

  const existingReview = employeeReviews.data[0];

  const unauthorizedInsert = await employee.client.from('reviews').insert({
    employee_id: employee.user.id,
    manager_id: manager.user.id,
    review_month: existingReview.review_month,
    output_quality: 5,
    attendance: 5,
    teamwork: 5,
    comment: 'Unauthorized test review',
  });

  assert.equal(unauthorizedInsert.error?.code, '42501');

  pass('Employee review creation blocked');

  const unauthorizedUpdate = await employee.client
    .from('reviews')
    .update({ output_quality: 5 })
    .eq('id', existingReview.id);

  assert.ok(unauthorizedUpdate.error);

  pass('Employee review modification blocked');

  const unauthorizedDelete = await employee.client
    .from('reviews')
    .delete()
    .eq('id', existingReview.id);

  assert.ok(unauthorizedDelete.error);

  pass('Employee review deletion blocked');

  const duplicateReview = await manager.client.from('reviews').insert({
    employee_id: existingReview.employee_id,
    manager_id: manager.user.id,
    review_month: existingReview.review_month,
    output_quality: 4,
    attendance: 4,
    teamwork: 4,
    comment: 'Duplicate review constraint test',
  });

  assert.equal(duplicateReview.error?.code, '23505');

  pass('Duplicate monthly review rejected');

  const invalidReview = await manager.client.from('reviews').insert({
    employee_id: existingReview.employee_id,
    manager_id: manager.user.id,
    review_month: existingReview.review_month,
    output_quality: 6,
    attendance: 4,
    teamwork: 4,
    comment: 'Invalid score constraint test',
  });

  assert.equal(invalidReview.error?.code, '23514');

  pass('Invalid performance score rejected');

  console.log('\n===== DATABASE VERIFICATION PASSED =====');
}

verify().catch((error) => {
  console.error('[FAIL]', error.message);
  process.exitCode = 1;
});
