import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const base = URL.parse(process.env.TEST_APP_URL || 'http://localhost:3000');
const writeTest = process.env.API_TEST_WRITE === 'fictional';
const sessions = [];
let passed = 0;
let skipped = 0;
let active = 'Test configuration';
let httpFailure = '';

const me = '/api/me';
const directory = '/api/manager/employees';
const overview = '/api/manager/overview';
const submit = '/api/manager/reviews';
const personal = '/api/employee/reviews';
const history = (id) => `${directory}/${id}/reviews`;
const routeLabel = (path) =>
  path.endsWith('/reviews') && path.startsWith(directory) ? history('[employeeId]') : path;

async function test(name, check) {
  active = name;
  httpFailure = '';
  const result = await check();
  passed++;
  console.log(`[PASS] ${name}`);
  return result;
}

function sessionClient(jar) {
  return createServerClient(url, key, {
    cookies: {
      getAll: () => Array.from(jar, ([name, value]) => ({ name, value })),
      setAll: (changes) => {
        for (const { name, value, options } of changes) {
          if (!value || options.maxAge === 0) jar.delete(name);
          else jar.set(name, value);
        }
      },
    },
  });
}

async function login(account, password) {
  const jar = new Map();
  const { data, error } = await sessionClient(jar).auth.signInWithPassword({
    email: `${account}@crystalpeople.example`,
    password,
  });
  assert.ifError(error);
  assert.ok(data.user && jar.size);
  sessions.push(jar);
  return { jar, id: data.user.id };
}

function applySetCookies(jar, headers) {
  for (const header of headers.getSetCookie()) {
    const [pair, ...attributes] = header.split(';');
    const [cookie] = parseCookieHeader(pair);
    if (!cookie) continue;
    const expired = attributes.some((attribute) => {
      const [name, value] = attribute.trim().split('=');
      if (name.toLowerCase() === 'max-age') return Number(value) <= 0;
      return name.toLowerCase() === 'expires' && Date.parse(value) <= Date.now();
    });
    if (expired || !cookie.value) jar.delete(cookie.name);
    else jar.set(cookie.name, cookie.value);
  }
}

async function api(session, path, expected = 200, code, init = {}) {
  const headers = new Headers(init.headers);
  if (session) {
    headers.set(
      'cookie',
      Array.from(session.jar, ([name, value]) => serializeCookieHeader(name, value, {})).join('; '),
    );
  }
  const response = await fetch(new URL(path, base), {
    ...init,
    headers,
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  });
  if (session) applySetCookies(session.jar, response.headers);
  if (response.status !== expected)
    httpFailure = `Expected HTTP ${expected}, received ${response.status}`;
  assert.equal(response.status, expected);
  const cache = response.headers.get('cache-control') ?? '';
  assert.match(cache, /\bprivate\b/i);
  assert.match(cache, /\bno-store\b/i);
  assert.equal(response.headers.has('access-control-allow-origin'), false);
  assert.match(response.headers.get('content-type') ?? '', /^application\/json\b/i);
  const body = await response.json();
  assert.equal(body.success, response.ok);
  if (!response.ok) {
    assert.deepEqual(Object.keys(body).sort(), ['error', 'success']);
    assert.deepEqual(Object.keys(body.error).sort(), ['code', 'message']);
    assert.equal(body.error.code, code);
    assert.ok(body.error.message);
  } else {
    assert.deepEqual(Object.keys(body).sort(), ['data', 'success']);
  }
  return body.data;
}

function post(session, body, status, code, headers = {}) {
  const stream = body instanceof ReadableStream;
  return api(session, submit, status, code, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8', Origin: base.origin, ...headers },
    body: stream || typeof body === 'string' ? body : JSON.stringify(body),
    ...(stream ? { duplex: 'half' } : {}),
  });
}

const profileKeys = ['department', 'employeeCode', 'fullName', 'id', 'jobTitle'];
const scoreKeys = ['outputQuality', 'attendance', 'teamwork'];
const summaryKeys = ['id', 'reviewMonth', ...scoreKeys, 'overallRating'];
const reviewKeys = [...summaryKeys, 'employeeId', 'comment', 'createdAt', 'updatedAt'].sort();

