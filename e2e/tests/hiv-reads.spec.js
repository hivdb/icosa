const path = require('path');
const {test, expect} = require('../fixtures');
const {logReport, download} = require('../helpers');

const CODFREQ = path.join(__dirname, '../data/DRR030302.codfreq.txt');

async function openForm(page) {
  await page.goto('/hiv/by-reads/');
  await expect(page.getByText('Minimum read depth:')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function upload(page) {
  await page.locator('input[name=reads-file]').setInputFiles(CODFREQ);
  await expect(page.getByRole('button', {name: 'Analyze'})).toBeEnabled();
}

// Intended change, see README.md
const withoutVersion = content => content
  .replace(/"currentVersion": \{[^}]*\}/, '"currentVersion": {}')
  .replace(/,(?:NA,NA|HIVDB,[\d.]+),(\d{4}-\d\d-\d\d)$/m, ',$1');

const analyze = page => page.getByRole('button', {name: 'Analyze'}).click();

test('page looks the same', async ({page}) => {
  await openForm(page);
  await expect.soft(page).toHaveScreenshot('form.png', {fullPage: true});
  await upload(page);
  await expect.soft(page).toHaveScreenshot('uploaded.png', {fullPage: true});
  await page.getByText('Machine-readable data').click();
  await expect.soft(page).toHaveScreenshot('options.png', {fullPage: true});
});

test('threshold menus', async ({page, journal}) => {
  await openForm(page);
  for (const [name, current, next] of [
    ['depth', '≥50', '≥100'], ['mixture', '≤5%', '≤2%'],
    ['detection', '≥10%', '≥20%']
  ]) {
    await page.getByText(current, {exact: true}).click();
    journal.add(name, await page.locator('[role=option]').allInnerTexts());
    await expect.soft(page).toHaveScreenshot(`menu-${name}.png`);
    await page.getByRole('option', {name: next, exact: true}).click();
  }
  await upload(page);
  await analyze(page);
  await expect(page).toHaveURL(/\/report\//);
  journal.add('url', new URL(page.url()).search);
  journal.expect('thresholds');
});

test('report', async ({page, journal}) => {
  await openForm(page);
  await upload(page);
  await analyze(page);
  await logReport(page, journal);
  await expect.soft(page).toHaveScreenshot('report.png', {fullPage: true});
  journal.expect('report');
});

test('machine-readable data', async ({page}) => {
  await openForm(page);
  await upload(page);
  await page.getByText('Machine-readable data').click();
  const files = await download(page, () => analyze(page));
  expect.soft(files.map(([name]) => name).join('\n'))
    .toMatchSnapshot('files.txt');
  for (const [name, content] of files) {
    expect.soft(withoutVersion(content))
      .toMatchSnapshot(`download-${path.basename(name).replace(/\W+/g, '-')}.txt`);
  }
});
