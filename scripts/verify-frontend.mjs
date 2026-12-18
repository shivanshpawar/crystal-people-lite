import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { checkWorkspace, checkEmployee } from './workspace-checks.mjs';
import { cleanup } from './review-fixture.mjs';

const base = URL.parse(process.env.TEST_APP_URL || 'http://localhost:3000');
const write = process.env.API_TEST_WRITE === 'fictional';
const widths = [1920, 1440, 1280, 1024, 768, 430, 390, 360, 320];
const desktop = { width: 1440, height: 960 };
const directory = '/api/manager/employees';
const overview = '/api/manager/overview';
const history = (id) => directory + '/' + id + '/reviews';
const performance = '/api/employee/reviews';
const create = '/manager/reviews/new';
const submission = '/api/manager/reviews';
const output = 'artifacts/frontend/audit';
let browser,
  page,
  active = 'Local configuration';
let passed = 0;
const unexpected = [];
const simulatedDisconnects = new WeakSet();
const button = (name, root = page) =>
  root.getByRole('button', { name, exact: typeof name === 'string' });
const link = (name) => page.getByRole('link', { name, exact: true });
const heading = (name) => page.getByRole('heading', { name, exact: true }).waitFor();
const visible = (value) => page.getByText(value, { exact: true }).first().waitFor();
const selectedMonth = () => button(/^Review month/);
const nav = () => page.getByRole('navigation', { name: 'Manager' });
const monthName = (month) =>
  new Date(month + '-01T00:00:00Z').toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

async function test(label, run) {
  active = label;
  await run();
  console.log('[PASS] ' + label);
  passed++;
}

async function openSession() {
  const context = await browser.newContext({
    baseURL: base.origin,
    viewport: desktop,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
  });
  context.setDefaultTimeout(15000);
  const tab = await context.newPage();
  tab.on('pageerror', () => unexpected.push('page error'));
  tab.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().startsWith('Failed to load resource:'))
      unexpected.push('console error');
  });
  tab.on('response', (res) => {
    if (res.status() < 400) return;
    const path = new URL(res.url()).pathname;
    if (res.status() === 404 && path.startsWith('/manager/employees/')) return;
    if (path === submission || (path === directory && res.status() === 502)) return;
    unexpected.push('resource ' + res.status());
  });
  tab.on('requestfailed', (req) => {
    if (!simulatedDisconnects.has(req) && req.failure()?.errorText !== 'net::ERR_ABORTED')
      unexpected.push('failed ' + req.resourceType());
  });
  return tab;
}

async function api(tab, path) {
  const response = await tab.request.get(path, { maxRedirects: 0 });
  assert.equal(response.status(), 200);
  assert.match(response.headers()['cache-control'], /no-store/);
  const result = await response.json();
  assert.equal(result.success, true);
  return result.data;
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
  const authCookies = (await tab.context().cookies(base.origin)).filter((cookie) =>
    cookie.name.includes('-auth-token'),
  );
  assert.ok(authCookies.length > 0);
  for (const cookie of authCookies) {
    assert.ok(cookie.httpOnly);
    assert.equal(cookie.sameSite, 'Lax');
    if (base.protocol === 'https:') assert.ok(cookie.secure);
  }
  assert.ok(await tab.evaluate(() => !document.cookie.includes('-auth-token')));
}
async function signOut(tab) {
  await button(/^Profile,/, tab).click();
  await button('Sign out', tab).click();
  await tab.waitForURL('**/login');
  assert.equal((await tab.request.get('/api/me')).status(), 401);
}

async function capture(screen, tab = page) {
  await test(screen + ' at nine viewport widths', async () => {
    await tab.mouse.move(0, 0);
    await tab.evaluate(() => window.scrollTo(0, 0));
    for (const width of widths) {
      active = screen + ' at ' + width;
      await tab.setViewportSize({ width, height: width < 500 ? 800 : 960 });
      await tab.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(Array.from(document.images, (img) => img.decode()));
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        );
      });
      const report = await tab.evaluate(() => {
        const withinScreen = (element) => {
          const rect = element.getBoundingClientRect();
          return !rect.width || (rect.left >= -1 && rect.right <= innerWidth + 1);
        };
        return {
          overflow: document.documentElement.scrollWidth - innerWidth,
          outside: [
            ...document.querySelectorAll(
              'main .button,main button,main .control,main .action,main svg,main .panel,table,main textarea,header button',
            ),
          ].filter((el) => !withinScreen(el)).length,
          inter:
            getComputedStyle(document.body).fontFamily.includes('Inter') &&
            [...document.fonts].some(
              (font) => font.family.includes('Inter') && font.status === 'loaded',
            ),
          light: getComputedStyle(document.documentElement).colorScheme === 'light',
        };
      });
      await tab.screenshot({ path: output + '/' + screen + '-' + width + '.png', fullPage: true });
      assert.deepEqual(report, { overflow: 0, outside: 0, inter: true, light: true });
      if (screen === 'employees' && width === 320) {
        const department = await tab.getByRole('combobox', { name: 'Department' }).boundingBox();
        const status = await tab.getByRole('combobox', { name: 'Review status' }).boundingBox();
        assert.ok(department.y + department.height <= status.y);
      }
    }
    await tab.setViewportSize(desktop);
  });
}