function checkProfile(profile, id, role, employeeCode) {
  assert.deepEqual(Object.keys(profile).sort(), [...profileKeys, 'role']);
  assert.equal(profile.id, id);
  assert.equal(profile.role, role);
  assert.equal(profile.employeeCode, employeeCode);
  for (const field of profileKeys) assert.ok(profile[field]?.trim());
}

function checkScore(review) {
  for (const field of scoreKeys) {
    assert.ok(Number.isInteger(review[field]) && review[field] >= 1 && review[field] <= 5);
  }
  const total = review.outputQuality + review.attendance + review.teamwork;
  assert.equal(review.overallRating, Math.round((total * 100) / 3) / 100);
}

function checkReviews(data, id) {
  assert.equal(data.employee.id, id);
  assert.ok(data.reviews.length > 0);
  let previous = null;
  for (const review of data.reviews) {
    assert.deepEqual(Object.keys(review).sort(), reviewKeys);
    assert.equal(review.employeeId, id);
    assert.match(review.reviewMonth, /^\d{4}-\d\d$/);
    assert.ok(!previous || previous > review.reviewMonth);
    previous = review.reviewMonth;
    assert.ok(
      review.comment.trim() && Date.parse(review.createdAt) && Date.parse(review.updatedAt),
    );
    checkScore(review);
  }
}

function checkPersonal(data, account) {
  checkReviews(data, account.id);
  assert.deepEqual(data.latestReview, data.reviews[0]);
  assert.deepEqual(
    data.trend,
    data.reviews
      .map(({ reviewMonth, outputQuality, attendance, teamwork, overallRating }) => ({
        month: reviewMonth,
        outputQuality,
        attendance,
        teamwork,
        overallRating,
      }))
      .reverse(),
  );
}

function checkOverview(metrics, list) {
  const reviews = list.employees.flatMap((entry) => (entry.review ? [entry.review] : []));
  const pending = list.employees.filter((entry) => !entry.review);
  assert.equal(metrics.month, list.month);
  assert.equal(metrics.totalEmployees, list.count);
  assert.equal(metrics.completedReviews, reviews.length);
  assert.equal(metrics.pendingReviews, pending.length);
  assert.equal(
    metrics.completionPercentage,
    list.count ? Math.round((reviews.length * 10000) / list.count) / 100 : 0,
  );
  assert.deepEqual(
    metrics.pendingEmployees,
    pending.map(({ id, fullName, employeeCode, department, jobTitle }) => ({
      id,
      fullName,
      employeeCode,
      department,
      jobTitle,
    })),
  );
  const average = (scores) =>
    scores.length
      ? Math.round((scores.reduce((a, b) => a + b, 0) * 100) / scores.length) / 100
      : null;
  assert.equal(
    metrics.averageOverallRating,
    average(reviews.flatMap((review) => scoreKeys.map((key) => review[key]))),
  );
  for (const key of scoreKeys) {
    const field = 'average' + key[0].toUpperCase() + key.slice(1);
    assert.equal(metrics[field], average(reviews.map((review) => review[key])));
  }
  assert.equal(metrics.trend.length, 6);
  const date = new Date(list.month + '-01T00:00:00Z');
  for (const point of metrics.trend.toReversed()) {
    assert.equal(point.month, date.toISOString().slice(0, 7));
    date.setUTCMonth(date.getUTCMonth() - 1);
  }
  for (const [key, value] of Object.entries(metrics.trend.at(-1)))
    assert.equal(value, metrics[key]);
}

// Only this cleanup routine has privileged access. A lost POST response can still
// be matched by its unpredictable marker and the exact verified participants/month.
async function cleanup(reviewId, employeeId, managerId, month, marker) {
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const match = {
    employee_id: employeeId,
    manager_id: managerId,
    review_month: month + '-01',
    comment: marker,
  };
  const found = await admin.from('reviews').select('id').match(match).maybeSingle();
  assert.ifError(found.error);
  if (!reviewId && !found.data) return;
  if (reviewId) assert.equal(found.data?.id, reviewId);
  const id = found.data.id;
  const removed = await admin
    .from('reviews')
    .delete()
    .eq('id', id)
    .match(match)
    .select('id')
    .single();
  assert.ifError(removed.error);
  assert.equal(removed.data.id, id);
  console.log('[FIXTURE] Removed only the temporary review.');
}

