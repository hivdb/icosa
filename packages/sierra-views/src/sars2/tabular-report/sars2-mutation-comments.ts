import {
  getFileName, getResults, getSeqName
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {
  AnalysisResults, SeqResult, TableRow, TabularReport
} from '@hivdb/sierra-ui/tabular-report/types';

/** Result as far as this report needs it */
interface CommentedResult extends SeqResult {
  mutationComments: {
    triggeredMutations: {gene: {name: string}; text: string}[];
    version: string;
    comment: string;
  }[];
}

/**
 * Generate tables of mutation comments.
 *
 * @param param0 - Object containing analysis results.
 * @returns Array of table data objects.
 */
export default function mutationComments({
  sequenceReadsAnalysis,
  sequenceAnalysis
}: AnalysisResults<CommentedResult>): TabularReport[] {
  const header = [
    'Sequence Name',
    'Mutation',
    'Comment',
    'Version'
  ];
  const tables: TabularReport[] = [];
  const seqResults = getResults({sequenceAnalysis, sequenceReadsAnalysis});
  for (const seqResult of seqResults) {
    const {mutationComments} = seqResult;
    const seqName = getSeqName(seqResult);
    const rows: TableRow[] = [];
    for (const {triggeredMutations, version, comment} of mutationComments) {
      const muts = triggeredMutations.map(({
        gene: {name}, text
      }) => `${name.replace(/^_/, '')}:${text}`);
      rows.push({
        'Sequence Name': seqName,
        'Mutation': muts.join(','),
        'Comment': comment,
        'Version': version
      });
    }
    tables.push({
      folder: 'mutation-comments',
      tableName:
        'MutComments_' + getFileName(seqName),
      header,
      rows
    });
  }
  return tables;
}
