/**
 * Warn about packages which were changed, but which have neither a new version nor
 * a changeset: their changes would not get on npm. Needs `yarn build`.
 *
 *     yarn find-unreleased [file]    # also writes the warning to the file
 *
 * RELEASE_REGISTRY is the address of another registry, for tests.
 */
import {spawnSync} from 'node:child_process';
import {mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {findChangedFiles, findMissing, parseChangeset} from './changesets.mjs';

const ROOT = path.join(import.meta.dirname, '..');
const REGISTRY = (
  process.env.RELEASE_REGISTRY ?? 'https://registry.npmjs.org'
).replace(/\/$/, '');

/** Run a program, throw an error with its output if it fails. */
function run(command, ...args) {
  const {status, stdout, stderr, error} = spawnSync(
    command, args, {cwd: ROOT, encoding: 'utf-8'}
  );
  if (error || status !== 0) {
    throw error ?? new Error(`${command} ${args.join(' ')}\n${stdout}${stderr}`);
  }
}

/** Fetch something. Returns undefined if it doesn't exist. */
async function fetchOptional(url) {
  const response = await fetch(url);
  if (!response.ok && response.status !== 404) {
    throw new Error(`Unable to load ${url} (HTTP ${response.status})`);
  }
  return response.ok ? response : undefined;
}

/** Read all files of a tarball, by their path in the package. */
function readTarball(file) {
  const dir = `${file}-files`;
  run('mkdir', dir);
  run('tar', '-xzf', file, '-C', dir);
  const root = path.join(dir, 'package');
  return Object.fromEntries(
    readdirSync(root, {recursive: true, withFileTypes: true})
      .filter(entry => entry.isFile())
      .map(entry => path.join(entry.parentPath, entry.name))
      .map(name => [path.relative(root, name), readFileSync(name, 'utf-8')])
  );
}

/** Get the files of a version on npm. Returns undefined if it isn't there. */
async function loadPublished(name, version, file) {
  const response = await fetchOptional(
    `${REGISTRY}/${name.replace('/', '%2f')}`
  );
  const {versions = {}} = await response?.json() ?? {};
  if (!(version in versions)) {
    return undefined;
  }
  const tarball = await fetchOptional(versions[version].dist.tarball);
  if (!tarball) {
    throw new Error(`npm has no files of ${name} ${version}`);
  }
  writeFileSync(file, Buffer.from(await tarball.arrayBuffer()));
  return readTarball(file);
}

/** Compare the packages with npm. Returns a line for each one to warn about. */
async function findUnreleased(dir) {
  run(
    'yarn', 'workspaces', 'foreach', '--all', '--no-private', '--parallel',
    'pack', '--out', path.join(dir, '%s.tgz')
  );
  const packages = readdirSync(dir).sort().map(file => {
    const files = readTarball(path.join(dir, file));
    const {name, version} = JSON.parse(files['package.json']);
    return {name, version, files};
  });
  const names = packages.map(({name}) => name);
  const folder = path.join(ROOT, '.changeset');
  const missing = findMissing(names, readdirSync(folder)
    .filter(file => file.endsWith('.md') && file !== 'README.md')
    .map(file => parseChangeset(readFileSync(path.join(folder, file), 'utf-8')))
  );
  const lines = await Promise.all(packages
    .filter(({name}) => missing.includes(name))
    .map(async ({name, version, files}) => {
      const file = path.join(dir, `npm-${name.split('/')[1]}.tgz`);
      const published = await loadPublished(name, version, file);
      const changed = published ? findChangedFiles(files, published, names) : [];
      const more = changed.length - 3;
      return changed.length > 0 && (
        `- \`${name}\` ${version}: ${changed.slice(0, 3).join(', ')}` +
        (more > 0 ? ` and ${more} more` : '')
      );
    })
  );
  return lines.filter(Boolean);
}

const dir = mkdtempSync(path.join(tmpdir(), 'icosa-unreleased-'));
try {
  const lines = await findUnreleased(dir);
  const text = lines.length === 0 ? '' : [
    '**WARNING: these packages were changed, but have no changeset and no new ' +
    'version. Their changes will NOT be published.** To publish them, add a ' +
    'changeset (`yarn changeset`) to `main` first.',
    '',
    ...lines,
    ''
  ].join('\n');
  console.warn(text || 'No package was changed without a changeset');
  if (process.argv[2]) {
    writeFileSync(process.argv[2], text);
  }
}
finally {
  rmSync(dir, {recursive: true});
}
