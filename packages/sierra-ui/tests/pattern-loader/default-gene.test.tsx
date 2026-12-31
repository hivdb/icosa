import {render} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';

import type {PatternLoaderProps} from '../../src/pattern-loader/types';

let config: object;

vi.mock('../../src/config-context', () => ({
  default: {use: () => [config, false]}
}));

vi.mock('found', () => ({
  useRouter: () => ({
    match: {location: {query: {mutations: 'N2Y,RdRP:P1L'}}}
  })
}));

import PatternLoader from '../../src/pattern-loader';

/** Mutations of the pattern in the URL, with the real parser */
function loadMutations(mutationDefaultGene: string | null): string[] {
  config = {
    mutationDefaultGene,
    geneSynonyms: {S: 'S', RdRP: 'RdRP'},
    geneReferences: {S: 'TNG', RdRP: 'PPP'},
    messages: {}
  };
  const children = vi.fn<PatternLoaderProps['children']>(() => <div />);
  render(<PatternLoader lazyLoad={false}>{children}</PatternLoader>);
  return children.mock.calls[0][0].patterns[0].mutations;
}

describe('PatternLoader with a mutation without a gene in the URL', () => {
  it('uses the default gene of the virus', () => {
    expect(loadMutations('S')).toEqual(['S:N2Y', 'RdRP:P1L']);
  });

  it('leaves the mutation out for a virus without a default gene', () => {
    expect(loadMutations(null)).toEqual(['RdRP:P1L']);
  });
});
