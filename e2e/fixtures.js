const base = require('playwright/test');
const {replay} = require('./replay');

/**
 * Collects what a user can observe after each step. The log of the baseline
 * build is the expectation for the other build, so no expected value has to
 * be written by hand.
 */
class Journal {
  constructor() {
    this.entries = [];
  }

  add(step, observed) {
    this.entries.push({step, observed});
  }

  expect(name) {
    base.expect.soft(
      `${JSON.stringify(this.entries, null, 2)}\n`
    ).toMatchSnapshot(`${name}.json`);
  }
}

const test = base.test.extend({
  // Turn off for pages that debounce, which needs a running clock
  frozenClock: [true, {option: true}],
  page: async ({page, frozenClock}, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    if (frozenClock) {
      await page.clock.setFixedTime(new Date('2026-01-15T20:00:00Z'));
    }
    // Without a file picker, files are saved the way other browsers save them
    await page.addInitScript(() => {
      delete window.showSaveFilePicker;
      // The test host is not a secure context, so there is no real clipboard
      window.copiedText = null;
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async text => {
            window.copiedText = text;
          }
        }
      });
    });
    const unrecorded = await replay(page);
    await use(page);
    base.expect.soft(unrecorded, 'requests without a recording').toEqual([]);
    base.expect.soft(errors, 'uncaught page errors').toEqual([]);
  },
  journal: async ({}, use) => { // eslint-disable-line no-empty-pattern
    await use(new Journal());
  }
});

module.exports = {test, expect: base.expect};
