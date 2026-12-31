import {afterEach, describe, expect, it, vi} from 'vitest';

import {
  getMutations
} from '@hivdb/sierra-ui/tabular-report/helpers';
import getSummaryCells from
  '../../src/sars2/tabular-report/sars2-summary-cells';

type Options = Parameters<typeof getSummaryCells>[0];

const mutation = (text: string, isDRM = false) => (
  {text, isDRM, isUnsequenced: false}
);
const options = {
  seqName: 'sample',
  seqResult: {
    availableGenes: [{name: 'S'}, {name: 'RdRP'}],
    bestMatchingSubtype: {display: 'Omicron'},
    mutationCount: 3,
    unusualMutationCount: 1,
    pangolin: {
      loaded: true, asyncResultsURI: null, lineage: 'BA.2', version: 'v4'
    }
  },
  geneSeqs: [
    {
      gene: {name: 'S'}, mutationCount: 2, unusualMutationCount: 1,
      mutations: [mutation('N501Y'), mutation('E484K', true)]
    },
    {
      gene: {name: 'RdRP'}, mutationCount: 1, unusualMutationCount: 0,
      mutations: [mutation('P323L')]
    }
  ],
  geneDisplay: {S: 'Spike'},
  patternsTo: '/sars2/by-patterns/report/'
} as unknown as Options;

describe('summary of SARS-CoV-2 sequences', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('has the mutations of each drug target', async () => {
    const cells = await getSummaryCells(options);
    expect(cells).toMatchObject({
      'Genes': ['Spike', 'RdRP'],
      'Spike Mutations': getMutations({
        geneSeqs: options.geneSeqs, geneFilter: name => name === 'S',
        mutWithGene: false
      }),
      '# Mutations': '3',
      '# Spike Mutations': 2,
      '# Spike Unusual Mutations': 1,
      'PANGO Lineage': 'BA.2',
      'Spike Variant': 'Omicron'
    });
  });

  it('works without spike and variant', async () => {
    const cells = await getSummaryCells({
      ...options,
      seqResult: {...options.seqResult, bestMatchingSubtype: null},
      geneSeqs: options.geneSeqs.slice(1)
    });
    expect(cells).toMatchObject({
      'Spike Mutations': null,
      'Spike mAb-RMs': null,
      'RdRPI DRMs': [],
      '# Spike Mutations': undefined,
      '# Spike Unusual Mutations': undefined,
      'Spike Variant': null
    });
  });

  it('fetches a lineage which is not known yet', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({
      version: 'v5', reports: [{lineage: 'BA.5', probability: 1}]
    })));
    const cells = await getSummaryCells({
      ...options,
      seqResult: {
        ...options.seqResult,
        pangolin: {
          loaded: false, asyncResultsURI: 'https://example.com/result.json',
          lineage: null, version: null
        }
      }
    });
    expect(cells).toMatchObject(
      {'PANGO Lineage': 'BA.5', 'PANGO Version': 'v5'}
    );
  });
});
