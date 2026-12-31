import type {
  AnalysisResults, TabularReportArgs
} from '@hivdb/sierra-ui/tabular-report/types';
import type {
  TabularReportBySeqReads, TabularReportBySeqReadsRoot
} from '../tabular-report-by-reads/query.graphql.types';
import type {
  TabularReportBySequences, TabularReportBySequencesRoot
} from '../tabular-report-by-sequences/query.graphql.types';

/** Results of sequences or of sequence reads, as in the HIV queries */
export type HIVResults = AnalysisResults<
  TabularReportBySequences, TabularReportBySeqReads
>;

/** What the processors for sequences and sequence reads receive */
export type HIVReportArgs = TabularReportArgs<
  TabularReportBySequencesRoot | TabularReportBySeqReadsRoot, HIVResults
>;
