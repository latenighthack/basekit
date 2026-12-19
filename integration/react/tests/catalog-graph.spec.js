import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

// Exercise the standalone resource with GraphModel-shaped data, independent of the demo app.
const template = readFileSync(new URL(
  '../../../basekit-catalog-codegen/src/main/resources/com/latenighthack/basekit/catalog/tool/catalog-graph.html',
  import.meta.url,
), 'utf8');

function screen(name, targets = []) {
  const events = targets.map((target, i) => ({
    id: `${name}|${name}|onOpen${i}|${target}`, kind: 'action', method: `onOpen${i}`, target,
  }));
  return {
    name, route: name === 'Home' ? '/' : null, screen: true, reachable: true,
    items: [{ vm: name, self: true, events }],
  };
}

const leaves = Array.from({ length: 18 }, (_, i) => `Item${i}`);
const catalog = [
  screen('Home', [...leaves, 'Item0']),
  ...leaves.map(name => screen(name, name === 'Item0' ? ['Home'] : [])),
  // Both external sources need a link even though Home already opens Item0.
  screen('Shortcut', ['Item0', 'Item1']), screen('External', ['Item0']),
];

async function openGraph(page, nodes = catalog, query = '') {
  const body = template.replaceAll('__CATALOG_TITLE__', 'Test catalog')
    .replace('__CATALOG_DATA__', JSON.stringify({ nodes, vms: {}, types: {} }));
  await page.route('**/catalog.html*', route => route.fulfill({ contentType: 'text/html', body }));
  await page.goto('/catalog.html' + query);
}

test('Map keeps entry paths and external sources, and All edges restores parallel and return events', async ({ page }) => {
  await openGraph(page);
  await expect(page.locator('[data-layout=map]')).toHaveAttribute('aria-pressed', 'true');
  // A horizontal SVG line can be painted even with zero bounding-box height.
  const connections = () => page.locator('#overview .edge').evaluateAll(groups =>
    groups.filter(group => getComputedStyle(group).display !== 'none').map(group => group.dataset.event.split('|')));
  const primary = await connections();
  expect(primary).toHaveLength(20);
  expect(primary.filter(([source]) => source === 'Home').map(parts => parts[3])).toEqual(leaves);
  expect(primary.map(([source]) => source)).toEqual(expect.arrayContaining(['External', 'Shortcut']));
  await page.getByText('Home', { exact: true }).hover();
  await expect(page.locator('#overview .dim, #overview .edge.hl')).toHaveCount(0);
  await page.locator('#all-edges').click();
  expect(await connections()).toHaveLength(23);
  await page.getByText('Item0', { exact: true }).click();
  await expect(page.locator('#canvas .edge:not(#overview *)')).toHaveCount(5);
  await expect(page.locator('.event-row:visible')).toHaveCount(1);
  await page.locator('#sources').click();
  await expect(page.locator('.event-row:visible')).toHaveCount(5);
  await expect(page.locator('#canvas .edge:not(#overview *)')).toHaveCount(5);
  await page.keyboard.press('Escape');
  expect(await connections()).toHaveLength(23);
});

test('Map and Balanced reflow after resizing, including a resize in focus', async ({ page }) => {
  const wide = { width: 1600, height: 600 }, narrow = { width: 390, height: 920 };
  const columns = () => page.locator('#overview .node').evaluateAll(nodes =>
    new Set(nodes.map(node => node.transform.baseVal[0].matrix.e + node.querySelector('.box').getBBox().width / 2)).size);
  await page.setViewportSize(wide);
  await openGraph(page);
  const wideColumns = await columns();
  await page.setViewportSize(narrow);
  await expect.poll(columns).toBeLessThan(wideColumns);
  await page.locator('[data-layout=balanced]').click();
  const narrowColumns = await columns();
  await page.locator('#search').fill('Item0');
  await page.locator('#search').press('Enter');
  await page.setViewportSize(wide);
  await expect(page.locator('.node.focus .title')).toHaveText('Item0');
  await page.locator('#reset-view').click();
  await expect.poll(columns).toBeGreaterThan(narrowColumns);
  await expect(page.locator('#overview .match .title')).toHaveText('Item0');
  await page.locator('[data-layout=layers]').click();
  expect(await columns()).toBe(2);
  await expect(page.locator('#overview .event-row')).toHaveCount(23);
});

test('small catalogs default to Layers and support a Map deep link', async ({ page }) => {
  await openGraph(page, [screen('Home', ['Detail']), screen('Detail', ['Home'])]);
  await expect(page.locator('[data-layout=layers]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/catalog.html?layout=map#focus=Detail');
  await expect(page.locator('.node.focus .title')).toHaveText('Detail');
  await page.locator('#reset-view').click();
  await expect(page.locator('[data-layout=map]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#overview .edge.action:not(.stubbed)')).toHaveCSS('display', 'inline');
  await expect(page.locator('#overview .edge.stubbed')).toHaveCSS('display', 'none');
});