function assertActive(label) {
  return nav()
    .getByRole('link', { name: label, exact: true })
    .and(page.locator('[aria-current="page"]'))
    .waitFor();
}
async function navigate(name, title) {
  await nav().getByRole('link', { name, exact: true }).click();
  await heading(title);
  await assertActive(name);
}

async function checkMetrics(data) {
  const metrics = page.getByRole('region', { name: 'Review metrics' });
  for (const text of [
    data.completedReviews + ' of ' + data.totalEmployees,
    data.pendingReviews + ' remaining',
    data.completionPercentage + '%',
    data.averageOverallRating === null ? '—' : data.averageOverallRating + ' / 5',
  ]) {
    await metrics.getByText(text, { exact: true }).waitFor();
  }
}

async function checkLogin() {
  await test('Anonymous employee access redirects to login', async () => {
    await page.goto('/employee');
    await page.waitForURL('**/login');
    assert.equal(await page.locator('#workspace').count(), 0);
  });
  await test('Anonymous manager access redirects to branded login', async () => {
    await page.goto('/manager/reviews');
    await page.waitForURL('**/login');
    await heading('Welcome back');
    await page.locator('img[src="/brand/primary-black.svg"]').waitFor();
    assert.match(await page.title(), /Crystal People/);
    assert.equal(await page.locator('#password').inputValue(), '');
  });
  await test('Chrome loads the branded favicon, touch icon and manifest', async () => {
    const icons = await page.evaluate(async () => {
      const sources = [
        ...document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]'),
      ].map((el) => el.href);
      return Promise.all(
        sources.map(async (src) => {
          const image = new Image();
          image.src = src;
          await image.decode();
          return new URL(src).pathname;
        }),
      );
    });
    assert.deepEqual(icons.sort(), [
      '/brand/apple-touch-icon.png',
      '/brand/favicon.ico',
      '/brand/favicon.svg',
    ]);
    const manifest = await page.locator('link[rel="manifest"]').getAttribute('href');
    assert.equal(manifest, '/brand/site.webmanifest');
    assert.ok((await page.request.get(manifest)).ok());
  });
  await capture('login');
  await test('Keyboard focus, password toggle and inline validation', async () => {
    await page.keyboard.press('Tab');
    assert.ok(
      await page
        .locator('#email')
        .evaluate(
          (el) => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none',
        ),
    );
    await button('Show password').click();
    assert.equal(await page.locator('#password').getAttribute('type'), 'text');
    await button('Hide password').click();
    await button('Sign in').click();
    await visible('Enter a valid email address.');
    await visible('Password is required.');
  });
  await test('Invalid login gives a generic message', async () => {
    await page.locator('#email').fill('manager@crystalpeople.example');
    await page.locator('#password').fill(randomUUID());
    await button('Sign in').click();
    await visible('Unable to sign in. Check your credentials and try again.');
  });
  await test('Keyboard login, HttpOnly session cookies, refresh and authenticated redirect', async () => {
    await signIn(page, 'manager');
    await heading('Team overview');
    await page.reload();
    await heading('Team overview');
    await page.goto('/login');
    await page.waitForURL('**/manager');
    await assertActive('Overview');
  });
}

