const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { chromium } = require('playwright');

(async () => {
  const { preview } = await import('vite');
  const server = await preview({ preview: { host: '127.0.0.1', port: 5174, strictPort: true } });
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
        : {}),
    });
    const context = await browser.newContext({
      reducedMotion: 'reduce',
      viewport: { width: 1440, height: 1000 },
    });
    const page = await context.newPage();
    const pageErrors = [];
    page.on('pageerror', error => pageErrors.push(error.message));

    // Keep browser checks deterministic and avoid sending real requests to Google.
    // The local analytics loader still runs and its consent defaults are checked below.
    for (const url of [
      'https://www.googletagmanager.com/**',
      'https://www.google-analytics.com/**',
      'https://stats.g.doubleclick.net/**',
    ]) {
      await page.route(url, route => route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: '',
      }));
    }

    const html = await readFile('dist/index.html', 'utf8');
    assert(html.includes('Decisions get lost between meetings, chats and handovers.'));
    assert(html.includes('See how Vimbre works'));
    assert(html.includes('Yahoo Mail does not currently have a direct connection.'));
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    const schemaOpen = html.indexOf('<script type="application/ld+json">');
    assert(schemaOpen >= 0, 'Prerendered structured data exists');
    const schemaStart = schemaOpen + '<script type="application/ld+json">'.length;
    const schemaEnd = html.indexOf('</script>', schemaStart);
    const structured = JSON.parse(html.slice(schemaStart, schemaEnd));
    assert.equal(structured['@graph'].find(item => item['@type'] === 'FAQPage').mainEntity.length, 6);

    await page.goto('http://127.0.0.1:5174/');
    const heading = page.getByRole('heading', {
      name: 'Declutter your conversations, decisions and handovers.',
    });
    await heading.waitFor();
    assert.equal(await page.title(), 'Vimbre | Declutter your conversations, decisions and handovers.');
    assert.equal(await page.locator('h1').count(), 1);
    assert.equal(
      await page.locator('.rs-hero-subhead').innerText(),
      'Decisions get lost between meetings, chats and handovers. Vimbre captures them with the reason why, turns them into tasks and clear record so the next person never starts from zero.',
    );
    assert.equal(await page.locator('.public-hero-eyebrow').innerText(), 'Work continuity software');

    const heroActions = page.locator('.public-hero .rs-actions');
    const startFree = heroActions.getByRole('link', { name: 'Start free', exact: true });
    assert.equal(await startFree.getAttribute('href'), '/signup');
    const tour = heroActions.getByRole('link', { name: /Take the product tour/ });
    assert.equal(await tour.getAttribute('href'), '/#product-demo');
    assert.equal(await page.locator('.public-hero-preview').count(), 1);
    assert.equal(await page.locator('.public-hero-preview iframe').count(), 1);

    const demo = page.locator('#product-demo');
    assert.equal(await demo.getByRole('heading', { name: 'See how Vimbre works' }).count(), 1);
    const steps = demo.getByRole('group', { name: 'Walkthrough steps' }).getByRole('button');
    assert.equal(await steps.count(), 6);

    const yahoo = page.locator('.public-integrations article').filter({
      has: page.getByRole('heading', { name: 'Yahoo Mail', exact: true }),
    });
    assert.equal(await yahoo.getByText('Connect', { exact: true }).count(), 1);
    assert.equal(await yahoo.getByText('Bring selected email into Capture.', { exact: true }).count(), 1);

    const plans = page.locator('.rs-plan');
    assert.equal(await plans.count(), 5);
    const planNames = ['Free', 'Starter', 'Growth', 'Business', 'Enterprise'];
    for (const [index, plan] of (await plans.all()).entries()) {
      assert.equal(await plan.locator('h3').innerText(), planNames[index]);
      const items = await plan.locator('li').allInnerTexts();
      const dailyIndex = items.findIndex(item => /AI requests per day/.test(item));
      const monthlyIndex = items.findIndex(item => /AI requests per month/.test(item));
      assert(dailyIndex >= 0, planNames[index] + ' shows its daily allowance');
      assert(monthlyIndex > dailyIndex, planNames[index] + ' shows daily allowance before monthly total');
    }
    const freeItems = await plans.first().locator('li').allInnerTexts();
    assert(freeItems.includes('3 AI requests per day'));
    assert(freeItems.includes('15 AI requests per month'));

    for (const width of [320, 360, 390, 430, 640, 768, 820, 834, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        'No horizontal overflow at ' + width,
      );
      const visualOrder = await plans.evaluateAll(cards =>
        cards
          .map(card => ({
            name: card.querySelector('h3').textContent,
            box: card.getBoundingClientRect().toJSON(),
          }))
          .sort((a, b) =>
            Math.abs(a.box.y - b.box.y) > 2
              ? a.box.y - b.box.y
              : a.box.x - b.box.x,
          )
          .map(card => card.name),
      );
      assert.deepEqual(visualOrder, planNames, 'Pricing order at ' + width);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    const menu = page.locator('.rs-menu');
    await menu.click();
    assert.equal(await menu.getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');

    await page.waitForFunction(() => typeof window.gtag === 'function');
    const defaults = await page.evaluate(() => {
      const command = window.dataLayer.find(item => item[0] === 'consent' && item[1] === 'default');
      const values = command && command[2];
      return values && {
        analytics_storage: values.analytics_storage,
        ad_storage: values.ad_storage,
        ad_user_data: values.ad_user_data,
        ad_personalization: values.ad_personalization,
      };
    });
    assert.deepEqual(defaults, {
      analytics_storage: 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(), 1);
    await page.addScriptTag({ url: '/vimbre-analytics.js' });
    assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(), 1);
    assert.deepEqual(pageErrors, []);
    await context.close();

    const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const staticPage = await noJs.newPage();
    await staticPage.goto('http://127.0.0.1:5174/');
    await staticPage.getByRole('heading', {
      name: 'Declutter your conversations, decisions and handovers.',
    }).waitFor();
    assert.equal(
      await staticPage.locator('.rs-hero-subhead').innerText(),
      'Decisions get lost between meetings, chats and handovers. Vimbre captures them with the reason why, turns them into tasks and clear record so the next person never starts from zero.',
    );
    await noJs.close();

    console.log('Landing acceptance passed: current copy, hero actions, walkthrough, pricing order, integrations, SEO schema, analytics consent initialization, mobile layout and no-JS content.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.httpServer.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
