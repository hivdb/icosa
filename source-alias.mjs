import path from 'node:path';

/**
 * Resolve the packages of this repository to their source, so that the demo
 * app and the tests don't need a build. Keep in sync with `paths` in
 * tsconfig.json.
 */
export default {
  find: /^@hivdb\/([a-z\d-]+)(\/.*)?$/,
  replacement: path.join(import.meta.dirname, 'packages/$1/src$2')
};
