const {test, expect} = require('../fixtures');
const {logPage, tableText} = require('../helpers');

for (const name of ['markdown-debugger', 'markdown-debugger2']) {
  test(name, async ({page, journal}) => {
    await page.goto(`/${name}/`);
    // The page fills in its references two seconds after it is shown
    await expect(page.getByText('aaaa').first())
      .toBeAttached({timeout: 15000});
    await expect(page.getByText('. . .')).toHaveCount(0);
    await logPage(page, journal, page.locator('body'));
    for (const table of await page.locator('table').all()) {
      journal.add('table', await tableText(table));
    }
    await expect.soft(page).toHaveScreenshot(
      `${name}.png`, {fullPage: true}
    );
    journal.expect(name);
  });
}
