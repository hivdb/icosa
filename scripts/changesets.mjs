/** What we need to know about changesets. Nothing here has side effects. */

/** Files which end up in a published package, or decide what does */
const PUBLISHED_FILE = /^packages\/([^/]+)\/(src\/.+|package\.json)$/;

/** Get the folders of the packages whose published files are among the files. */
export function getChangedFolders(files) {
  return [...new Set(
    files.map(file => PUBLISHED_FILE.exec(file)?.[1]).filter(Boolean)
  )].sort();
}

/**
 * Read a changeset.
 *
 * @returns Its packages with their bumps (`{'@hivdb/ui': 'patch'}`), and its text
 */
export function parseChangeset(content) {
  const [, header = '', summary = ''] =
    /^---\r?\n([^]*?)\r?\n?---\r?\n?([^]*)$/.exec(content) ?? [];
  const packages = {};
  for (const line of header.split('\n')) {
    const [, name, bump] = /^\s*["']?([^"':]+)["']?\s*:\s*(\w+)/.exec(line) ?? [];
    if (name) {
      packages[name] = bump;
    }
  }
  return {packages, summary: summary.trim()};
}

/** Get the names which no changeset has. */
export function findMissing(names, changesets) {
  return names.filter(
    name => !changesets.some(({packages}) => name in packages)
  );
}

/** Take the ranges of our own packages out of a package.json. */
function removeOwnRanges(text, names) {
  const manifest = JSON.parse(text);
  for (const field of ['dependencies', 'peerDependencies']) {
    for (const name of Object.keys(manifest[field] ?? {})) {
      if (names.includes(name)) {
        manifest[field][name] = '';
      }
    }
  }
  return JSON.stringify(manifest);
}

/**
 * List the files which differ between a package and what is on npm. The ranges of
 * our own packages don't count: Changesets gives a package a new version when its
 * range doesn't fit any more.
 *
 * @param local - Content of the files of the package by their path
 * @param published - The same for the package on npm
 * @param names - Names of our packages
 */
export function findChangedFiles(local, published, names) {
  const read = (files, file) => (
    file === 'package.json' && files[file] !== undefined ?
      removeOwnRanges(files[file], names) : files[file]
  );
  return [...new Set([...Object.keys(local), ...Object.keys(published)])]
    .filter(file => read(local, file) !== read(published, file))
    .sort();
}
