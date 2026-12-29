const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {test, expect} = require('../fixtures');
const {logReport} = require('../helpers');

const data = name => fs.readFileSync(path.join(__dirname, '../data', name));

const VIRUSES = [
  {name: 'hbv', mutations: ['RT:M204V', 'RT:L180M', 'S:G145R'], reads: true},
  {name: 'hcv', mutations: ['NS3:Q80K', 'NS5A_NTD:Y93H', 'NS5B:S282T'], reads: false},
  {name: 'ebv', mutations: ['GP:A82V', 'L:D759G'], reads: true},
  {name: 'sars2', mutations: ['S:N501Y', 'S:E484K', '_3CLpro:E166V'], reads: true},
  // The site only offers the sequence form for HIV-2
  {name: 'hiv2', mutations: null, reads: false}
];

const analyze = page => page.getByRole('button', {name: 'Analyze'}).click();

for (const {name, mutations, reads} of VIRUSES) {
  if (mutations) {
    test(`${name}: mutations`, async ({page, journal}) => {
      await page.goto(`/${name}/by-patterns/`);
      const input = page.getByPlaceholder('Enter/paste mutations').first();
      await expect(input).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      // Intended change, see README.md
      await expect.soft(page).toHaveScreenshot(`${name}-form.png`, {
        fullPage: true,
        mask: ['Analyze', 'Reset'].map(
          button => page.getByRole('button', {name: button})
        )
      });
      for (const mutation of mutations) {
        await input.pressSequentially(mutation);
        await input.press('Enter');
      }
      await expect.soft(page).toHaveScreenshot(
        `${name}-tags.png`, {fullPage: true}
      );
      await analyze(page);
      await logReport(page, journal);
      await expect.soft(page).toHaveScreenshot(
        `${name}-report.png`, {fullPage: true}
      );
      journal.expect(`${name}-mutations`);
    });
  }

  test(`${name}: sequences`, async ({page, journal}) => {
    await page.goto(`/${name}/by-sequences/`);
    await expect(page.locator('textarea')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect.soft(page).toHaveScreenshot(
      `${name}-sequences-form.png`, {fullPage: true}
    );
    await page.locator('textarea').fill(data(`${name}.fasta`).toString());
    await analyze(page);
    await logReport(page, journal);
    await expect.soft(page).toHaveScreenshot(
      `${name}-sequences-report.png`, {fullPage: true}
    );
    journal.expect(`${name}-sequences`);
  });

  if (reads) {
    test(`${name}: sequence reads`, async ({page, journal}) => {
      await page.goto(`/${name}/by-reads/`);
      await expect(page.getByText('Minimum read depth:')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect.soft(page).toHaveScreenshot(
        `${name}-reads-form.png`, {fullPage: true}
      );
      await page.locator('input[name=reads-file]').setInputFiles({
        name: 'sample.codfreq.txt',
        mimeType: 'text/plain',
        buffer: zlib.gunzipSync(data(`${name}.codfreq.txt.gz`))
      });
      await expect(page.getByRole('button', {name: 'Analyze'})).toBeEnabled();
      await analyze(page);
      await logReport(page, journal);
      await expect.soft(page).toHaveScreenshot(
        `${name}-reads-report.png`, {fullPage: true}
      );
      journal.expect(`${name}-reads`);
    });
  }
}