async function verifyCreation(manager, employee, other, metrics, list, before, otherBefore) {
  if (!writeTest) {
    skipped += 5;
    console.log(
      '[SKIP] Five creation and restoration checks require explicit fictional project opt-in.',
    );
    return;
  }
  const month = list.month;
  active = 'Unused employee-month and cleanup prerequisites';
  assert.ok(process.env.SUPABASE_SECRET_KEY);
  assert.equal(list.employees.find((entry) => entry.id === employee.id)?.status, 'pending');
  assert.ok(!before.reviews.some((review) => review.reviewMonth === month));
  const marker = `Temporary API verification ${randomUUID()}`;
  const input = {
    employeeId: employee.id,
    reviewMonth: month,
    outputQuality: 1,
    attendance: 4,
    teamwork: 5,
    comment: marker,
  };
  let created;
  try {
    await test('Manager submits a new monthly review (201) with trimmed comment and calculated rating', async () => {
      created = await post(manager, { ...input, comment: `  ${marker}  ` }, 201);
      console.log('[FIXTURE] Created one temporary review.');
      assert.deepEqual(Object.keys(created).sort(), reviewKeys);
      assert.deepEqual(created, {
        ...input,
        id: created.id,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
        overallRating: 3.33,
      });
    });
    await test('New review appears first in the intended employee history and trend', async () => {
      const updated = await api(employee, personal);
      checkPersonal(updated, employee);
      assert.deepEqual(updated.reviews, [created, ...before.reviews]);
    });
    await test('Overview and directory reflect exactly one additional completion', async () => {
      const updated = await api(manager, overview + '?month=' + month);
      const directoryAfter = await api(manager, directory + '?month=' + month);
      checkOverview(updated, directoryAfter);
      assert.equal(updated.completedReviews, metrics.completedReviews + 1);
      assert.equal(updated.pendingReviews, metrics.pendingReviews - 1);
      assert.equal(
        directoryAfter.employees.find((entry) => entry.id === employee.id)?.review?.id,
        created.id,
      );
    });
    await test('Other employee cannot see the new review', async () => {
      assert.deepEqual(await api(other, personal), otherBefore);
      await api(other, personal + '?employeeId=' + employee.id, 400, 'VALIDATION_ERROR');
    });
  } finally {
    try {
      await cleanup(created?.id, employee.id, manager.id, month, marker);
    } catch (error) {
      console.error(
        '[FAIL] Temporary review cleanup could not be confirmed. Check the test dataset.',
      );
      throw error;
    }
  }
  await test('Employee history and manager metrics restored after cleanup', async () => {
    assert.deepEqual(await api(employee, personal), before);
    assert.deepEqual(await api(manager, overview + '?month=' + month), metrics);
  });
}

