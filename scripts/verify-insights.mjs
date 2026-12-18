import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright-core';
import { startMockGemini } from './mock-gemini.mjs';

const base = URL.parse(process.env.TEST_APP_URL || 'http://localhost:3000');
const personal = '/api/employee/insights';
const managerPath = (id) => '/api/manager/employees/' + id + '/insights';
let browser;
let mock;
let passed = 0;
let current = 'Local configuration';

async function check(label, action) {
  current = label;
  await action();
  passed++;
  console.log('[PASS] ' + label);
}

function checkPrivate(response) {
  const cache = response.headers()['cache-control'];
  assert.match(cache, /\bprivate\b/i);
  assert.match(cache, /\bno-store\b/i);
}

async function denied(tab, path, status, code, data = {}, origin = base.origin) {
  const response = await tab.request.post(path, {
    headers: { Origin: origin },
    data,
    maxRedirects: 0,
  });
  checkPrivate(response);
  assert.equal(response.status(), status);
  const body = await response.json();
  assert.equal(body.success, false);
  assert.equal(body.error.code, code);
  assert.equal(body.data, undefined);
}

// Browser API requests from Playwright's request context do not trigger page events.
function watchGeneration(tab) {
  const requests = [];
  tab.on('request', (request) => {
    const url = new URL(request.url());
    if (url.pathname.endsWith('/insights') || url.hostname.endsWith('googleapis.com')) {
      requests.push(request);
    }
  });
  return requests;
}

async function signIn(tab, account) {
  await tab.goto('/login');
  await tab.waitForURL('**/login');
  assert.equal(new URL(tab.url()).origin, base.origin);
  const manager = account === 'manager';
  await tab.locator('#email').fill(account + '@crystalpeople.example');
  await tab
    .locator('#password')
    .fill(manager ? process.env.DEMO_MANAGER_PASSWORD : process.env.DEMO_EMPLOYEE_PASSWORD);
  await tab.locator('#password').press('Enter');
  await tab.waitForURL(manager ? '**/manager' : '**/employee');
  await tab.locator('h1').waitFor();
}

async function generate(tab, endpoint, audience, reviews, requests) {
  const generateButton = tab.getByRole('button', { name: 'Generate insights', exact: true });
  await generateButton.waitFor();
  assert.equal(requests.length, 0);
  if (mock) assert.deepEqual(mock.audiences, audience === 'manager' ? [] : ['manager']);
  const responsePromise = tab.waitForResponse(
    (response) =>
      new URL(response.url()).pathname === endpoint && response.request().method() === 'POST',
  );
  await generateButton.click();
  const response = await responsePromise;
  checkPrivate(response);
  const body = await response.json();
  if (!response.ok()) console.error('Generation returned HTTP ' + response.status());
  assert.equal(response.status(), 200);
  assert.equal(body.success, true);
  assert.equal(body.data.audience, audience);
  assert.equal(body.data.insufficientData, false);
  if (mock) assert.equal(body.data.insights.summary, 'Local coaching fixture for ' + audience);
  const points = reviews
    .slice(0, 6)
    .reverse()
    .map(({ reviewMonth, outputQuality, attendance, teamwork, overallRating }) => ({
      month: reviewMonth,
      outputQuality,
      attendance,
      teamwork,
      overallRating,
    }));
  assert.deepEqual(body.data.analytics.historical, points);
  for (const item of [...body.data.insights.strengths, ...body.data.insights.developmentAreas]) {
    assert.ok(item.evidenceMonths.length);
    assert.ok(item.evidenceMonths.every((month) => points.some((point) => point.month === month)));
  }
  await tab.getByRole('heading', { name: 'Performance summary', exact: true }).waitFor();
  assert.equal(await tab.getByText('AI-powered', { exact: true }).count(), 1);
  await tab.getByText(/Human review remains necessary/).waitFor();
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url(), base.origin + endpoint);
  assert.deepEqual(requests[0].postDataJSON(), {});
  assert.ok(await tab.evaluate(() => !localStorage.length && !sessionStorage.length));
  await tab.reload();
  await generateButton.waitFor();
  assert.equal(await tab.getByRole('heading', { name: 'Performance summary' }).count(), 0);
  assert.equal(requests.length, 1);
}

