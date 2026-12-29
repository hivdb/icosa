const fs = require('fs');
const path = require('path');
const {test, expect} = require('../fixtures');
const {logReport, download, tableText} = require('../helpers');

const FASTA = path.join(__dirname, '../data/sequences.fasta');

async function openForm(page) {
  await page.goto('/hiv/by-sequences/');
  await expect(page.getByText('Upload text file:')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const formState = page => page.evaluate(() => ({
  header: document.querySelector('input[name=header]').value,
  sequence: document.querySelector('textarea').value,
  options: Array.from(
    document.querySelectorAll('input[type=radio],input[name^=output-option]')
  ).map(input => [
    document.querySelector(`label[for="${input.id}"]`)?.innerText.trim(),
    input.checked
  ]),
  buttons: Array.from(document.querySelectorAll('button')).map(
    button => `${button.innerText.trim()}${button.disabled ? ' (off)' : ''}`
  )
}));

const analyze = page => page.getByRole('button', {name: 'Analyze'}).click();

test('page looks the same', async ({page}) => {
  await openForm(page);
  await expect.soft(page).toHaveScreenshot('form.png', {fullPage: true});
});

test('entering sequences', async ({page, journal}) => {
  await openForm(page);
  const log = async step => journal.add(step, await formState(page));
  await log('open');
  await page.locator('input[name=header]').fill('my header');
  await log('header only');
  await page.locator('textarea').fill('CCTCAAATCACT');
  await log('header and sequence');
  await page.getByRole('button', {name: 'Reset'}).click();
  await log('reset');
  await page.locator('input[type=file]').first().setInputFiles(FASTA);
  await expect(page.locator('textarea')).not.toHaveValue('');
  await log('upload');
  await page.getByText('Load Examples').click();
  await expect(page.getByText('Select an example:')).toBeVisible();
  await expect.soft(page).toHaveScreenshot('examples.png', {fullPage: true});
  await page.getByText('Protease/RT sequences (N=10)').click();
  await expect(page.getByText('Select an example:')).toBeHidden();
  await log('example');
  await page.getByText('Machine-readable data').click();
  await log('choose machine-readable data');
  await page.getByText('Mutation list', {exact: true}).click();
  await log('exclude the mutation list');
  await expect.soft(page).toHaveScreenshot('options.png', {fullPage: true});
  journal.expect('form');
});

test('report, table sorting and copying', async ({page, journal}) => {
  await openForm(page);
  await page.locator('textarea').fill(fs.readFileSync(FASTA, 'utf8'));
  await analyze(page);
  await logReport(page, journal);
  await expect.soft(page).toHaveScreenshot('report.png', {fullPage: true});

  const table = page.locator('table').filter({hasText: 'Rule'}).first();
  journal.add('table', await tableText(table));
  const header = table.locator('th').nth(1);
  for (const step of ['ascending', 'descending', 'unsorted']) {
    await header.click();
    await page.waitForTimeout(500);
    journal.add(`click the header: ${step}`, await tableText(table));
  }

  const container = table.locator('xpath=../..');
  await container.getByRole('button', {name: 'Copy to clipboard'}).click();
  await page.waitForFunction(() => window.copiedText !== null);
  journal.add('copied', await page.evaluate(() => window.copiedText));
  await container.getByRole('button', {name: 'More options'}).click();
  journal.add('more options', await container.innerText());
  journal.add('CSV', await download(
    page, () => container.getByText('Download CSV').click()
  ));
  journal.expect('report');
});

test('machine-readable data', async ({page}) => {
  await openForm(page);
  await page.locator('textarea').fill(fs.readFileSync(FASTA, 'utf8'));
  await page.getByText('Machine-readable data').click();
  const files = await download(page, () => analyze(page));
  expect.soft(files.map(([name]) => name).join('\n'))
    .toMatchSnapshot('files.txt');
  for (const [name, content] of files) {
    expect.soft(content)
      .toMatchSnapshot(`download-${path.basename(name).replace(/\W+/g, '-')}.txt`);
  }
});
