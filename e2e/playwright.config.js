const {defineConfig} = require('playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  // Generated from the baseline build, see README.md
  snapshotPathTemplate: './snapshots/{testFileName}/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 60000,
  expect: {
    timeout: 10000,
    toHaveScreenshot: {maxDiffPixels: 50, animations: 'disabled'}
  },
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {
    baseURL: 'http://site.test',
    viewport: {width: 1280, height: 1000},
    timezoneId: 'America/Los_Angeles',
    locale: 'en-US',
    trace: 'off'
  }
});
