import {
  getMutations, getPermanentLink
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {TableRow, TabularReport} from '@hivdb/sierra-ui/tabular-report/types';
import {mutationGroups} from '../drm';
import type {HCVMutation} from '../types';

import type {ReportArgs} from './types';

/** List the mutations in a cell. */
function mutationTexts(mutations: HCVMutation[]): string {
  return mutations.length > 0 ?
    mutations.map(({text}) => text).join(',') : 'None';
}

/** Build a table with the mutations of all sequences. */
export default function sequenceSummary({
  sequenceAnalysis,
  config,
  patternsTo
}: Pick<
  ReportArgs, 'sequenceAnalysis' | 'config' | 'patternsTo'
>): TabularReport[] {
  const {allGenes} = config;
  const header = [
    'Sequence Name',
    'Genes',
    'Genotype',
    ...allGenes.flatMap(gene => [
      `${gene} Major Mutations`,
      `# ${gene} Major Mutations`,
      `${gene} Other Mutations`,
      `# ${gene} Other Mutations`
    ]),
    'Permanent Link'
  ];
  const rows = sequenceAnalysis.map(({
    inputSequence: {header: seqName},
    bestMatchingSubtype,
    alignedGeneSequences: geneSeqs
  }) => {
    const row: TableRow = {
      'Sequence Name': seqName,
      'Genes': geneSeqs.map(({gene}) => gene.name).join(','),
      'Genotype': bestMatchingSubtype?.display || 'Unknown',
      'Permanent Link': getPermanentLink(
        seqName, getMutations({geneSeqs}), patternsTo
      )
    };
    for (const gene of allGenes) {
      const geneSeq = geneSeqs.find(
        ({gene: {name}}) => name === gene
      );
      const [major, other] = mutationGroups(
        gene,
        geneSeq?.mutations || []
      );
      // A gene which is not in the sequence has no number, which is not 0
      const count = (mutations: HCVMutation[]) => (
        geneSeq ? mutations.length : null
      );
      row[`${gene} Major Mutations`] = mutationTexts(major.mutations);
      row[`# ${gene} Major Mutations`] = count(major.mutations);
      row[`${gene} Other Mutations`] = mutationTexts(other.mutations);
      row[`# ${gene} Other Mutations`] = count(other.mutations);
    }
    return row;
  });
  return [{tableName: 'sequenceSummaries', header, rows}];
}
