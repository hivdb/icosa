/**
 * Update src/vendor/asi-interpreter, the JavaScript build of
 * https://github.com/hivdb/asi_interpreter. It is kept here because packages on
 * npm can't rely on a Git repository.
 *
 * Usage: node scripts/update-asi-interpreter.mjs <commit>
 */
import {writeFileSync} from 'node:fs';
import path from 'node:path';

const REPO = 'hivdb/asi_interpreter';
const vendorDir = path.join(
  import.meta.dirname, '../src/vendor/asi-interpreter'
);
const [commit] = process.argv.slice(2);
if (!/^[0-9a-f]{40}$/.test(commit ?? '')) {
  console.error('Give the full commit hash of asi_interpreter');
  process.exit(1);
}

async function download(file) {
  const resp = await fetch(
    `https://raw.githubusercontent.com/${REPO}/${commit}/${file}`
  );
  if (!resp.ok) {
    throw new Error(`${file}: ${resp.status}`);
  }
  return await resp.text();
}

const code = await download('dist/asi-js.js');
// The build is a CommonJS module that stores its classes in `exports`
writeFileSync(
  path.join(vendorDir, 'index.js'),
  `// Built from https://github.com/${REPO}/tree/${commit}\n` +
  '// by scripts/update-asi-interpreter.mjs, do not edit. See LICENSE.txt.\n' +
  'const exports = {};\n' +
  `${code.trimEnd()}\n` +
  'export default exports.default;\n'
);
writeFileSync(
  path.join(vendorDir, 'LICENSE.txt'),
  await download('LICENSE.TXT')
);
