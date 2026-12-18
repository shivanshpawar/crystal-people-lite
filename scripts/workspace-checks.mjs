import assert from 'node:assert/strict';

const profile = (tab) => tab.getByRole('button', { name: /^Profile,/ });
const account = (tab) => tab.getByRole('group', { name: 'Account' });
const button = (tab, name) => tab.getByRole('button', { name, exact: true });
const focused = (locator) => locator.evaluate((el) => el === document.activeElement);

async function checkGeometry(tab, compact) {
  const sidebar = tab.getByRole('complementary', { name: 'Sidebar' });
  const toggle = button(sidebar, compact ? 'Expand sidebar' : 'Collapse sidebar');
  await toggle.waitFor();
  assert.equal(await toggle.getAttribute('aria-expanded'), String(!compact));
  assert.ok(await toggle.getAttribute('title'));
  assert.equal(await tab.locator('header button[aria-label$="sidebar"]').count(), 0);
  const box = await sidebar.evaluate((side) => {
    const bar = side.querySelector('.workspace-bar');
    const head = document.querySelector('header.workspace-bar');
    const logo = bar.querySelector('img').getBoundingClientRect();
    const toggle = side.querySelector('button[aria-label$="sidebar"]').getBoundingClientRect();
    const label = side
      .querySelector('button[aria-label$="sidebar"]')
      .parentElement.querySelector('span')
      ?.getBoundingClientRect();
    const border = (el) => getComputedStyle(el).borderBottom;
    return {
      delta: Math.abs(bar.getBoundingClientRect().bottom - head.getBoundingClientRect().bottom),
      sameBorder: border(head) === border(bar),
      height: head.clientHeight,
      width: side.offsetWidth,
      logo: [logo.width, logo.height],
      aligned: label
        ? label.right < toggle.left &&
          Math.abs(label.y + label.height / 2 - toggle.y - toggle.height / 2) < 1
        : Math.abs(toggle.x + toggle.width / 2 - side.clientWidth / 2) < 1,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  // Allow fractional SVG and border rounding while still detecting a one-pixel offset.
  assert.ok(box.sameBorder && box.delta <= 0.75);
  assert.equal(box.height, 64);
  assert.equal(box.width, compact ? 76 : 240);
  assert.ok(box.logo.every((n, i) => Math.abs(n - (compact ? 34 : [182, 29][i])) < 0.75));
  assert.ok(box.aligned && !box.overflow);
}

async function checkPanel(tab, identity) {
  const card = account(tab);
  await card.waitFor();
  assert.equal(await profile(tab).getAttribute('aria-expanded'), 'true');
  assert.equal(await profile(tab).getAttribute('aria-controls'), await card.getAttribute('id'));
  assert.ok((await card.innerText()).includes(identity.fullName));
  assert.ok((await card.innerText()).toLowerCase().includes(identity.role));
  assert.ok((await card.innerText()).includes('@crystalpeople.example'));
  const box = await card.boundingBox();
  const anchor = await profile(tab).boundingBox();
  assert.ok(
    box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= tab.viewportSize().width &&
      box.y + box.height <= anchor.y,
  );
  assert.ok(
    await card.evaluate(
      (el) =>
        el.scrollWidth <= el.clientWidth &&
        el.contains(
          document.elementFromPoint(
            el.getBoundingClientRect().right - 16,
            el.getBoundingClientRect().top + 16,
          ),
        ),
    ),
  );
}

async function checkDanger(control) {
  const styles = await control.evaluate(async (el) => {
    // Chrome resolves the nested currentColor mask after its parent transition.
    await Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished));
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const icon = el.querySelector('[aria-hidden]');
    return [
      getComputedStyle(el).color,
      getComputedStyle(el).backgroundColor,
      getComputedStyle(icon).backgroundColor,
      getComputedStyle(icon).maskImage.includes('sign-out.svg'),
    ];
  });
  assert.deepEqual(styles, ['rgb(172, 37, 52)', 'rgb(255, 234, 237)', 'rgb(172, 37, 52)', true]);
}

export async function checkWorkspace(
  tab,
  identity,
  { test, output, widths, desktop, simulatedDisconnects },
) {
  const role = identity.role;
  const shot = (name) => tab.screenshot({ path: output + '/' + role + '-' + name + '.png' });
  const trigger = profile(tab);
  const card = account(tab);
  const signOut = button(tab, 'Sign out');
  const nav = tab.getByRole('navigation', { name: role, exact: false });
  const dialog = tab.getByRole('dialog');
  await tab.evaluate(() => window.scrollTo(0, 0));
  await test(role + ' skip link moves keyboard focus to the main content', async () => {
    const skip = tab.getByRole('link', { name: 'Skip to content' });
    await skip.focus();
    await tab.keyboard.press('Enter');
    assert.ok(await focused(tab.getByRole('main')));
  });
  await test(
    role + ' sidebar dimensions, divider and collapse control at all desktop widths',
    async () => {
      for (const width of widths.filter((n) => n >= 1024)) {
        await tab.setViewportSize({ ...desktop, width });
        await checkGeometry(tab, false);
        if (width === 1440) await shot('expanded');
        await button(tab, 'Collapse sidebar').click();
        await checkGeometry(tab, true);
        if (width === 1440) {
          await shot('collapsed');
          assert.ok(await trigger.getAttribute('title'));
          assert.equal(await signOut.count(), 0);
          await trigger.click();
          await checkPanel(tab, identity);
          await shot('compact-profile');
        }
        await button(tab, 'Expand sidebar').click();
        await card.waitFor({ state: 'hidden' });
      }
      await tab.setViewportSize(desktop);
    },
  );
  await test(
    role + ' keyboard profile access, focus return, dismissal and danger styling',
    async () => {
      assert.equal(await signOut.count(), 0);
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      await trigger.focus();
      await tab.keyboard.press('Enter');
      await checkPanel(tab, identity);
      assert.notEqual(
        await signOut.evaluate((el) => getComputedStyle(el).color),
        'rgb(172, 37, 52)',
      );
      await shot('profile');
      await tab.keyboard.press('Tab');
      assert.ok(await focused(signOut));
      await checkDanger(signOut);
      await tab.keyboard.press('Escape');
      await card.waitFor({ state: 'hidden' });
      assert.ok(await focused(trigger));
      await trigger.click();
      await signOut.hover();
      await checkDanger(signOut);
      await shot('danger-hover');
      await tab.locator('main h1').click();
      await card.waitFor({ state: 'hidden' });
      await trigger.click();
      await trigger.click();
      await card.waitFor({ state: 'hidden' });
    },
  );
  await test(
    role + ' fixed bottom navigation, brand, profile placement and Escape at every smaller width',
    async () => {
      const labels =
        role === 'manager'
          ? ['Overview', 'Employees', 'Reviews']
          : ['My performance', 'Review history'];
      for (const width of widths.filter((n) => n < 1024)) {
        await tab.setViewportSize({ width, height: 800 });
        await nav.waitFor();
        assert.equal(await tab.getByRole('complementary', { name: 'Sidebar' }).count(), 0);
        assert.equal(await button(tab, 'Open navigation').count(), 0);
        await tab.locator('header img[src="/brand/symbol-black.svg"]').waitFor();
        assert.equal(await nav.evaluate((el) => getComputedStyle(el).position), 'fixed');
        const bounds = await nav.boundingBox();
        assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= width);
        assert.ok(bounds.y >= 700 && bounds.y + bounds.height <= 800);
        assert.equal(await nav.getByRole('link').count(), labels.length);
        for (const label of labels) {
          assert.ok(await nav.getByRole('link', { name: label, exact: true }).isVisible());
        }
        const current = nav.locator('[aria-current="page"]');
        assert.equal(await current.getAttribute('title'), labels[0]);
        await trigger.focus();
        await tab.keyboard.press('Enter');
        await checkPanel(tab, identity);
        assert.equal(await current.getAttribute('title'), labels[0]);
        assert.equal(await trigger.innerText(), '');
        assert.equal(await trigger.getAttribute('aria-current'), null);
        assert.notEqual(
          await trigger.evaluate((el) => getComputedStyle(el).backgroundColor),
          await current.evaluate((el) => getComputedStyle(el).backgroundColor),
        );
        if (width === 320) await shot('mobile-profile');
        await tab.keyboard.press('Tab');
        assert.ok(await focused(signOut));
        await tab.keyboard.press('Escape');
        await card.waitFor({ state: 'hidden' });
        assert.ok(await focused(trigger));
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        assert.ok(await nav.isVisible());
      }
      if (role === 'employee') {
        await nav.getByRole('link', { name: 'Review history' }).click();
        await nav.locator('[aria-current="page"][href="#review-history"]').waitFor();
        assert.ok(await focused(tab.locator('#review-history')));
        await tab
          .locator('header')
          .getByRole('link', { name: 'Crystal People employee workspace' })
          .click();
        await nav.locator('[aria-current="page"][href="#main"]').waitFor();
        assert.ok(await focused(tab.getByRole('main')));
      }
    },
  );
  await test(
    role + ' session lock closes overlays, stays private on network loss and retries',
    async () => {
      await trigger.click();
      await card.waitFor();
      await tab.evaluate(() =>
        window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })),
      );
      await tab.locator('#workspace').waitFor({ state: 'hidden' });
      assert.equal(await tab.locator('dialog[open]').count(), 0);
      assert.equal(await card.count(), 0);
      await tab.route(
        '**/api/me',
        (route) => {
          simulatedDisconnects.add(route.request());
          return route.abort('internetdisconnected');
        },
        { times: 1 },
      );
      await tab.evaluate(() =>
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
      );
      const retry = button(tab, 'Try again');
      await retry.waitFor();
      assert.equal(await tab.locator('main:visible').count(), 0);
      await retry.click();
      await tab.locator('#workspace').waitFor();
      assert.equal(await dialog.count(), 0);
      assert.equal(await card.count(), 0);
      assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
      assert.ok(await nav.isVisible());
      await tab.setViewportSize(desktop);
      await tab.mouse.move(0, 0);
    },
  );
}

