/** Check that every published package has the version of a tag (v1.2.3) */
import {readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';

const [tag] = process.argv.slice(2);
const root = path.join(import.meta.dirname, '../packages');
let ok = true;
for (const name of readdirSync(root)) {
  const file = path.join(root, name, 'package.json');
  const {version} = JSON.parse(readFileSync(file, 'utf-8'));
  if (`v${version}` !== tag) {
    console.error(`packages/${name} has version ${version}, the tag is ${tag}`);
    ok = false;
  }
}
process.exitCode = ok ? 0 : 1;
