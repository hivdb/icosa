/**
 * Hook which runs before each commit. When the commit changes what a package
 * publishes, it asks whether the changesets are complete.
 *
 * Without a terminal it can't ask. It then only stops a commit with a package that
 * no changeset names. SKIP_CHANGESET=1 skips the check.
 */
import {spawnSync} from 'node:child_process';
import {closeSync, openSync, readSync, writeSync} from 'node:fs';

import {findMissing, getChangedFolders, parseChangeset} from './changesets.mjs';

/** Run git. Returns its output, or undefined if it fails. */
function git(...args) {
  const {status, stdout} = spawnSync('git', args, {encoding: 'utf-8'});
  return status === 0 ? stdout : undefined;
}

const listFiles = (...args) => (git(...args) ?? '').split('\0').filter(Boolean);

/** Ask in the terminal. Returns undefined if there is none. */
function ask(question) {
  let terminal;
  try {
    // Git does not connect the input of hooks
    terminal = openSync('/dev/tty', 'r+');
  }
  catch {
    return undefined;
  }
  try {
    writeSync(terminal, question);
    const buffer = Buffer.alloc(100);
    const size = readSync(terminal, buffer, 0, buffer.length, null);
    return buffer.toString('utf-8', 0, size).trim().toLowerCase();
  }
  finally {
    closeSync(terminal);
  }
}

/** Get the version in a package.json, of the commit before or the new one. */
function getVersion(revision, folder) {
  const text = git('show', `${revision}:packages/${folder}/package.json`);
  return text === undefined ? undefined : JSON.parse(text).version;
}

/** Check the commit. Returns whether it can go on. */
function check() {
  // `yarn changeset version` has just used up the changesets of the package
  const folders = getChangedFolders(
    listFiles('diff', '--cached', '--name-only', '-z')
  ).filter(folder => {
    const version = getVersion('', folder);
    return version !== undefined && version === getVersion('HEAD', folder);
  });
  if (folders.length === 0) {
    return true;
  }
  const names = folders.map(folder => `@hivdb/${folder}`);
  // As they will be in the commit
  const changesets = listFiles('ls-files', '-z', '.changeset/*.md')
    .filter(file => file !== '.changeset/README.md')
    .map(file => parseChangeset(git('show', `:${file}`) ?? ''));
  const missing = findMissing(names, changesets);

  if (missing.length > 0) {
    console.error(
      `\nWARNING: no changeset for ${missing.join(', ')}.\n` +
      'Run `yarn changeset` and add its file to the commit, so that the change ' +
      'gets\ninto a version and the changelog.'
    );
    const answer = ask('Commit without it? [y/N] ');
    if (answer === undefined) {
      console.error(
        'If the change does not need one, commit with SKIP_CHANGESET=1.'
      );
    }
    return answer === 'y' || answer === 'yes';
  }
  if (listFiles('diff', '--cached', '--name-only', '-z', '--', '.changeset').length) {
    // It was updated in this commit
    return true;
  }
  console.error(`\nThis changes ${names.join(', ')}. The changesets say:`);
  for (const {packages, summary} of changesets) {
    const bumps = Object.entries(packages).filter(([name]) => names.includes(name));
    if (bumps.length > 0) {
      console.error(`  ${bumps.map(bump => bump.join(': ')).join(', ')}`);
      console.error(`    ${summary.replaceAll('\n', '\n    ')}`);
    }
  }
  const answer = ask('Is this still complete? [Y/n] ');
  if (answer === 'n' || answer === 'no') {
    console.error('Edit the file in .changeset, or run `yarn changeset`.');
    return false;
  }
  return true;
}

if (process.env.SKIP_CHANGESET !== '1' && !check()) {
  process.exitCode = 1;
}
