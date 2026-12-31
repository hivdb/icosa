import {describe, expect, it} from 'vitest';
import {parseMutation, expandIndel, mutationCompare, parseAndValidateMutation, sanitizeMutations} from '../src/mutation';

describe('mutation utils', () => {
  it('parses mutation string', () => {
    expect(parseMutation('PR:L10F')).toEqual(['10', 'F', 'L', 'PR']);
  });

  it('expands indels', () => {
    expect(expandIndel('i')).toBe('ins');
    expect(expandIndel('d')).toBe('del');
  });

  it('compares mutations', () => {
    expect(mutationCompare('A1B', 'A2B')).toBeLessThan(0);
  });

  it('validates mutation', () => {
    const res = parseAndValidateMutation('PR:L10F', {
      geneSynonyms: { PR: 'PR' },
      geneReferences: { PR: 'L'.repeat(200) },
      messages: {}
    });
    console.log(res.errors);
    expect(res.errors).toHaveLength(0);
  });

  it('sanitizes list', () => {
    const [sanitized] = sanitizeMutations(['PR:L10F'], {
      geneSynonyms: { PR: 'PR' },
      geneReferences: { PR: 'LL' },
      messages: {},
      defaultGene: 'PR'
    });
    expect(sanitized).toEqual(['PR:L10F']);
  });
});

describe('order of mutations', () => {
  it('compares the position, then the amino acids', () => {
    expect(mutationCompare('A2B', 'A1B')).toBeGreaterThan(0);
    expect(mutationCompare('A1B', 'A1C')).toBe(-1);
    expect(mutationCompare('A1C', 'A1B')).toBe(1);
    expect(mutationCompare('A1B', 'A1B')).toBe(0);
    expect(mutationCompare('A1', '1')).toBe(0);
    expect(mutationCompare('A1', 'A1B')).toBe(-1);
    expect(mutationCompare('A1B', 'A1')).toBe(1);
  });
});

describe('validation of mutations', () => {
  const options = {
    geneSynonyms: {PROT: 'PR'},
    geneReferences: {PR: 'PQITLWQRPL', RT: 'PISPIETVPV'},
    messages: {
      'mut-input-error-invalid-gene': 'no gene $$GENE$$',
      'mut-input-error-pos-out-of-bounds': 'at most $$MAX_POS$$'
    }
  };
  const parse = (mut: string, more = {}) =>
    parseAndValidateMutation(mut, {...options, ...more});

  it.each([
    ['PR:L10F', 'PR:L10F', []],
    // The reference is optional
    ['PR:10F', 'PR:L10F', []],
    ['pr:L10F', 'PR:L10F', []],
    ['PROT:L10F', 'PROT:L10F', []],
    ['prot:L10F', 'PROT:L10F', []],
    ['PR:L10FF', 'PR:L10F', []],
    ['PR:L10insertion', 'PR:L10ins', []],
    ['PR:L10_', 'PR:L10ins', []],
    ['PR:L10Deletion', 'PR:L10del', []],
    ['PR:L10-', 'PR:L10del', []],
    ['PR:L10L', 'PR:L10L',
      ['the entered amino acid is identical to the reference']],
    ['PR:L10', 'PR:L10', ['no valid amino acid was found']],
    ['PR:L11F', 'PR:L11F', ['at most 10']],
    ['PR:L0F', 'PR:0F', ['<mut-input-error-pos-is-zero>']],
    ['XX:L10F', 'XX:L10F', ['no gene XX']],
    ['L10F', 'L10F', ['<mut-input-error-invalid-mutation>']]
  ])('%s', (mut, text, errors) => {
    expect(parse(mut)).toMatchObject({text, errors});
  });

  it('needs a position', () => {
    const {text, errors} = parse('PR:F');
    expect(text).toBe('PR:F');
    expect(errors).toEqual(['<mut-input-error-invalid-mutation>']);
  });

  it('uses the default gene, and the canonical name of a synonym', () => {
    expect(parse('L10F', {defaultGene: 'PR'}).text).toBe('PR:L10F');
    expect(parse('L10F', {defaultGene: ''}).errors).toEqual(['no gene ']);
    expect(parse('PROT:L10F').canonGene).toBe('PR');
  });

  it('accepts positions if they are allowed', () => {
    expect(parse('PR:10', {allowPositions: true}))
      .toMatchObject({text: 'PR:L10', aas: '', errors: []});
    expect(sanitizeMutations(['PR:10'], {...options, allowPositions: true}))
      .toEqual([['PR:L10'], []]);
  });

  it('merges the mutations of a position', () => {
    expect(sanitizeMutations(['PR:L10F', 'RT:P1A', 'PROT:L10I'], options))
      .toEqual([['PROT:L10FI', 'RT:P1A'], []]);
  });

  it('reports the errors, or leaves them out', () => {
    const list = ['PR:L10F', 'XX:L10F'];
    const [texts, failed] = sanitizeMutations(list, options);
    expect(texts).toEqual(list);
    expect(failed).toEqual([{text: 'XX:L10F', errors: ['no gene XX']}]);
    expect(sanitizeMutations(list, {...options, removeErrors: true}))
      .toEqual([['PR:L10F'], []]);
  });
});
