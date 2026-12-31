const {test, expect} = require('../fixtures');
const {logReport} = require('../helpers');

const FORM = '/hiv/by-patterns/';

const geneSection = (page, title) => page.locator('section section').filter({
  has: page.getByRole('heading', {name: title, exact: true})
});

// The cell of a position in the grid of suggested mutations. It does not rely
// on markup of the dropdown library.
const suggestion = (page, gene, position) => page.locator('li').filter({
  has: page.locator(`label[for="mut-${gene}-${position}"]`)
});

async function openForm(page) {
  await page.goto(FORM);
  await expect(page.getByText('Drug display options')).toBeVisible();
  await expect(geneSection(page, 'Integrase')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

// What the user sees in the form
const formState = page => page.evaluate(() => {
  const visible = el => el.getClientRects().length > 0;
  const text = el => el.innerText.replace(/\s+/g, ' ').trim();
  const {activeElement: active} = document;
  // Intended changes, see README.md
  const isEmpty = !document.querySelector('a[href="#remove-mutation"]');
  const ignoreFocus = active.id.startsWith('mut-') ||
    (isEmpty && active.matches('button'));
  return {
    path: window.location.pathname,
    tags: Array.from(document.querySelectorAll('section section')).map(section => [
      text(section.querySelector('h2')),
      Array.from(section.querySelectorAll('a[href="#remove-mutation"]'))
        .map(({parentElement: tag}) => (
          text(tag).replace(/ ?x$/, '') +
          (tag.dataset.error === 'true' ? ' (error)' : '')
        ))
    ]),
    errors: Array.from(document.querySelectorAll('[data-display="true"]'))
      .map(elem => text(elem).replace(/(Invalid mutation: .+) \1/, '$1')),
    uncheckedDrugs: Array.from(
      document.querySelectorAll('input[name=drugs]:not(:checked)')
    ).map(({value}) => value),
    openOptions: Array.from(document.querySelectorAll('[role=option]'))
      .filter(visible).map(text),
    focus: !ignoreFocus && active.matches('input,button,a,[role=tab]') ?
      (active.placeholder || text(active) || active.id || active.name) : null,
    buttons: Array.from(document.querySelectorAll('button')).map(
      button => `${text(button)}${button.disabled && !isEmpty ? ' (disabled)' : ''}`
    )
  };
});

// Intended change, see README.md
const emptyFormButtons = page => [
  page.getByRole('button', {name: 'Analyze'}),
  page.getByRole('button', {name: 'Reset'})
];

test('page looks the same', async ({page}) => {
  await openForm(page);
  await expect.soft(page).toHaveScreenshot('form.png', {
    fullPage: true, mask: emptyFormButtons(page)
  });
});

test('typing, pasting and removing mutations', async ({page, journal}) => {
  await openForm(page);
  const log = async step => journal.add(step, await formState(page));
  const rt = geneSection(page, 'Reverse Transcriptase');
  const input = rt.getByPlaceholder('Enter/paste mutations');

  await log('open');
  await input.click();
  await input.pressSequentially('M184V');
  await log('type');
  await input.press('Enter');
  await log('Enter adds a tag');
  for (const [name, key] of [
    ['Space', ' '], ['Comma', ','], ['Plus', '+'], ['Period', '.']
  ]) {
    await input.pressSequentially({
      Space: 'K103N', Comma: '65R', Plus: 'D67d', Period: '69i'
    }[name]);
    await input.press(key);
    await log(`${name} adds a tag`);
  }
  await input.press('Backspace');
  await log('Backspace removes the last tag');
  await input.pressSequentially('L210W');
  await page.getByText('Drug display options').click();
  await log('blur adds a tag');
  await expect.soft(page).toHaveScreenshot('tags.png', {fullPage: true});

  await rt.locator('a[href="#remove-mutation"]').first().click();
  await log('click x removes a tag');

  await input.evaluate(el => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'T215Y; K219Q,M41L+V75M T999A');
    el.focus();
    el.dispatchEvent(new ClipboardEvent(
      'paste', {clipboardData, bubbles: true, cancelable: true}
    ));
  });
  await log('paste a list with one invalid mutation');
  await expect.soft(page).toHaveScreenshot('errors.png', {fullPage: true});

  await page.getByText('remove all problematic mutations')
    .locator('visible=true').first().click();
  await log('remove problematic mutations');

  // The error was shown twice, see README.md
  await input.pressSequentially('XYZ');
  await input.press('Enter');
  await log('Enter adds an invalid mutation');

  await page.getByRole('button', {name: 'Reset'}).click();
  await log('reset');
  journal.expect('typing');
});

