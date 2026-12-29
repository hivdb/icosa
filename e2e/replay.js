/**
 * Serves a built copy of icosa and answers its network requests from
 * recordings, so that two builds can be compared on identical data.
 *
 * E2E_SITE_DIR  directory of the build under test
 * E2E_RECORD    when set, fetch missing recordings from the real services
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const {execFileSync} = require('child_process');

const SITE_HOST = 'site.test';
const RECORDINGS = path.join(__dirname, 'recordings');
const CONTENT_TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

const contentType = name => (
  CONTENT_TYPES[path.extname(name)] || 'application/octet-stream'
);

function siteDir() {
  const dir = process.env.E2E_SITE_DIR;
  if (!dir || !fs.existsSync(path.join(dir, 'index.html'))) {
    throw new Error('E2E_SITE_DIR must point to a build with an index.html');
  }
  return path.resolve(dir);
}

function siteFile(pathname) {
  const root = siteDir();
  const file = path.join(root, decodeURIComponent(pathname));
  const found = file.startsWith(root + path.sep) &&
    fs.existsSync(file) && fs.statSync(file).isFile();
  return found ? file : path.join(root, 'index.html');
}

// White space in a query has no meaning and may differ between two builds
function normalizeBody(body) {
  if (!body) {
    return '';
  }
  try {
    const {operationName, query, variables} = JSON.parse(body);
    if (query) {
      return JSON.stringify([
        operationName, query.replace(/\s+/g, ' ').trim(), variables
      ]);
    }
  }
  catch (e) {
    // not JSON
  }
  return body;
}

function recordingPath(request) {
  const url = new URL(request.url());
  const digest = crypto.createHash('sha256')
    .update(request.method())
    .update(url.href)
    .update(normalizeBody(request.postData()))
    .digest('hex')
    .slice(0, 12);
  const name = path.basename(url.pathname).replace(/[^\w.-]/g, '_');
  return path.join(RECORDINGS, `${name}-${digest}.gz`);
}

function fetchLive(request) {
  // curl honors the proxy settings of the environment
  const args = ['-sSf', '-X', request.method(), request.url()];
  const body = request.postData();
  if (body) {
    args.push('-H', 'Content-Type: application/json', '--data-binary', '@-');
  }
  return execFileSync(
    'curl', args, {input: body || '', maxBuffer: 1 << 30}
  );
}

/**
 * Route every request of a page.
 *
 * @returns array that collects the requests nothing was recorded for
 */
async function replay(page) {
  const unrecorded = [];
  await page.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.host === SITE_HOST) {
      const file = siteFile(url.pathname);
      return route.fulfill({
        body: fs.readFileSync(file),
        contentType: contentType(file)
      });
    }
    const file = recordingPath(request);
    if (!fs.existsSync(file) && process.env.E2E_RECORD) {
      try {
        fs.writeFileSync(file, zlib.gzipSync(fetchLive(request), {level: 9}));
      }
      catch (e) {
        console.error(`Not recorded: ${request.url()} ${e.message}`);
      }
    }
    if (!fs.existsSync(file)) {
      unrecorded.push(
        `${request.method()} ${request.url()} ${request.postData() || ''}`
      );
      return route.abort();
    }
    return route.fulfill({
      body: zlib.gunzipSync(fs.readFileSync(file)),
      contentType: request.postData() ?
        'application/json' : contentType(url.pathname),
      headers: {'access-control-allow-origin': '*'}
    });
  });
  return unrecorded;
}

module.exports = {replay};
