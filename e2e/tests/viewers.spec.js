const {test, expect} = require('../fixtures');
const {logPage} = require('../helpers');

test.use({frozenClock: false});

/** The visible text, without what the menus only tell screen readers */
const text = locator => locator.evaluate(el => {
  const messages = [...el.querySelectorAll('[aria-live]')];
  messages.forEach(({style}) => style.setProperty('display', 'none'));
  const visible = el.innerText.replace(/\s+/g, ' ').trim();
  messages.forEach(({style}) => style.removeProperty('display'));
  return visible;
});

const options = page => page.getByRole('option')
  .evaluateAll(els => els.map(el => el.innerText.trim()));

test.describe('genome viewer', () => {
  test('choosing a preset', async ({page, journal}) => {
    await page.goto('/genome-viewer/');
    const placeholder = page.getByText('Choose a genome view...');
    await expect(placeholder).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect.soft(page).toHaveScreenshot('genome-index.png');
    await placeholder.click({force: true});
    journal.add('options', await options(page));
    await expect.soft(page).toHaveScreenshot('genome-menu.png');
    await page.getByRole('option').first().click();
    await expect(page.locator('svg text').first()).toBeVisible();
    // The buttons only show with the mouse over the map. Where the mouse was,
    // the browser doesn't always notice that the map appeared under it.
    await page.locator('svg:has(text)').first().hover({position: {x: 300, y: 60}});
    await expect(page.getByText('Download SVG')).toBeVisible();
    await expect(page.getByText('This work is made available')).toBeVisible();
    await logPage(page, journal, page.locator('body'));
    await expect.soft(page).toHaveScreenshot(
      'genome-map.png', {fullPage: true}
    );
    journal.expect('genome');
  });
});

test.describe('mutation annotation viewer', () => {
  const openSpike = async page => {
    await page.goto('/mut-annot-viewer/SARS2S/');
    await expect(page.getByText('Select a region:')).toBeVisible();
    await expect(page.locator('canvas').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
  };

  test('choosing a gene', async ({page, journal}) => {
    await page.goto('/mut-annot-viewer/');
    const placeholder = page.getByText('Choose a gene to view...');
    await expect(placeholder).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect.soft(page).toHaveScreenshot('annot-index.png');
    await placeholder.click({force: true});
    journal.add('options', await options(page));
    await expect.soft(page).toHaveScreenshot('annot-menu.png');
    await page.getByRole('option').first().click();
    await expect(page.getByText('Select a region:')).toBeVisible();
    journal.add('url', page.url());
    journal.expect('annot-index');
  });

  test('regions and annotations', async ({page, journal}) => {
    await openSpike(page);
    const log = async step => journal.add(step, {
      search: new URL(page.url()).search,
      options: await options(page),
      text: await text(page.locator('section').first())
    });
    await log('open');
    await expect.soft(page).toHaveScreenshot('annot.png', {fullPage: true});

    await page.getByText('S1 (1-686)').click();
    await log('open the region menu');
    await expect.soft(page).toHaveScreenshot('annot-region-menu.png');
    await page.getByRole('option', {name: 'RBD (306-534)'}).click();
    await log('choose RBD');
    await expect.soft(page).toHaveScreenshot(
      'annot-rbd.png', {fullPage: true}
    );

    // After a choice the menu shows that choice, so find it by its heading
    const menu = heading => page.locator('h3', {hasText: heading})
      .locator('xpath=following-sibling::*[1]');
    await menu('mAb epitope').click();
    await log('open the epitope menu');
    await expect.soft(page).toHaveScreenshot('annot-epitope-menu.png');
    await page.getByRole('option').nth(1).click();
    await log('choose an epitope');
    await menu('mAb epitope').click();
    await page.getByRole('option').nth(3).click();
    await log('choose two epitopes');
    await menu('variants').click();
    await page.getByRole('option').nth(2).click();
    await log('choose a variant');
    await page.getByText('mAb resist. mutations').first().click();
    await log('show resistance mutations');
    await expect.soft(page).toHaveScreenshot(
      'annot-chosen.png', {fullPage: true}
    );
    journal.expect('annot');
  });

  test('comments and structure of a position', async ({page, journal}) => {
    await openSpike(page);
    await page.getByText('S1 (1-686)').click();
    await page.getByRole('option', {name: 'RBD (306-534)'}).click();
    const {x, y} = await page.locator('canvas').first().boundingBox();
    await page.mouse.move(x + 200, y + 57);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page.locator('button[name=footnote-opener]')).toBeEnabled();
    const button = page.locator('button[name=footnote-opener]');
    journal.add('selected', await text(button));
    const [popup] = await Promise.all([
      page.waitForEvent('popup'), button.click()
    ]);
    await expect(popup.getByRole('button', {name: 'Close'})).toBeVisible();
    await logPage(popup, journal, popup.locator('body'));
    await popup.waitForTimeout(3000);
    await expect.soft(popup).toHaveScreenshot('annot-popup.png');
    await popup.bringToFront();
    await popup.getByText('RBD (6M0J)').click({force: true});
    await popup.locator('.view-select__option', {hasText: 'Spike (6VXX)'})
      .click();
    await popup.waitForTimeout(3000);
    await expect.soft(popup).toHaveScreenshot('annot-popup-spike.png');
    journal.expect('annot-popup');
  });
});