async function checkOverview(data) {
  await test('Overview metrics and category averages agree with the API', async () => {
    await checkMetrics(data);
    const averages = page.getByRole('region', { name: 'Monthly category averages' });
    for (const [i, key] of [
      'averageOutputQuality',
      'averageAttendance',
      'averageTeamwork',
    ].entries()) {
      assert.equal(await averages.locator('strong').nth(i).innerText(), data[key] + ' / 5');
    }
  });
  await capture('overview');
  await test('Six accessible chart points, keyboard tooltip and dismissal', async () => {
    const chart = page.getByRole('region', { name: 'Average monthly rating' });
    assert.equal(await chart.getByRole('button').count(), 6);
    for (const point of data.trend) {
      const text =
        monthName(point.month) +
        '. Output quality ' +
        (point.averageOutputQuality ?? 'unrated') +
        ', Attendance ' +
        (point.averageAttendance ?? 'unrated') +
        ', Teamwork ' +
        (point.averageTeamwork ?? 'unrated');
      await button(text, chart).focus();
      await chart.getByText(monthName(point.month), { exact: true }).waitFor();
    }
    await page.keyboard.press('Escape');
    await chart.getByText(monthName(data.month), { exact: true }).waitFor({ state: 'hidden' });
  });
  await test('Sidebar collapse and mobile bottom navigation by keyboard and pointer', async () => {
    await button('Collapse sidebar').click();
    await page.locator('aside img[src="/brand/symbol-black.svg"]').waitFor();
    await button('Expand sidebar').click();
    await page.setViewportSize({ width: 360, height: 800 });
    await assertActive('Overview');
    const profile = button(/^Profile,/, nav());
    await profile.click();
    await page.getByRole('group', { name: 'Account' }).waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await profile.evaluate((el) => el === document.activeElement));
    await nav().getByRole('link', { name: 'Employees' }).press('Enter');
    await heading('Employees');
    await assertActive('Employees');
    await navigate('Reviews', 'Monthly reviews');
    assert.equal(new URL(page.url()).searchParams.get('month'), data.month);
    assert.equal(await page.getByRole('dialog').count(), 0);
    await link('Crystal People overview').click();
    await heading('Team overview');
    await assertActive('Overview');
    await page.setViewportSize(desktop);
    await assertActive('Overview');
  });
  await test('Month dialog, updated metrics and completed queue', async () => {
    const previous = data.trend.at(-2).month;
    const expected = await api(page, overview + '?month=' + previous);
    await selectedMonth().click();
    const dialog = page.getByRole('dialog');
    assert.ok(await button('Next year', dialog).isDisabled());
    assert.ok(await dialog.evaluate((el) => el.contains(document.activeElement)));
    await page.keyboard.press('Escape');
    assert.ok(await selectedMonth().evaluate((el) => el === document.activeElement));
    await selectedMonth().click();
    if (previous.slice(0, 4) !== data.month.slice(0, 4)) await button('Previous year').click();
    await button(monthName(previous), dialog).click();
    await page.waitForURL('**/manager?month=' + previous);
    await checkMetrics(expected);
    if (!expected.pendingReviews)
      await page
        .getByRole('region', { name: 'Pending review queue' })
        .getByText('All reviews complete')
        .waitFor();
  });
  await test('Missing ratings stay empty and return to the current month', async () => {
    await page.goto('/manager?month=2000-01');
    await visible('No ratings for this period');
    await visible('No ratings yet');
    await selectedMonth().click();
    await button('This month').click();
    await checkMetrics(data);
  });
  await test('Pending queue opens the correct preselected review', async () => {
    const next = data.pendingEmployees[0];
    await link('Create review for ' + next.fullName).click();
    await heading('Monthly review');
    assert.equal(await page.locator('#review-employee').inputValue(), next.id);
    assert.equal(new URL(page.url()).searchParams.get('month'), data.month);
    await page.goBack();
    await heading('Team overview');
  });
}

