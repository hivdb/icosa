import {describe, expect, it} from 'vitest';

import {
  compareCodon,
  convertToAmbiguousNa,
  getCodons,
  mergeCodons,
  translateCodon,
  translateCodons
} from '../src/codonutils';

describe('codonutils', () => {
  it('converts nucleotides to ambiguous code', () => {
    expect(convertToAmbiguousNa('AG')).toBe('R');
  });

  it('merges codons with ambiguity', () => {
    expect(mergeCodons(['ATG', 'ATA'])).toBe('ATR');
  });

  it('translates codons', () => {
    expect(translateCodon('ATG')).toBe('M');
    expect(translateCodons('ATGATG')).toBe('MM');
  });

  it('retrieves codons for amino acid', () => {
    expect(getCodons('M')).toContain('ATG');
  });

  it('compares codons with ambiguity', () => {
    expect(compareCodon('ATG', 'ATG')).toBe(true);
    expect(compareCodon('ATG', 'ATR')).toBe(true);
    expect(compareCodon('ATG', 'TTT')).toBe(false);
  });
});

describe('ambiguous codons', () => {
  it('translates to all possible amino acids', () => {
    expect(translateCodon('ATR')).toBe('IM');
    // From the cache
    expect(translateCodon('ATR')).toBe('IM');
    expect(translateCodon('RTG')).toBe('MV');
    expect(translateCodon('ARG')).toBe('KR');
    expect(translateCodon('CTN')).toBe('L');
  });

  it('translates a sequence with X or with the alternatives', () => {
    expect(translateCodons('ATGATRCT')).toBe('MX');
    expect(translateCodons('ATGATR', false)).toBe('M[IM]');
  });

  it('never matches a highly ambiguous codon', () => {
    expect(compareCodon('ATG', 'ATN')).toBe(false);
  });

  it('does not match other nucleotides', () => {
    expect(compareCodon('ATG', 'ATY')).toBe(false);
    expect(compareCodon('ATG', 'AT-')).toBe(false);
  });
});
