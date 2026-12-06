import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

test('offline import, object-specific plot, table, SVG export, and reload', async (t) => {
  const browser = await chromium.launch(
    process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}
  );
  t.after(() => browser.close());
  const context = await browser.newContext({ offline: true, acceptDownloads: true });
  const page = await context.newPage();
  const errors = [];
  const outgoing = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (/^https?:/i.test(request.url())) outgoing.push(request.url());
  });
  await page.goto(new URL('../index.html', import.meta.url).href);
  assert.equal(new URL(page.url()).protocol, 'file:');
  await page.locator('#file').setInputFiles(fileURLToPath(new URL('../examples/synthetic-curves.csv', import.meta.url)));
  await page.waitForFunction(() => document.querySelector('#count').textContent === '4 points | 1 invalid row omitted');
  assert.equal(await page.locator('#series option:checked').textContent(), 'Synthetic A');
  assert.equal(await page.locator('#chart circle[fill="#276650"]').count(), 4);
  assert.equal(await page.locator('#chart circle[fill="#b04223"]').count(), 3);
  assert.equal(await page.locator('#chart line[stroke="#91afa2"]').count(), 4);
  const curve = await page.locator('#chart path[stroke="#b04223"]').getAttribute('d');
  assert.equal([...curve.matchAll(/M/g)].length, 2, 'blank curve value breaks the line');

  await page.getByRole('button', { name: 'Table', exact: true }).click();
  const radii = () => page.locator('#body tr td:first-child').allTextContents();
  assert.deepEqual(await radii(), ['1', '2', '3', '4']);
  await page.locator('#series').selectOption('Synthetic B');
  assert.equal(await page.locator('#count').textContent(), '3 points');
  assert.deepEqual(await radii(), ['1', '2', '4']);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export SVG' }).click(),
  ]);
  assert.equal(download.suggestedFilename(), 'radial-curve.svg');
  const file = await readFile(await download.path(), 'utf8');
  const svg = await page.evaluate(source => {
    const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
    return {
      root: doc.documentElement.localName,
      observed: doc.querySelectorAll('circle[fill="#276650"]').length,
      supplied: doc.querySelectorAll('circle[fill="#b04223"]').length,
      strings: [...doc.querySelectorAll('text')].map(node => node.textContent),
      invalid: /(?:NaN|Infinity)/.test(source),
    };
  }, file);
  assert.equal(svg.root, 'svg');
  assert.equal(svg.observed, 3);
  assert.equal(svg.supplied, 3);
  assert.ok(svg.strings.includes('radius') && svg.strings.includes('observed'));
  assert.equal(svg.invalid, false);
  assert.equal(await page.getByRole('button', { name: 'Table', exact: true }).getAttribute('aria-pressed'), 'true');

  await page.reload();
  assert.equal(await page.locator('#source').textContent(), 'No file selected');
  assert.equal(await page.getByRole('button', { name: 'Export SVG' }).isDisabled(), true);
  assert.deepEqual(outgoing, []);
  assert.deepEqual(errors, []);
});