async function checkDirectory(data, employees) {
  const previous = data.trend.at(-2).month;
  async function switchMonth(month) {
    await selectedMonth().click();
    if (month === data.month) await button('This month').click();
    else {
      if (previous.slice(0, 4) !== data.month.slice(0, 4)) await button('Previous year').click();
      await button(monthName(month), page.getByRole('dialog')).click();
    }
    await page.waitForURL((url) => url.searchParams.get('month') === month);
    await button('Review month, ' + monthName(month)).waitFor();
  }
  const done = employees.find((item) => item.status === 'completed');
  const pending = employees.find((item) => item.status === 'pending');
  const search = page.getByRole('searchbox');
  const department = page.getByRole('combobox', { name: 'Department' });
  const status = page.getByRole('combobox', { name: 'Review status' });
  const count = (n) => visible('Showing ' + n + ' of ' + employees.length + ' employees');
  await test('Directory, identities and monthly row actions', async () => {
    await link('View employees').click();
    await heading('Employees');
    await assertActive('Employees');
    await count(employees.length);
    const table = page.getByRole('table');
    assert.equal(await table.locator('tbody tr').count(), employees.length);
    for (const entry of [done, pending]) {
      const row = table.getByRole('row').filter({ hasText: entry.employeeCode });
      assert.ok((await row.innerText()).includes(entry.jobTitle));
      const action = (entry.review ? 'View' : 'Start') + ' review for ' + entry.fullName;
      assert.ok(
        (await row.getByRole('link', { name: action }).getAttribute('href')).includes(entry.id),
      );
    }
  });
  await capture('employees');
  await test('Directory month changes update employee actions and review links', async () => {
    await switchMonth(previous);
    const saved = link('View review for ' + pending.fullName);
    await saved.waitFor();
    const destination = new URL(await saved.getAttribute('href'), base.origin);
    assert.equal(destination.searchParams.get('month'), previous);
    assert.ok(destination.pathname.endsWith('/' + pending.id));
    await switchMonth(data.month);
    await link('Start review for ' + pending.fullName).waitFor();
  });
  await test('Debounced case-insensitive name and employee code search', async () => {
    await search.fill(done.fullName.toUpperCase());
    await count(1);
    await link('Performance history for ' + done.fullName).waitFor();
    await search.fill(pending.employeeCode.toLowerCase());
    await link('Performance history for ' + pending.fullName).waitFor();
    await count(1);
    await button('Clear filters').click();
    await count(employees.length);
  });
  await test('Department, review status, combined filters and empty results', async () => {
    await department.selectOption(done.department);
    await count(employees.filter((e) => e.department === done.department).length);
    await status.selectOption('completed');
    await count(employees.filter((e) => e.department === done.department && e.review).length);
    await search.fill(done.employeeCode);
    await page.waitForURL('**&search=' + done.employeeCode);
    await count(1);
    await page.reload();
    await count(1);
    assert.equal(await search.inputValue(), done.employeeCode);
    await status.selectOption('pending');
    await visible('No matching employees');
    await count(0);
  });
  await test('Back and forward restore filters and clear restores all entries', async () => {
    await page.goBack();
    await count(1);
    assert.equal(await status.inputValue(), 'completed');
    await page.goForward();
    await count(0);
    await button('Clear filters').click();
    await count(employees.length);
    assert.equal(await search.inputValue(), '');
    assert.equal(await department.inputValue(), '');
    assert.equal(await status.inputValue(), '');
  });
  await test('Simulated directory failure shows a safe retry action', async () => {
    await page.route(
      '**/api/manager/employees?*',
      (route) => route.fulfill({ status: 502, body: '<html>private diagnostic</html>' }),
      { times: 1 },
    );
    await status.selectOption('pending');
    await button('Try again').waitFor();
    assert.ok(!(await page.locator('body').innerText()).includes('private diagnostic'));
    await button('Try again').click();
    await count(data.pendingReviews);
    await button('Clear filters').click();
  });
  await test('Employee detail, selected history, scores, feedback and timestamp', async () => {
    const records = await api(page, history(done.id));
    await link('View review for ' + done.fullName).click();
    await heading(done.fullName);
    await assertActive('Employees');
    const latest = records.reviews[0];
    assert.equal(latest.id, done.review.id);
    const section = page.locator('main section').first();
    const text = await section.innerText();
    for (const value of [
      latest.overallRating,
      latest.outputQuality,
      latest.attendance,
      latest.teamwork,
    ])
      assert.ok(text.includes(value + ' / 5'));
    assert.ok(text.includes(latest.comment));
    assert.equal(await section.locator('time').getAttribute('datetime'), latest.createdAt);
    const chart = page.getByRole('region', { name: 'Performance trend' });
    for (const review of records.reviews.slice(0, 6)) {
      const label =
        monthName(review.reviewMonth) +
        '. Output quality ' +
        review.outputQuality +
        ', Attendance ' +
        review.attendance +
        ', Teamwork ' +
        review.teamwork;
      await button(label, chart).waitFor();
    }
    assert.equal(await page.locator('details').count(), records.reviews.length - 1);
    await page.locator('summary').first().click();
    assert.ok(
      (await page.locator('details').first().innerText()).includes(records.reviews[1].comment),
    );
    await page.locator('summary').first().click();
  });
  await capture('performance');
  await test('Selected review changes the featured month while retaining the latest entry', async () => {
    await switchMonth(previous);
    await visible('Selected review');
    await heading(monthName(previous));
    assert.ok((await page.locator('summary').first().innerText()).includes(monthName(data.month)));
    await switchMonth(data.month);
    await visible('Latest review');
    await heading(monthName(data.month));
  });
  await test('Changing employee shows the intended profile and creation action', async () => {
    await link('Back to employees').click();
    await link('Performance history for ' + pending.fullName).click();
    await heading(pending.fullName);
    assert.ok((await link('Create review').getAttribute('href')).includes(pending.id));
    assert.equal(await page.getByRole('heading', { name: done.fullName }).count(), 0);
  });
  await test('Malformed and missing employee IDs render recovery links', async () => {
    for (const id of ['bad-id', randomUUID()]) {
      await page.goto('/manager/employees/' + id);
      await heading('Employee not found');
      await link('Back to employees').waitFor();
    }
  });
  await test('Reviews navigation, monthly totals and pending-first ordering', async () => {
    await navigate('Reviews', 'Monthly reviews');
    await count(employees.length);
    assert.ok((await page.locator('tbody tr').first().innerText()).includes('Pending'));
    assert.ok(await button('Pending ' + data.pendingReviews).isVisible());
    assert.ok(await button('Completed ' + data.completedReviews).isVisible());
  });
  await capture('reviews');
  await test('Review month filters, completed totals and the empty pending queue', async () => {
    await switchMonth(previous);
    await button('Completed ' + employees.length).waitFor();
    await button('Pending 0').click();
    await visible('No pending reviews');
    await count(0);
    await button('All reviews ' + employees.length).click();
    await count(employees.length);
    await switchMonth(data.month);
    await button('Pending ' + data.pendingReviews).waitFor();
  });
  await test('Completed and pending queues with review search and links', async () => {
    await button(/^Completed /).click();
    await count(data.completedReviews);
    await link('View review for ' + done.fullName).waitFor();
    await button(/^Pending /).click();
    await count(data.pendingReviews);
    await search.fill(pending.employeeCode);
    await count(1);
    await link('Start review for ' + pending.fullName).click();
    await heading('Monthly review');
    await assertActive('Reviews');
    await link('View history').waitFor();
    assert.equal(await page.locator('#review-employee').inputValue(), pending.id);
  });
  await capture('new-review');
}
const reviewPath = (id, month) => create + '?employeeId=' + id + '&month=' + month;
async function rate() {
  for (const [name, value] of [
    ['outputQuality', 4],
    ['attendance', 5],
    ['teamwork', 4],
  ]) {
    const radio = page.locator('input[name="' + name + '"][value="' + value + '"]');
    await page.keyboard.press('Tab');
    await radio.focus();
    await page.keyboard.press('Space');
    assert.ok(await radio.isChecked());
    assert.ok(
      await radio.evaluate((el) => getComputedStyle(el.nextElementSibling).outlineStyle !== 'none'),
    );
  }
  assert.equal(await page.locator('output').innerText(), '4.33 / 5');
}

