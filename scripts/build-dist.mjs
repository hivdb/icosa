// Build the package that other projects import from: transpile the TypeScript
// of src into dist, then copy the styles and JSON files. This runs after every
// installation, so it only uses `dependencies` and no package manager.
import {spawnSync} from 'node:child_process';
import {cpSync, rmSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const src = path.join(root, 'src');
const dist = path.join(root, 'dist');

const tsPackageJson = createRequire(import.meta.url).resolve(
  'typescript/package.json'
);
const tsc = path.join(path.dirname(tsPackageJson), 'bin', 'tsc');

rmSync(dist, {recursive: true, force: true});

const {status} = spawnSync(
  process.execPath,
  [tsc, '--project', path.join(root, 'tsconfig.dist.json')],
  {stdio: 'inherit'}
);
if (status !== 0) {
  process.exit(status ?? 1);
}

cpSync(src, dist, {
  recursive: true,
  filter: file => statSync(file).isDirectory() || !/\.tsx?$/.test(file)
});
