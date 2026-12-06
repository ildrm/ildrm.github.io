import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const pages = ['/', '/projects.html', '/experience.html', '/contact.html', '/404.html'];
const repositories = JSON.parse(readFileSync(new URL('../assets/data/repositories.json', import.meta.url), 'utf8')).repositories;
const featured = JSON.parse(readFileSync(new URL('../assets/data/featured-projects.json', import.meta.url), 'utf8'));

for (const path of pages) {
  test(`${path} renders and passes axe`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('main')).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('mobile navigation and contact paths work', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await expect(page.locator('.hero-name')).toContainText('Shahin');
  await page.locator('.mobile-nav summary').click();
  await page.locator('.mobile-nav-links a[href="projects.html"]').click();
  await expect(page).toHaveURL(/projects\.html$/);
  await expect(page.locator('h1')).toContainText('Engineering projects');
});

test('expertise cards align without overlapping and local fonts load', async ({ page }) => {
  for (const [width, expectedRows] of [[1440, [3, 2]], [768, [2, 2, 1]], [375, [1, 1, 1, 1, 1]]]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const layout = await page.evaluate(() => ({
      fonts: [...document.fonts].filter(font => ['Space Grotesk', 'IBM Plex Mono'].includes(font.family)).map(font => font.status),
      cards: [...document.querySelectorAll('.classification-grid .class-item')].map(card => {
        const rect = card.getBoundingClientRect();
        return { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom };
      })
    }));
    expect(layout.fonts.length, `font declarations at ${width}px`).toBe(2);
    expect(layout.fonts.every(status => status === 'loaded'), `fonts at ${width}px`).toBe(true);
    let index = 0;
    for (const count of expectedRows) {
      const row = layout.cards.slice(index, index + count);
      expect(Math.max(...row.map(card => card.y)) - Math.min(...row.map(card => card.y)), `row alignment at ${width}px`).toBeLessThanOrEqual(1);
      for (let cardIndex = 1; cardIndex < row.length; cardIndex++) {
        expect(row[cardIndex].x - row[cardIndex - 1].right, `card gap at ${width}px`).toBeGreaterThanOrEqual(10);
      }
      if (index) expect(row[0].y - layout.cards[index - 1].bottom, `row gap at ${width}px`).toBeGreaterThanOrEqual(10);
      index += count;
    }
  }
});

test('navigation stays usable at small, tablet, and error-page widths', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto('/');
  const brand = await page.locator('.brand').boundingBox();
  const menu = await page.locator('.mobile-nav').boundingBox();
  expect(brand.x + brand.width).toBeLessThan(menu.x);
  expect(menu.x + menu.width).toBeLessThanOrEqual(320);
  await page.locator('.mobile-nav summary').click();
  await expect(page.locator('.mobile-nav-links a')).toHaveCount(4);
  await expect(page.locator('.mobile-nav-links a').last()).toBeVisible();

  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto('/');
  await expect(page.locator('.mobile-nav')).toBeHidden();
  await expect(page.locator('.site-nav > a')).toHaveCount(4);
  for (const link of await page.locator('.site-nav > a').all()) await expect(link).toBeVisible();

  await page.setViewportSize({ width: 320, height: 812 });
  const missing = await page.goto('/missing/nested/path');
  expect(missing.status()).toBe(404);
  await page.locator('.mobile-nav summary').click();
  await page.locator('.mobile-nav-links a[href="/contact.html"]').click();
  await expect(page).toHaveURL(/contact\.html$/);
});

