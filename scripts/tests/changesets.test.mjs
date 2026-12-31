import {describe, expect, it} from 'vitest';

import {
  findChangedFiles, findMissing, getChangedFolders, parseChangeset
} from '../changesets.mjs';

describe('changesets', () => {
  it('finds the packages whose published files change', () => {
    expect(getChangedFolders([
      'packages/ui/src/button/index.tsx', 'packages/ui/src/link/index.tsx',
      'packages/csv/package.json', 'packages/bio/tests/fasta.test.ts',
      'packages/forms/stories/forms.stories.tsx', 'apps/demo/src/app.tsx',
      'packages/cms/README.md'
    ])).toEqual(['csv', 'ui']);
  });

  it('reads a changeset', () => {
    expect(parseChangeset(
      '---\n"@hivdb/ui": minor\n\'@hivdb/csv\': patch\n---\n\nAdd a button\n'
    )).toEqual({
      packages: {'@hivdb/ui': 'minor', '@hivdb/csv': 'patch'},
      summary: 'Add a button'
    });
    expect(parseChangeset('---\n---\n')).toEqual({packages: {}, summary: ''});
  });

  it('finds what no changeset names', () => {
    const changesets = [{packages: {'@hivdb/ui': 'patch'}, summary: ''}];
    expect(findMissing(['@hivdb/csv', '@hivdb/ui'], changesets))
      .toEqual(['@hivdb/csv']);
  });

  it('lists new, changed and removed files', () => {
    expect(findChangedFiles(
      {'a.js': '1', 'b.js': '2', 'c.js': '3'},
      {'a.js': '1', 'b.js': '0', 'd.js': '4'}, []
    )).toEqual(['b.js', 'c.js', 'd.js']);
  });

  it('ignores the ranges of our own packages only', () => {
    const manifest = (hooks, lodash) => ({'package.json': JSON.stringify({
      name: '@hivdb/ui', dependencies: {'@hivdb/hooks': hooks, lodash}
    })});
    const published = manifest('^0.5.0', '^4.0.0');
    const names = ['@hivdb/hooks', '@hivdb/ui'];
    expect(findChangedFiles(manifest('^0.5.1', '^4.0.0'), published, names))
      .toEqual([]);
    expect(findChangedFiles(manifest('^0.5.0', '^4.1.0'), published, names))
      .toEqual(['package.json']);
  });
});