async function checkForm(data, employees) {
  const employee = employees.find((entry) => entry.employeeCode === 'EMP013');
  const completed = employees.find((entry) => entry.review);
  const submit = button('Submit review');
  const feedback = page.locator('#feedback');
  await test('Review form month selection updates eligibility before scoring', async () => {
    const previous = data.trend.at(-2).month;
    await selectedMonth().click();
    if (previous.slice(0, 4) !== data.month.slice(0, 4)) await button('Previous year').click();
    await button(monthName(previous), page.getByRole('dialog')).click();
    await page.getByText(/^A review already exists for this month/).waitFor();
    assert.ok(await submit.isDisabled());
    await selectedMonth().click();
    await button('This month').click();
    await feedback.waitFor();
    assert.ok(await submit.isEnabled());
  });
  await test('Completed reviews have a read-only link and no submission', async () => {
    await page.goto(reviewPath(completed.id, data.month));
    await page.getByText(/^A review already exists for this month/).waitFor();
    assert.ok(await submit.isDisabled());
    await link('View review').waitFor();
  });
  await test('Invalid preselection, invalid months and future months are rejected', async () => {
    await page.goto(reviewPath('x', data.month));
    await visible('This employee is unavailable. Choose another employee.');
    assert.equal(await page.locator('#review-employee').inputValue(), '');
    for (const period of ['2026-13', '9999-12']) {
      await page.goto(reviewPath(employee.id, period));
      await visible('Choose a valid current or previous month.');
      assert.ok(await submit.isDisabled());
    }
  });
  await test('Simulated empty history on the review form and employee selection', async () => {
    // The preceding preselected form can still be requesting the same employee's history.
    // Install the one-shot response only after leaving that document.
    await page.goto(create, { waitUntil: 'networkidle' });
    await visible('Select an employee to see their review history.');
    await page.route(
      '**' + history(employee.id),
      (route) => route.fulfill({ json: { success: true, data: { employee, reviews: [] } } }),
      { times: 1 },
    );
    await page.locator('#review-employee').selectOption(employee.id);
    await visible('No previous reviews');
    assert.equal(new URL(page.url()).searchParams.get('employeeId'), employee.id);
  });
  await test('Explicit ratings and nonblank feedback are required', async () => {
    assert.equal(await page.locator('input[type=radio]:checked').count(), 0);
    await feedback.fill('   ');
    await submit.click();
    await visible('Enter feedback.');
    assert.equal(await page.getByText(/^Select a rating for/).count(), 3);
    const invalid = page.getByRole('radio').first();
    await page.locator('input[type=radio]:focus').waitFor();
    assert.ok(await invalid.evaluate((input) => input.validity.valueMissing));
    assert.equal(await invalid.getAttribute('aria-describedby'), 'outputQuality-error');
  });
  await test('Keyboard rating controls, focus rings and live overall rating', rate);
  await test('Trimmed Unicode feedback at and beyond 2,000 characters', async () => {
    await feedback.fill('  ' + '𐐀'.repeat(2000) + '  ');
    await visible('2000 / 2,000');
    assert.ok(await submit.isEnabled());
    await feedback.fill('x'.repeat(2001));
    await visible('Keep feedback within 2,000 characters.');
    assert.ok(await submit.isDisabled());
  });

  // Intercept every submission in the error tests, including accidental repeats.
  const draft = 'Validation probe';
  let attempts = 0,
    code = 502,
    release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**' + submission, async (route) => {
    attempts++;
    if (attempts === 1) await gate;
    await route.fulfill({ status: code, body: '<html>private diagnostic</html>' });
  });
  await test('Simulated slow request disables resubmission and sends six fields', async () => {
    await feedback.fill('  ' + draft + '  ');
    const waiting = page.waitForRequest('**' + submission);
    await submit.click();
    const request = await waiting;
    assert.deepEqual(request.postDataJSON(), {
      employeeId: employee.id,
      reviewMonth: data.month,
      outputQuality: 4,
      attendance: 5,
      teamwork: 4,
      comment: draft,
    });
    const pending = button('Submitting…');
    assert.ok(await pending.isDisabled());
    await pending.evaluate((el) => el.form.requestSubmit());
    release();
    await visible('The performance service is unavailable. Please try again.');
    assert.equal(attempts, 1);
  });
  await test('Simulated connection loss preserves feedback for a retry', async () => {
    await page.route(
      '**' + submission,
      (route) => {
        simulatedDisconnects.add(route.request());
        return route.abort('internetdisconnected');
      },
      { times: 1 },
    );
    await submit.click();
    await visible('Unable to connect. Check your connection and try again.');
    assert.equal(await feedback.inputValue(), '  ' + draft + '  ');
    assert.ok(await submit.isEnabled());
  });
  await test('Simulated server and duplicate errors preserve feedback safely', async () => {
    for (const [status, pattern] of [
      [400, /Check the employee/],
      [403, /Access denied/],
      [404, /no longer available/],
      [413, /request is too large/],
      [415, /format was rejected/],
      [500, /Something went wrong/],
      [409, /already exists for this employee/],
    ]) {
      code = status;
      await submit.click();
      await page.getByRole('alert').filter({ hasText: pattern }).waitFor();
      assert.equal(await feedback.inputValue(), '  ' + draft + '  ');
      assert.ok(!(await page.locator('body').innerText()).includes('private diagnostic'));
    }
    assert.ok(await submit.isDisabled());
  });
  await test('Dirty form protects in-app navigation', async () => {
    page.once('dialog', (dialog) => dialog.dismiss());
    await link('Cancel').click();
    assert.equal(new URL(page.url()).pathname, create);
    page.once('dialog', (dialog) => dialog.accept());
    await link('Cancel').click();
    await heading('Monthly reviews');
  });
  await page.unroute('**' + submission);
}

