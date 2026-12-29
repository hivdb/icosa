/**
 * Open every story of the built Storybook and fail if one of them throws,
 * logs an error or renders nothing.
 *
 *   yarn build:storybook && node apps/storybook/check.mjs [screenshot folder]
 *
 * Requests to other hosts are blocked; stories tagged `network` only have to
 * render something.
 */
import {createServer} from 'node:http';
import {mkdir, readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';

// Playwright is a dependency of the end-to-end tests, see e2e/README.md
const require = createRequire(new URL('../../e2e/', import.meta.url));
const {chromium} = require('playwright');

const ROOT = path.join(import.meta.dirname, 'storybook-static');
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml'
};
const shotDir = process.argv[2];

const server = createServer(async (req, res) => {
  const {pathname} = new URL(req.url, 'http://localhost');
  const file = path.join(ROOT, path.normalize(decodeURIComponent(pathname)));
  try {
    const body = await readFile(file);
    res.setHeader('Content-Type', MIME[path.extname(file)] ?? 'application/octet-stream');
    res.end(body);
  }
  catch {
    res.statusCode = 404;
    res.end();
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const {entries} = JSON.parse(await readFile(path.join(ROOT, 'index.json'), 'utf-8'));
const stories = Object.values(entries).filter(({type}) => type === 'story');
if (shotDir) {
  await mkdir(shotDir, {recursive: true});
}

const browser = await chromium.launch();
const context = await browser.newContext({viewport: {width: 1100, height: 700}});
await context.route(url => url.origin !== base, route => route.abort());

let failed = 0;
for (const {id, tags} of stories) {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') {
      errors.push(message.text());
    }
  });
  await page.goto(`${base}/iframe.html?id=${id}&viewMode=story`);
  try {
    await page.waitForFunction(() => (
      document.body.classList.contains('sb-show-main') &&
      document.querySelector('#storybook-root')?.childElementCount > 0
    ), null, {timeout: 8000});
  }
  catch {
    errors.push('nothing was rendered');
  }
  await page.waitForTimeout(500);
  if (shotDir) {
    await page.screenshot({path: path.join(shotDir, `${id}.png`)});
  }
  const problems = tags.includes('network') ?
    errors.filter(error => error === 'nothing was rendered') :
    errors;
  if (problems.length > 0) {
    failed ++;
    console.error(`FAIL ${id}\n  ${problems.join('\n  ')}`);
  }
  await page.close();
}
await browser.close();
server.close();
console.log(`${stories.length - failed} of ${stories.length} stories passed`);
process.exitCode = failed > 0 ? 1 : 0;
