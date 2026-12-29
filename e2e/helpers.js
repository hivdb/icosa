const JSZip = require('jszip');
const {expect} = require('playwright/test');

const singleLine = text => text.replace(/\s+/g, ' ').trim();

/** Waits for a report and records its address, title, text and links. */
async function logReport(page, journal) {
  await expect(page).toHaveURL(/\/report\//);
  await expect(page.locator('article[data-loaded=true]').first())
    .toBeVisible({timeout: 30000});
  await logPage(page, journal, page.locator('main'));
  journal.add('page title', await page.title());
}

/** Parts of a page, such as genome maps, are drawn after the data arrived. */
async function waitForSameText(main) {
  let before;
  await expect.poll(async () => {
    const text = await main.innerText();
    const same = text === before;
    before = text;
    return same;
  }, {intervals: [500], timeout: 15000}).toBe(true);
}

/** Records the address, text and links of a page. */
async function logPage(page, journal, main) {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  await waitForSameText(main);
  journal.add('url', new URL(page.url()).search);
  journal.add('text', (await main.innerText())
    .split('\n').map(singleLine).filter(line => line));
  journal.add('links', await main.locator('a[href]').evaluateAll(
    links => links.map(link => [
      link.innerText.trim(), link.getAttribute('href')
    ])
  ));
}

/** Runs an action that saves a file. Returns [[name, content], ...]. */
async function download(page, action) {
  const [saved] = await Promise.all([
    page.waitForEvent('download', {timeout: 45000}), action()
  ]);
  const chunks = [];
  for await (const chunk of await saved.createReadStream()) {
    chunks.push(chunk);
  }
  const content = Buffer.concat(chunks);
  const name = saved.suggestedFilename();
  if (!name.endsWith('.zip')) {
    return [[name, content.toString()]];
  }
  const {files} = await JSZip.loadAsync(content);
  return Promise.all(
    Object.values(files).filter(({dir}) => !dir)
      .sort((a, b) => a.name < b.name ? -1 : 1)
      .map(async file => [file.name, await file.async('string')])
  );
}

/** Reads the visible cells of a table. */
const tableText = table => table.locator('tr').evaluateAll(
  rows => rows.map(row => Array.from(row.cells).map(
    cell => cell.innerText.replace(/\s+/g, ' ').trim()
  ))
);

module.exports = {logPage, logReport, download, tableText};