export async function checkEmployee(tab, data, current, { test, monthName }) {
  const { employee, reviews, latestReview: latest, trend } = data;
  const code = employee.employeeCode;
  const score = (n) => n + ' / 5';
  const status = reviews.some((r) => r.reviewMonth === current) ? 'Completed' : 'Pending';
  const main = tab.getByRole('main');
  const latestPanel = tab.getByRole('region', { name: /^Latest review/ });
  await test(code + ' identity, current status, review count and latest month', async () => {
    const info = tab.getByRole('region', { name: 'My profile' });
    for (const value of [employee.fullName, code, employee.department, employee.jobTitle]) {
      await info.getByText(value, { exact: true }).waitFor();
    }
    assert.equal(await tab.getByTestId('employee-review-status').innerText(), status);
    assert.equal(
      await tab.getByTestId('employee-review-count').innerText(),
      String(reviews.length),
    );
    assert.equal(
      await tab.getByTestId('employee-overall-rating').innerText(),
      score(latest.overallRating),
    );
    assert.ok(
      (await latestPanel.locator('h2').innerText()).includes(monthName(latest.reviewMonth)),
    );
    if (status === 'Pending') {
      const explanation = await latestPanel.getByText(/review is pending/).innerText();
      assert.ok(
        explanation.includes(monthName(current)) &&
          explanation.includes(monthName(latest.reviewMonth)),
      );
    }
    assert.equal(await main.locator('form,textarea,input').count(), 0);
  });
  async function checkReview(container, review) {
    assert.equal(review.employeeId, employee.id);
    assert.deepEqual(
      await container.locator('dd').allInnerTexts(),
      [review.outputQuality, review.attendance, review.teamwork].map(score),
    );
    await container.getByText(review.comment, { exact: true }).waitFor();
    assert.equal(await container.locator('time').getAttribute('datetime'), review.createdAt);
  }
  await test(code + ' latest ratings, feedback and timestamp match the employee API', () =>
    checkReview(latestPanel, latest),
  );
  await test(code + ' six calendar months show actual scores and gaps', async () => {
    const chart = tab.getByRole('region', { name: 'Performance trend' });
    assert.equal(await chart.getByRole('button').count(), 6);
    for (let i = 0; i < 6; i++) {
      const date = new Date(current + '-01T00:00:00Z');
      date.setUTCMonth(date.getUTCMonth() - i);
      const month = date.toISOString().slice(0, 7);
      const entry = trend.find((p) => p.month === month);
      const label =
        monthName(month) +
        '. Output quality ' +
        (entry?.outputQuality ?? 'unrated') +
        ', Attendance ' +
        (entry?.attendance ?? 'unrated') +
        ', Teamwork ' +
        (entry?.teamwork ?? 'unrated');
      await button(chart, label).focus();
      await chart.getByText(monthName(month), { exact: true }).waitFor();
      await tab.keyboard.press('Escape');
    }
  });
  await test(code + ' keyboard navigation and expandable monthly history', async () => {
    const history = tab.locator('#review-history');
    const nav = tab.getByRole('navigation', { name: 'Employee' });
    const historyLink = nav.getByRole('link', { name: 'Review history' });
    await historyLink.click();
    await tab.waitForURL('**/employee#review-history');
    await nav.locator('[aria-current][href="#review-history"]').waitFor();
    assert.ok(await focused(history));
    assert.equal(await history.locator('details').count(), reviews.length);
    for (const [index, review] of reviews.entries()) {
      const item = history.locator('details').nth(index);
      const summary = item.locator('summary');
      assert.ok((await summary.innerText()).includes(monthName(review.reviewMonth)));
      assert.ok((await summary.innerText()).includes(score(review.overallRating)));
      await summary.press('Enter');
      await checkReview(item, review);
      await summary.press('Space');
      assert.equal(await item.getAttribute('open'), null);
    }
    await nav.getByRole('link', { name: 'My performance' }).click();
    await tab.waitForURL('**/employee#main');
    await nav.locator('[aria-current][href="#main"]').waitFor();
    assert.ok(await focused(main));
  });
}