async function managerCheck() {
  const context = await browser.newContext({
    baseURL: base.origin,
    viewport: { width: 1440, height: 960 },
    serviceWorkers: 'block',
  });
  const tab = await context.newPage();
  const requests = watchGeneration(tab);
  await check('Anonymous generation blocked on both routes', async () => {
    await denied(tab, personal, 401, 'UNAUTHENTICATED');
    await denied(tab, managerPath(randomUUID()), 401, 'UNAUTHENTICATED');
  });
  current = 'Manager sign-in and directory';
  await signIn(tab, 'manager');
  const directory = await tab.request.get('/api/manager/employees');
  if (!directory.ok()) console.error('Directory returned HTTP ' + directory.status());
  assert.equal(directory.status(), 200);
  const { employees } = (await directory.json()).data;
  const target = employees.find((employee) => employee.employeeCode === 'EMP013');
  assert.ok(target);
  const endpoint = managerPath(target.id);
  await check('Manager role, target, origin and request validation', async () => {
    await denied(tab, personal, 403, 'FORBIDDEN');
    await denied(tab, managerPath('bad'), 400, 'VALIDATION_ERROR');
    await denied(tab, managerPath(randomUUID()), 404, 'EMPLOYEE_NOT_FOUND');
    await denied(tab, endpoint, 403, 'INVALID_ORIGIN', {}, 'https://untrusted.example');
    await denied(tab, endpoint, 400, 'VALIDATION_ERROR', { reviews: [] });
  });
  current = 'Manager review history';
  const history = await tab.request.get('/api/manager/employees/' + target.id + '/reviews');
  assert.equal(history.status(), 200);
  const { reviews } = (await history.json()).data;
  assert.ok(reviews.length && reviews.every((item) => item.employeeId === target.id));
  await tab.goto('/manager/employees/' + target.id);
  await check('Manager on-demand coaching matches the selected employee and clears on reload', () =>
    generate(tab, endpoint, 'manager', reviews, requests),
  );
  await context.close();
  return target.id;
}

async function employeeCheck(otherId) {
  const context = await browser.newContext({
    baseURL: base.origin,
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  });
  const tab = await context.newPage();
  const requests = watchGeneration(tab);
  current = 'Employee sign-in and review history';
  await signIn(tab, 'employee001');
  await tab.goto('/employee');
  const own = await tab.request.get('/api/employee/reviews');
  assert.equal(own.status(), 200);
  const { employee, reviews } = (await own.json()).data;
  assert.notEqual(employee.id, otherId);
  assert.ok(reviews.length && reviews.every((item) => item.employeeId === employee.id));
  await check('Employee blocked from manager route and supplied identities', async () => {
    await denied(tab, managerPath(otherId), 403, 'FORBIDDEN');
    await denied(tab, managerPath(employee.id), 403, 'FORBIDDEN');
    await denied(tab, personal, 400, 'VALIDATION_ERROR', { employeeId: otherId });
    await denied(tab, personal + '?employeeId=' + otherId, 400, 'VALIDATION_ERROR');
    await denied(tab, personal, 403, 'INVALID_ORIGIN', {}, 'https://untrusted.example');
  });
  await check('Employee on-demand coaching matches only the session and clears on reload', () =>
    generate(tab, personal, 'employee', reviews, requests),
  );
  await context.close();
}

try {
  assert.ok(base && ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname));
  assert.ok(['http:', 'https:'].includes(base.protocol) && !base.username && !base.password);
  assert.equal(base.origin, new URL(process.env.APP_ORIGIN || 'http://localhost:3000').origin);
  assert.ok(process.env.DEMO_MANAGER_PASSWORD);
  assert.ok(process.env.DEMO_EMPLOYEE_PASSWORD);
  assert.ok(process.env.GEMINI_API_KEY?.trim());
  assert.ok(process.env.GEMINI_MODEL?.trim());
  if (process.env.GOOGLE_GEMINI_BASE_URL === 'http://127.0.0.1:3217') {
    assert.ok(
      process.env.GEMINI_API_KEY === 'local-test-only' &&
        process.env.GEMINI_MODEL === 'local-test-model',
    );
    mock = await startMockGemini();
    console.log('Using the local Gemini fixture.');
  }
  const { PATH, SystemRoot, TEMP, LOCALAPPDATA, USERPROFILE, HOME } = process.env;
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    env: { PATH, SystemRoot, TEMP, LOCALAPPDATA, USERPROFILE, HOME },
  });
  const otherId = await managerCheck();
  await employeeCheck(otherId);
  if (mock) assert.deepEqual(mock.audiences, ['manager', 'employee']);
  console.log('===== CRYSTAL INSIGHTS BROWSER VERIFICATION PASSED =====');
} catch (error) {
  const source = error.stack?.match(/verify-insights\.mjs:\d+/)?.[0];
  console.error('[FAIL] ' + current + ' (' + error.name + ', ' + (source ?? 'unknown') + ')');
  process.exitCode = 1;
} finally {
  mock?.close();
  await browser?.close();
  console.log('Passed: ' + passed);
}