const workspaceChecks = { test, output, widths, desktop, simulatedDisconnects };
async function checkEmployees(employee, month) {
  const target = await openSession();
  const other = await openSession();
  await test('Employee sessions stay separate and all manager pages redirect', async () => {
    await signIn(target, 'employee013');
    await signIn(other, 'employee001');
    for (const path of [
      '/manager',
      '/manager/employees',
      '/manager/employees/' + employee.id,
      '/manager/reviews',
      create,
    ]) {
      await target.goto(path);
      await target.waitForURL('**/employee');
      await target.getByRole('heading', { name: 'My performance' }).waitFor();
      assert.equal(await target.getByRole('navigation', { name: 'Manager' }).count(), 0);
      assert.equal(await target.locator('a[href^="/manager"]').count(), 0);
    }
    assert.equal((await api(target, performance)).employee.id, employee.id);
    assert.notEqual((await api(other, performance)).employee.id, employee.id);
  });
  const personal = await api(target, performance);
  const colleague = await api(other, performance);
  await checkEmployee(target, personal, month, { test, monthName });
  await capture('employee', target);
  await checkWorkspace(target, personal.employee, workspaceChecks);
  await checkEmployee(other, colleague, month, { test, monthName });
  await test('Employee accounts display only their own history and reject supplied identities', async () => {
    for (const [tab, own, peer] of [
      [target, personal, colleague],
      [other, colleague, personal],
    ]) {
      assert.equal(await tab.getByText(peer.employee.employeeCode, { exact: true }).count(), 0);
      assert.ok(
        own.reviews.every(
          (r) => r.employeeId === own.employee.id && !peer.reviews.some((p) => p.id === r.id),
        ),
      );
      assert.equal(
        (await tab.request.get(performance + '?employeeId=' + peer.employee.id)).status(),
        400,
      );
      assert.equal((await tab.request.get(overview)).status(), 403);
    }
  });
  return { target, other };
}