test('suggested mutations with the mouse', async ({page, journal}) => {
  await openForm(page);
  const log = async step => journal.add(step, await formState(page));
  const cell = suggestion(page, 'RT', 184);

  await cell.getByText('---').click();
  await log('open the menu');
  await expect.soft(page).toHaveScreenshot('menu.png', {
    mask: emptyFormButtons(page)
  });
  await cell.getByRole('option', {name: 'V', exact: true}).hover();
  await expect.soft(page).toHaveScreenshot('menu-hover.png', {
    mask: emptyFormButtons(page)
  });
  await cell.getByRole('option', {name: 'V', exact: true}).click();
  await log('choose V');

  await cell.getByText('---').click();
  await page.getByText('Drug display options').click();
  await log('click outside closes the menu');

  await suggestion(page, 'IN', 155).getByText('---').click();
  await suggestion(page, 'PR', 90).getByText('---').click();
  await log('opening a menu closes the other one');
  await page.getByText('Drug display options').click();

  page.once('dialog', dialog => {
    journal.add('prompt', dialog.message());
    dialog.accept('AG');
  });
  await suggestion(page, 'IN', 263).getByText('---').click();
  await suggestion(page, 'IN', 263)
    .getByRole('option', {name: '*', exact: true}).click();
  await log('choose * and enter amino acids');

  page.once('dialog', dialog => dialog.dismiss());
  await suggestion(page, 'PR', 90).getByText('---').click();
  await suggestion(page, 'PR', 90)
    .getByRole('option', {name: '*', exact: true}).click();
  await log('choose * and cancel');
  journal.expect('suggestions');
});

test('tab order and tab switching', async ({page, journal}) => {
  await openForm(page);
  const log = async step => journal.add(step, await formState(page));
  await geneSection(page, 'Reverse Transcriptase')
    .getByPlaceholder('Enter/paste mutations').click();
  for (let i = 1; i <= 3; i ++) {
    do {
      await page.keyboard.press('Tab');
    } while (await page.evaluate(
      // Intended change, see README.md
      () => document.activeElement.id.startsWith('mut-')
    ));
    await log(`Tab ${i}`);
  }
  await page.getByRole('link', {name: 'Input sequences'}).click();
  await expect(page.getByText('Upload text file:')).toBeVisible();
  await log('go to the sequences tab');
  await page.goBack();
  await expect(geneSection(page, 'Integrase')).toBeVisible();
  await log('back');
  journal.expect('tabs');
});

test('drug display options', async ({page, journal}) => {
  await openForm(page);
  const log = async step => journal.add(step, await formState(page));
  await log('default');
  await page.getByText('D4T', {exact: true}).click();
  await log('check D4T');
  await page.getByText('select all ARVs').click();
  await log('select all');
  await page.getByText('revert to default').click();
  await log('revert');
  journal.expect('drugs');
});

test('input survives a reload', async ({page, journal}) => {
  await openForm(page);
  const log = async step => journal.add(step, await formState(page));
  await suggestion(page, 'RT', 184).getByText('---').click();
  await suggestion(page, 'RT', 184)
    .getByRole('option', {name: 'V', exact: true}).click();
  await log('choose V');
  await page.reload();
  await expect(geneSection(page, 'Integrase')).toBeVisible();
  await log('reload');
  journal.expect('reload');
});

test('analyze shows the report', async ({page, journal}) => {
  await openForm(page);
  for (const [gene, position, aa] of [
    ['RT', 184, 'V'], ['RT', 103, 'N'], ['PR', 90, 'M'], ['IN', 155, 'H']
  ]) {
    const cell = suggestion(page, gene, position);
    await cell.getByText('---').click();
    await cell.getByRole('option', {name: aa, exact: true}).click();
  }
  await page.getByRole('button', {name: 'Analyze'}).click();
  await logReport(page, journal);
  await expect.soft(page).toHaveScreenshot('report.png', {fullPage: true});
  journal.expect('report');
});
