import {fetchPangolinResult} from '@hivdb/sierra-ui/report/seq-summary/pango-lineage';
import type {
  GeneMutations, MultiValueRow
} from '@hivdb/sierra-ui/tabular-report/helpers';
import {getMutations, getPermanentLink} from '@hivdb/sierra-ui/tabular-report/helpers';

/** Mutation as far as the summaries need it */
interface Mutation {
  text: string;
  isUnsequenced: boolean;
  isDRM: boolean;
}

/** Gene sequence as far as the summaries need it */
interface GeneSeq extends GeneMutations<Mutation> {
  mutationCount: number;
  unusualMutationCount: number;
}

/** What the summaries of sequences and of sequence reads have in common */
interface SummaryResult {
  availableGenes: {name: string}[];
  bestMatchingSubtype: {display: string} | null;
  mutationCount: number;
  unusualMutationCount: number;
  pangolin: {
    loaded: boolean;
    asyncResultsURI: string | null;
    lineage: string | null;
    version: string | null;
  };
}

/** Arguments of {@link getSummaryCells} */
interface SummaryOptions {
  seqName: string;
  seqResult: SummaryResult;
  geneSeqs: GeneSeq[];
  geneDisplay: Record<string, string>;
  patternsTo: string;
}

/**
 * Cells which the summaries of sequences and of sequence reads have in common.
 * Waits for the PANGO lineage if it is not known yet.
 */
export default async function getSummaryCells({
  seqName,
  seqResult: {
    availableGenes: genes,
    bestMatchingSubtype,
    mutationCount,
    unusualMutationCount,
    pangolin
  },
  geneSeqs,
  geneDisplay,
  patternsTo
}: SummaryOptions): Promise<MultiValueRow> {
  const {lineage, version} = pangolin.loaded || !pangolin.asyncResultsURI ?
    pangolin : await fetchPangolinResult(pangolin.asyncResultsURI);
  const spikeGeneSeq = geneSeqs.find(({gene: {name}}) => name === 'S');
  const listMutations = (gene: string, onlyDRMs = false) => getMutations({
    geneSeqs,
    geneFilter: name => name === gene,
    mutFilter: ({isDRM}) => !onlyDRMs || isDRM,
    mutWithGene: false
  });
  return {
    'Sequence Name': seqName,
    'Genes': genes.map(({name}) => geneDisplay[name] || name),
    'Spike Mutations': listMutations('S'),
    'Spike mAb-RMs': listMutations('S', true),
    '3CLpro Mutations': listMutations('_3CLpro'),
    '3CL-PI DRMs': listMutations('_3CLpro', true),
    'RdRP Mutations': listMutations('RdRP'),
    'RdRPI DRMs': listMutations('RdRP', true),
    'Other Mutations': getMutations({
      geneSeqs,
      geneFilter: name => !['S', '_3CLpro', 'RdRP'].includes(name)
    }),
    '# Mutations': `${mutationCount}`,
    '# Unusual Mutations': `${unusualMutationCount}`,
    '# Spike Mutations': spikeGeneSeq?.mutationCount,
    '# Spike Unusual Mutations': spikeGeneSeq?.unusualMutationCount,
    'PANGO Lineage': lineage,
    'PANGO Version': version,
    'Spike Variant': bestMatchingSubtype?.display || null,
    'Permanent Link (Spike Only)': getPermanentLink(
      seqName,
      getMutations({geneSeqs, geneFilter: name => name === 'S'}),
      patternsTo
    ),
    'Permanent Link': getPermanentLink(
      seqName, getMutations({geneSeqs}), patternsTo
    )
  };
}