async function checkSubmission(data, employee, { target, other }) {
  const manager = await api(page, '/api/me');
  const before = await api(page, history(employee.id));
  const month = data.month;
  const marker = 'Temporary browser verification ' + randomUUID();
  let review;
  await test('Unused employee-month and manager context confirmed', async () => {
    assert.equal(manager.role, 'manager');
    assert.equal(employee.status, 'pending');
    assert.ok(before.reviews.every((item) => item.reviewMonth !== month));
    assert.deepEqual(await api(page, overview), data);
    await page.goto(reviewPath(employee.id, month));
    await link('View history').waitFor();
    assert.equal(await page.locator('#review-employee').inputValue(), employee.id);
    await rate();
    await page.locator('#feedback').fill(marker);
    // Allow exactly this marker to pass through the default write guard once.
    await page.route(
      '**' + submission,
      (route) => {
        const request = route.request();
        const input = request.postDataJSON();
        if (
          request.url() === base.origin + submission &&
          request.method() === 'POST' &&
          input.employeeId === employee.id &&
          input.reviewMonth === month &&
          input.comment === marker
        )
          return route.continue();
        return route.fallback();
      },
      { times: 1 },
    );
  });
  try {
    await test('One real manager submission returns 201 and opens the saved review', async () => {
      const [result] = await Promise.all([
        page.waitForResponse(
          (res) => res.url() === base.origin + submission && res.request().method() === 'POST',
        ),
        button('Submit review').click(),
      ]);
      assert.equal(result.status(), 201);
      // A successful form submission replaces the document. Chrome can discard
      // the original body, so read back the saved record using the manager session.
      const saved = await api(page, history(employee.id));
      review = saved.reviews.find((entry) => entry.comment === marker);
      assert.ok(review);
      console.log('[FIXTURE] Created temporary review', review.id);
      assert.equal(review.employeeId, employee.id);
      assert.equal(review.reviewMonth, month);
      assert.equal(review.comment, marker);
      assert.equal(review.overallRating, 4.33);
      await heading(employee.fullName);
      await visible('Review submitted for ' + employee.fullName + ' · ' + monthName(month));
      assert.equal(new URL(page.url()).searchParams.get('submitted'), review.id);
      await visible(marker);
    });
    await test('Saved review updates the directory and live overview', async () => {
      await link('Back to employees').click();
      await link('View review for ' + employee.fullName).waitFor();
      const updated = await api(page, overview);
      assert.equal(updated.completedReviews, data.completedReviews + 1);
      assert.equal(updated.pendingReviews, data.pendingReviews - 1);
      await navigate('Overview', 'Team overview');
      await checkMetrics(updated);
    });
    await test('Only the intended employee receives the new review', async () => {
      assert.equal((await api(target, performance)).latestReview.id, review.id);
      await target.reload();
      await target.getByTestId('employee-review-status').getByText('Completed').waitFor();
      await target
        .getByRole('region', { name: /^Latest review/ })
        .getByText(marker, { exact: true })
        .waitFor();
      assert.ok((await api(other, performance)).reviews.every((record) => record.id !== review.id));
    });
  } finally {
    await cleanup(review?.id, employee.id, manager.id, month, marker);
    assert.deepEqual(await api(page, history(employee.id)), before);
    assert.deepEqual(await api(page, overview), data);
    console.log('[FIXTURE] Restored original employee history and overview.');
  }
}
try {
  assert.ok(
    base &&
      ['localhost', '127.0.0.1', '[::1]'].includes(base.hostname) &&
      ['http:', 'https:'].includes(base.protocol) &&
      !base.username &&
      !base.password,
  );
  assert.ok(process.env.DEMO_MANAGER_PASSWORD && process.env.DEMO_EMPLOYEE_PASSWORD);
  if (write)
    assert.ok(
      process.env.SUPABASE_SECRET_KEY &&
        process.env.NEXT_PUBLIC_SUPABASE_URL &&
        base.origin === new URL(process.env.APP_ORIGIN || 'http://localhost:3000').origin,
    );
  await mkdir(output, { recursive: true });
  const { PATH, SystemRoot, TEMP, LOCALAPPDATA, USERPROFILE, HOME } = process.env;
  browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    env: { PATH, SystemRoot, TEMP, LOCALAPPDATA, USERPROFILE, HOME },
  });
  page = await openSession();
  await checkLogin();
  // Interception disables Chrome's normal icon cache. Check the branding first,
  // then block all unexpected review writes before opening any review forms.
  await page.context().route('**' + submission, (route) => route.fulfill({ status: 403 }));
  const data = await api(page, overview);
  await test('Manager denied the employee workspace', async () => {
    await page.goto('/employee');
    await page.waitForURL('**/manager');
    await heading('Team overview');
    assert.equal(await page.getByRole('region', { name: 'My profile' }).count(), 0);
  });
  await checkWorkspace(page, await api(page, '/api/me'), workspaceChecks);
  await checkOverview(data);
  const { employees } = await api(page, directory);
  const employee = employees.find((item) => item.employeeCode === 'EMP013');
  await checkDirectory(data, employees);
  await checkForm(data, employees);
  const sessions = await checkEmployees(employee, data.month);
  if (write) await checkSubmission(data, employee, sessions);
  else
    console.log(
      '[SKIP] Live review submission, resulting UI updates and employee visibility require API_TEST_WRITE=fictional.',
    );
  await test('Account change in another tab replaces stale employee data', async () => {
    const stale = sessions.target;
    const nextUser = await stale.context().newPage();
    await nextUser.goto('/employee');
    await signOut(nextUser);
    await signIn(nextUser, 'employee001');
    await stale.bringToFront();
    await stale.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await stale.getByText('EMP001', { exact: true }).waitFor();
    assert.equal(await stale.getByText('EMP013', { exact: true }).count(), 0);
    await nextUser.close();
  });
  await test('Employee logout and manager session isolation', async () => {
    await signOut(sessions.target);
    await signOut(sessions.other);
    assert.equal((await api(page, '/api/me')).role, 'manager');
  });
  active = 'Open a second manager tab';
  const secondTab = await page.context().newPage();
  await secondTab.goto(create, { waitUntil: 'networkidle' });
  await secondTab.locator('#feedback').fill('Unsaved local feedback');
  await page.bringToFront();
  await test('Manager sign-out clears session and blocks protected routes', async () => {
    await page.goto('/manager/employees');
    await heading('Employees');
    await page.goto('/manager/reviews');
    await heading('Monthly reviews');
    await signOut(page);
    await page.goBack();
    await page.waitForURL('**/login');
    assert.equal(await page.locator('#workspace').count(), 0);
    await page.goto('/manager/employees');
    await page.waitForURL('**/login');
    assert.equal(await page.locator('#workspace').count(), 0);
  });
  await test('A second tab rechecks a signed-out session and hides the dirty form', async () => {
    await secondTab.bringToFront();
    await secondTab.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await secondTab.waitForURL('**/login');
    assert.equal(await secondTab.locator('#workspace').count(), 0);
  });
  await test('No unexpected browser, hydration or resource errors', async () =>
    assert.deepEqual(unexpected, []));
} catch (error) {
  const source = error.stack?.match(
    /(?:(?:verify-frontend|workspace-checks)\.mjs|\[eval\d*\]):\d+/,
  )?.[0];
  console.error('[FAIL] ' + active + ' (' + error.name + ', ' + (source ?? 'unknown') + ')');
  process.exitCode = 1;
} finally {
  await browser?.close();
  console.log('Passed: ' + passed);
  if (!process.exitCode) console.log('Skipped: ' + (write ? 0 : 4));
}