test('repository filters, sort, and empty state work', async ({ page }) => {
  await page.goto('/projects.html');
  const rows = page.locator('.repo-row');
  await expect(rows).toHaveCount(repositories.length);
  for (const project of featured) {
    const repositoryLink = `a[href="https://github.com/ildrm/${project.slug}"]`;
    await expect(rows.filter({ has: page.locator(repositoryLink) }).locator('.repo-summary')).toHaveText(project.summary);
  }
  await page.locator('#repo-search').fill('doris-jalali-date');
  await expect(rows.filter({ visible: true })).toHaveCount(1);
  await page.locator('#repo-search').fill('a-query-with-no-results');
  await expect(page.locator('#repo-empty')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('#repo-search')).toBeFocused();
  await expect(rows.filter({ visible: true })).toHaveCount(repositories.length);
  await page.locator('#repo-status').selectOption('fork');
  await expect(rows.filter({ visible: true })).toHaveCount(repositories.filter(item => item.fork).length);
  await page.locator('#repo-status').selectOption('');
  await page.locator('#repo-sort').selectOption('name-desc');
  const ordered = repositories.map(repo => repo.name).sort(new Intl.Collator('en', { sensitivity: 'base' }).compare);
  await expect(rows.first().locator('.repo-name')).toHaveText(ordered.at(-1));
});

test('essential content and mobile navigation work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/');
  await expect(page.locator('.hero-intro')).toBeVisible();
  await expect(page.locator('.featured-card')).toHaveCount(3);
  await expect(page.locator('.study-image')).toBeVisible();
  await expect(page.locator('.study-controls')).toBeHidden();
  await page.goto('http://127.0.0.1:4173/projects.html');
  await expect(page.locator('.repo-row')).toHaveCount(repositories.length);
  await page.goto('http://127.0.0.1:4173/');
  await page.locator('.mobile-nav summary').click();
  await page.locator('.mobile-nav-links a[href="contact.html"]').click();
  await expect(page).toHaveURL(/contact\.html$/);
  await expect(page.locator('a[href^="mailto:"]')).toBeVisible();
  await context.close();
});

test('reduced motion keeps the original portrait and skips the drawing worker', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-intro')).toBeVisible();
  await expect(page.locator('#motion-toggle')).toBeHidden();
  await expect(page.locator('.portrait-source')).toBeVisible();
  expect(page.workers()).toHaveLength(0);
});

test('the geometry study rotates with the keyboard', async ({ page }) => {
  await page.goto('/');
  const angle = page.getByRole('slider', { name: 'Rotate' });
  await angle.focus();
  await angle.press('ArrowRight');
  await expect(page.locator('.study-controls output')).toHaveText('3°');
  const canvas = page.locator('.study-plot canvas');
  await expect(canvas).toBeVisible();
  const firstView = await canvas.evaluate(element => element.toDataURL());
  await angle.press('ArrowRight');
  await expect(page.locator('.study-controls output')).toHaveText('6°');
  expect(await canvas.evaluate(element => element.toDataURL())).not.toBe(firstView);
});

test('the portrait draws on request, pauses, and resumes', async ({ page }) => {
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const toggle = page.locator('#motion-toggle');
    const caption = page.locator('#portrait-caption');
    await expect(caption).toHaveText('Family portrait');
    expect(page.workers()).toHaveLength(0);
    await toggle.click();
    await expect(page.locator('body')).toHaveClass(/portrait-ready/);
    const canvas = page.locator('.portrait-canvas');
    await expect(canvas).toHaveCSS('opacity', '1');
    const pixels = await canvas.evaluate(element => element.toDataURL());
    await expect.poll(() => canvas.evaluate(element => element.toDataURL())).not.toBe(pixels);
    await toggle.click();
    await expect(toggle).toHaveText('Resume drawing');
    const count = await caption.textContent();
    await toggle.click();
    await expect(toggle).toHaveText('Pause drawing');
    await expect(caption).not.toHaveText(count);
  }
});

test('the photograph survives a drawing worker failure', async ({ page }) => {
  await page.route('**/portrait-geometrize-worker.js', route => route.abort());
  await page.goto('/');
  await page.locator('#motion-toggle').click();
  await expect(page.locator('#portrait-caption')).toHaveText('Drawing unavailable');
  await expect(page.locator('.portrait-source')).toBeVisible();
  await expect(page.locator('.portrait-canvas')).toHaveCSS('opacity', '0');
});

test('representative widths have no horizontal overflow', async ({ page }) => {
  for (const width of [320, 360, 375, 390, 430, 760, 761, 768, 900, 901, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of pages) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(1);
    }
  }
});
