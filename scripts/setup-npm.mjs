/**
 * Let GitHub publish packages which npm doesn't know yet, see RELEASING.md.
 *
 *     yarn setup-npm              # the login of the npm user hivdb is needed
 *     yarn setup-npm --dry-run    # only lists the packages
 *
 * npm can only trust a workflow for a package that exists. So this publishes an
 * empty version 0.0.0 of each package and then sets up the trust. The trust ends
 * after 48 hours unless GitHub publishes a version until then.
 */
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '../packages');
const REPO = 'hivdb/icosa';
const REGISTRY = (
  process.env.RELEASE_REGISTRY ?? 'https://registry.npmjs.org'
).replace(/\/$/, '');

/** Run npm and show its output, such as its question for the login. */
function npm(...args) {
  const {status} = spawnSync(
    'npx', ['--yes', 'npm@11', ...args, '--registry', `${REGISTRY}/`],
    {stdio: 'inherit'}
  );
  return status === 0;
}

/** Get the versions of a package on npm. */
async function loadVersions(name) {
  const response = await fetch(`${REGISTRY}/${name.replace('/', '%2f')}`);
  if (response.status === 404) {
    return [];
  }
  if (!response.ok) {
    throw new Error(`Unable to look up ${name} (HTTP ${response.status})`);
  }
  return Object.keys((await response.json()).versions);
}

/** Publish a version without content. */
function publishEmpty({name, description, license, repository}, dir) {
  const folder = path.join(dir, name.split('/')[1]);
  mkdirSync(folder);
  writeFileSync(path.join(folder, 'package.json'), JSON.stringify({
    name, version: '0.0.0', description, license, repository
  }, null, 2));
  writeFileSync(
    path.join(folder, 'README.md'),
    `# ${name}\n\nThis version is empty. Install a later one.\n`
  );
  return npm('publish', folder, '--access', 'public');
}

const packages = readdirSync(ROOT).sort().map(folder => JSON.parse(
  readFileSync(path.join(ROOT, folder, 'package.json'), 'utf-8')
));
const versions = await Promise.all(packages.map(({name}) => loadVersions(name)));
// The trust may be missing or over as long as GitHub has published nothing. npm adds
// 0.0.0-stage to each new package by itself.
const pending = packages.map((pkg, idx) => ({pkg, exists: versions[idx].length > 0}))
  .filter((_, idx) => versions[idx].every(version => /^0\.0\.0(-stage)?$/.test(version)));

console.log(
  `Packages to set up: ${pending.map(({pkg}) => pkg.name).join(', ') || 'none'}`
);
if (pending.length > 0 && !process.argv.includes('--dry-run')) {
  if (!npm('login')) {
    process.exit(1);
  }
  const dir = mkdtempSync(path.join(tmpdir(), 'icosa-setup-'));
  const failed = pending.filter(({pkg, exists}) => !(
    (exists || publishEmpty(pkg, dir)) &&
    npm(
      'trust', 'github', pkg.name, '--file', 'ci.yml', '--repo', REPO,
      '--env', 'npm', '--allow-publish', '--yes'
    )
  ));
  if (failed.length > 0) {
    console.error(
      `\nFailed: ${failed.map(({pkg}) => pkg.name).join(', ')}\n` +
      'Run `yarn setup-npm` again to continue.'
    );
    process.exitCode = 1;
  }
  else {
    console.log('\nDone. GitHub has to publish them within 48 hours, see RELEASING.md.');
  }
}
