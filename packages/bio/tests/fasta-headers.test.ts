import {describe, expect, it} from 'vitest';
import {concatFasta, parseFasta, sanitizeHeader} from '../src/fasta';

describe('sanitizeHeader', () => {
  it('removes what is not valid UTF-8', () => {
    expect(sanitizeHeader('a\uFFFDb')).toBe('ab');
    expect(sanitizeHeader('a\uD800b\uDC00')).toBe('ab');
  });

  it('keeps every other character', () => {
    const header = 'Zoë \u6837\u672C \u{1F9EC}\t1';
    expect(sanitizeHeader(header)).toBe(header);
  });
});

describe('parseFasta', () => {
  it('names sequences without a header after the file', () => {
    expect(parseFasta('ACGT\n>\nAC', 'my.fasta')).toEqual([
      {header: 'my.fasta unnamed sample: 1', sequence: 'ACGT', size: 4},
      {header: 'my.fasta unnamed sample: 2', sequence: 'AC', size: 2}
    ]);
  });

  it('ignores comments and empty input', () => {
    expect(parseFasta('# comment\n>a\n# more\nAC\n GT ', 'f')).toEqual([
      {header: 'a', sequence: 'ACGT', size: 4}
    ]);
    expect(parseFasta('\n\n', 'f')).toEqual([]);
  });

  it('gives repeated headers different names', () => {
    expect(parseFasta('>a\nA\n>a\nC\n>a\nG', 'f').map(({header}) => header))
      .toEqual(['a', 'a-conflict1', 'a-conflict2']);
  });
});

it('concatFasta writes a single sequence', () => {
  expect(concatFasta('a', 'ACGT')).toBe('>a\nACGT');
});
