/**
 * Build every package into its dist folder: transpile the TypeScript, copy the
 * styles and JSON files, then write the `exports` of its package.json.
 *
 * With --check, fail if `exports` had to change, which means that somebody
 * forgot to commit it.
 */
import {spawnSync} from 'node:child_process';
import {
  cpSync, existsSync, globSync, readFileSync, rmSync, statSync, writeFileSync
} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';

import {build} from 'rolldown';

// Each package only depends on earlier ones, whose type declarations it needs
const PACKAGES = [
  'csv', 'colors', 'styles', 'cms', 'hooks', 'sqlite', 'bio', 'sheet', 'files',
  'ui', 'forms', 'simple-table', 'markdown', 'genome-viewer',
  'protein-viewer', 'mut-annot-viewer', 'ngs2codfreq', 'sierra-ui',
  'sierra-views', 'asiface'
];

const root = path.join(import.meta.dirname, '..');
const tsc = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve('typescript/package.json')
  ),
  'bin/tsc'
);
const isCheck = process.argv.includes('--check');


/**
 * Add the file extension to relative imports ("./button" becomes
 * "./button/index.js"), as required of ES modules outside of bundlers.
 */
function completeImports(file) {
  const code = readFileSync(file, 'utf-8');
  const newCode = code.replace(
    /((?:\bfrom|\bimport|\bimport\(|\bnew URL\()\s*(['"]))(\.\.?(?:\/[^'"]*)?)\2/g,
    (match, prefix, quote, specifier) => {
      const target = path.join(path.dirname(file), specifier);
      for (const suffix of ['.js', '/index.js']) {
        // A type declaration may stand alone, without a JavaScript file
        if (
          existsSync(target + suffix) ||
          existsSync(target + suffix.replace('.js', '.d.ts'))
        ) {
          return prefix + specifier.replace(/\/$/, '') + suffix + quote;
        }
      }
      if (existsSync(target) && statSync(target).isFile()) {
        return match;
      }
      throw new Error(`${file}: cannot resolve ${specifier}`);
    }
  );
  if (newCode !== code) {
    writeFileSync(file, newCode);
  }
}


/**
 * List what can be imported from the package. The path in an import is the
 * path in src: "@hivdb/ui/button" is src/button/index.tsx. Patterns cover the
 * files, but folders and Sass partials need an entry each.
 */
function makeExports(dist) {
  const entries = {};
  for (const file of globSync('**/index.js', {cwd: dist})) {
    const dir = path.dirname(file);
    entries[dir === '.' ? '.' : `./${dir}`] = {
      types: `./dist/${file.replace(/\.js$/, '.d.ts')}`,
      default: `./dist/${file}`
    };
  }
  // List these files by name too, as older versions of webpack don't support
  // patterns such as "./*.scss"
  for (const file of globSync('**/*.{scss,json}', {cwd: dist})) {
    entries[`./${file}`] = `./dist/${file}`;
    if (!/(?<!\.module)\.scss$/.test(file)) {
      continue;
    }
    const name = `./${file}`
      .replace(/\/_?([^/]+)\.scss$/, '/$1')
      .replace(/\/index$/, '');
    entries[name] ??= `./dist/${file}`;
  }
  return {
    ...Object.fromEntries(
      Object.entries(entries).sort(([a], [b]) => a < b ? -1 : 1)
    ),
    './*': {types: './dist/*.d.ts', default: './dist/*.js'},
    './package.json': './package.json'
  };
}


/**
 * Bundle each command with what it uses of our packages. Those are written for
 * bundlers and Node.js can't load all of them.
 */
async function buildCommands(pkgDir) {
  const {bin = {}} = JSON.parse(
    readFileSync(path.join(pkgDir, 'package.json'), 'utf-8')
  );
  const cli = path.join(pkgDir, 'dist/cli');
  await build(Object.values(bin).map(file => ({
    input: path.join(pkgDir, file.replace(/\.mjs$/, '.js')),
    platform: 'node',
    external: id => /^[^./]/.test(id) && !id.startsWith('@hivdb/'),
    output: {file: path.join(pkgDir, file)}
  })));
  for (const file of globSync('*.{js,d.ts}', {cwd: cli})) {
    rmSync(path.join(cli, file));
  }
}


for (const name of PACKAGES) {
  const pkgDir = path.join(root, 'packages', name);
  const src = path.join(pkgDir, 'src');
  const dist = path.join(pkgDir, 'dist');
  rmSync(dist, {recursive: true, force: true});

  const {status} = spawnSync(
    process.execPath,
    [tsc, '--project', path.join(pkgDir, 'tsconfig.build.json')],
    {stdio: 'inherit'}
  );
  if (status !== 0) {
    process.exit(status ?? 1);
  }

  cpSync(src, dist, {
    recursive: true,
    filter: file => statSync(file).isDirectory() || !/(?<!\.d)\.tsx?$/.test(file)
  });
  for (const file of globSync('**/*.{js,d.ts}', {cwd: dist})) {
    completeImports(path.join(dist, file));
  }

  await buildCommands(pkgDir);

  const pkgFile = path.join(pkgDir, 'package.json');
  const pkgText = readFileSync(pkgFile, 'utf-8');
  const pkg = JSON.parse(pkgText);
  pkg.exports = makeExports(dist);
  const newPkgText = JSON.stringify(pkg, null, 2) + '\n';
  if (newPkgText !== pkgText) {
    if (isCheck) {
      console.error(`packages/${name}/package.json: exports are out of date`);
      process.exit(1);
    }
    writeFileSync(pkgFile, newPkgText);
  }
  console.log(`Built @hivdb/${name}`);
}