async function verify() {
  assert.ok(url && key && process.env.DEMO_MANAGER_PASSWORD && process.env.DEMO_EMPLOYEE_PASSWORD);
  assert.ok(base);
  assert.ok(
    ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) &&
      ['http:', 'https:'].includes(base.protocol),
  );
  assert.ok(!base.username && !base.password);

  for (const path of [me, overview, directory, history(randomUUID()), personal, submit]) {
    await test(`Anonymous access denied on ${path === submit ? 'POST' : 'GET'} ${routeLabel(path)}`, () =>
      path === submit
        ? post(null, {}, 401, 'UNAUTHENTICATED')
        : api(null, path, 401, 'UNAUTHENTICATED'));
  }

  active = 'Sign in three independent Supabase SSR sessions';
  const manager = await login('manager', process.env.DEMO_MANAGER_PASSWORD);
  const first = await login('employee001', process.env.DEMO_EMPLOYEE_PASSWORD);
  const second = await login('employee013', process.env.DEMO_EMPLOYEE_PASSWORD);
  assert.equal(new Set([manager.id, first.id, second.id]).size, 3);

  for (const [account, role, code] of [
    [manager, 'manager', 'MGR001'],
    [first, 'employee', 'EMP001'],
    [second, 'employee', 'EMP013'],
  ]) {
    await test(`Verified ${role} identity, profile and field selection for ${code}`, async () => {
      checkProfile(await api(account, me), account.id, role, code);
    });
  }

  const list =
    await test('Directory is complete, ordered and defaults to the Kolkata month', async () => {
      const result = await api(manager, directory);
      const now = new Date();
      const year = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', year: 'numeric' });
      const month = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata', month: '2-digit' });
      assert.equal(result.month, year + '-' + month);
      assert.equal(result.count, 20);
      assert.equal(result.totalEmployees, result.count);
      assert.equal(result.employees.length, result.count);
      let previous = '';
      for (const row of result.employees) {
        assert.deepEqual(Object.keys(row).sort(), [...profileKeys, 'review', 'status']);
        assert.ok(row.employeeCode > previous);
        previous = row.employeeCode;
        assert.equal(row.status, row.review ? 'completed' : 'pending');
        if (row.review) {
          assert.deepEqual(Object.keys(row.review).sort(), summaryKeys.toSorted());
          assert.equal(row.review.reviewMonth, result.month);
          checkScore(row.review);
        } else assert.equal(row.review, null);
      }
      return result;
    });

  const metrics =
    await test('Manager overview counts, averages, queue and six-month trend agree with directory', async () => {
      const result = await api(manager, overview);
      checkOverview(result, list);
      return result;
    });

  const target = list.employees.find((entry) => entry.id === first.id);
  for (const [name, filters, expected] of [
    ['Case-insensitive name', { search: target.fullName.toUpperCase() }, [target]],
    ['Case-insensitive code', { search: target.employeeCode.toLowerCase() }, [target]],
    [
      'Combined search, department and status',
      { search: 'emp', department: target.department, status: target.status, month: list.month },
      list.employees.filter(
        (row) => row.department === target.department && row.status === target.status,
      ),
    ],
    ['Pending queue', { status: 'pending' }, list.employees.filter((row) => !row.review)],
    ['Literal search metacharacters', { search: '%,*' }, []],
  ]) {
    await test(name + ' filter and count', async () => {
      const result = await api(manager, directory + '?' + new URLSearchParams(filters));
      assert.deepEqual(result, { ...list, employees: expected, count: expected.length });
    });
  }

  await test('Empty historical month preserves pending employees and null scores', async () => {
    const past = await api(manager, directory + '?month=2000-01');
    const empty = await api(manager, overview + '?month=2000-01');
    checkOverview(empty, past);
    assert.equal(empty.completedReviews, 0);
    assert.ok(empty.trend.every((point) => point.averageOverallRating === null));
  });

  const previous =
    await test('Manager reads only target history in descending month order', async () => {
      const result = await api(manager, history(first.id));
      assert.deepEqual(Object.keys(result.employee).sort(), profileKeys);
      checkReviews(result, first.id);
      return result;
    });
  const firstData =
    await test('First employee sees only their own reviews and chronological trend', async () => {
      const data = await api(first, personal);
      checkPersonal(data, first);
      assert.deepEqual(data.reviews, previous.reviews);
      return data;
    });
  const secondData = await test('Second employee receives distinct personal records', async () => {
    const data = await api(second, personal);
    checkPersonal(data, second);
    assert.ok(data.reviews.every((row) => !firstData.reviews.some((other) => other.id === row.id)));
    return data;
  });

  for (const path of [directory, overview, history(second.id)]) {
    await test(`Employee denied manager GET ${routeLabel(path)}`, () =>
      api(first, path, 403, 'FORBIDDEN'));
  }
  await test('Manager denied employee-only endpoint', () =>
    api(manager, personal, 403, 'FORBIDDEN'));
  await test('Employee cannot supply a different ID', () =>
    api(first, personal + '?employeeId=' + second.id, 400, 'VALIDATION_ERROR'));

  for (const [path, description] of [
    [history('invalid'), 'Malformed UUID'],
    [directory + '?month=2026-13', 'Invalid directory month'],
    [overview + '?month=2026-1', 'Malformed overview month'],
    [directory + '?status=draft', 'Unsupported status'],
    [overview + '?month=2020-01&month=2020-02', 'Repeated month'],
  ]) {
    await test(description + ' rejected', () => api(manager, path, 400, 'VALIDATION_ERROR'));
  }
  await test('Missing employee returns 404', () =>
    api(manager, history(randomUUID()), 404, 'EMPLOYEE_NOT_FOUND'));
  await test('Manager is not a valid employee target', () =>
    api(manager, history(manager.id), 404, 'EMPLOYEE_NOT_FOUND'));

  // Reuse a populated employee-month for negative tests, even if validation regresses.
  const input = {
    employeeId: first.id,
    reviewMonth: firstData.latestReview.reviewMonth,
    outputQuality: 4,
    attendance: 5,
    teamwork: 4,
    comment: 'Duplicate review test',
  };
  await test('Employee cannot create reviews', () => post(first, input, 403, 'FORBIDDEN'));
  await test('Untrusted origin rejected', () =>
    post(manager, input, 403, 'INVALID_ORIGIN', { Origin: 'https://untrusted.example' }));
  await test('Absent origin rejected', () =>
    api(manager, submit, 403, 'INVALID_ORIGIN', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    }));
  await test('Unsupported media type rejected', () =>
    post(manager, input, 415, 'UNSUPPORTED_MEDIA_TYPE', { 'Content-Type': 'text/plain' }));
  await test('Oversized request rejected', () =>
    post(manager, 'x'.repeat(17000), 413, 'PAYLOAD_TOO_LARGE'));
  await test('Chunked oversized request rejected without Content-Length', () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(9000));
        controller.enqueue(new Uint8Array(9000));
        controller.close();
      },
    });
    return post(manager, stream, 413, 'PAYLOAD_TOO_LARGE');
  });
  await test('Malformed JSON rejected', () => post(manager, '{', 400, 'VALIDATION_ERROR'));
  await test('JSON array rejected', () => post(manager, [], 400, 'VALIDATION_ERROR'));
  await test('Manager rejected as review target', () =>
    post(manager, { ...input, employeeId: manager.id }, 404, 'EMPLOYEE_NOT_FOUND'));
  await test('Nonexistent review target rejected', () =>
    post(manager, { ...input, employeeId: randomUUID() }, 404, 'EMPLOYEE_NOT_FOUND'));

  const future = new Date(list.month + '-01T00:00:00Z');
  future.setUTCMonth(future.getUTCMonth() + 1);
  for (const [label, invalid] of [
    ['Invalid employee UUID', { employeeId: 'bad' }],
    ['Invalid calendar month', { reviewMonth: '2026-00' }],
    ['Full date instead of month', { reviewMonth: '2026-01-01' }],
    ['Future review month', { reviewMonth: future.toISOString().slice(0, 7) }],
    ['Score below one', { outputQuality: 0 }],
    ['Score above five', { attendance: 6 }],
    ['Fractional rating', { teamwork: 2.5 }],
    ['String rating', { attendance: '4' }],
    ['Blank comment', { comment: '  \n ' }],
    ['Oversized comment', { comment: 'x'.repeat(2001) }],
    ['Missing rating', { teamwork: undefined }],
    ['Unknown field', { extra: true }],
    ['Manager impersonation', { managerId: second.id }],
    ['Role injection', { role: 'manager' }],
    ['Client timestamp', { created_at: new Date().toISOString() }],
  ]) {
    await test(label + ' rejected', () =>
      post(manager, { ...input, ...invalid }, 400, 'VALIDATION_ERROR'),
    );
  }

  await test('Duplicate monthly review returns 409', () =>
    post(manager, input, 409, 'DUPLICATE_REVIEW'));
  await verifyCreation(manager, second, first, metrics, list, secondData, firstData);
}

try {
  await verify();
} catch {
  // Assertion values and provider errors can include private data.
  console.error(`[FAIL] ${active} ${httpFailure}`);
  process.exitCode = 1;
} finally {
  for (const jar of sessions) {
    try {
      const { error } = await sessionClient(jar).auth.signOut({ scope: 'local' });
      assert.ifError(error);
    } catch {
      console.error('[FAIL] Could not sign out a test session.');
      process.exitCode = 1;
    }
  }
  if (!process.exitCode) console.log('===== API VERIFICATION PASSED =====');
  console.log(`Passed: ${passed}\nSkipped: ${skipped}`);
}
