import gql from 'graphql-tag';
import {
  rootLevel,
  seqLevelMutComments,
  seqLevelSuscSummary,
  geneSeqLevel
} from '../common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {
  ReportByPattern, ReportByPatternRoot
} from './query.graphql.types';

const query: AnalysisFragment<
  ReportByPattern, ReportByPatternRoot
> = gql`
  fragment ReportByPatternRoot on Root {
    ${rootLevel}
  }
  fragment ReportByPattern on MutationsAnalysis {
    name
    validationResults(includeGenes: [_3CLpro, RdRP, S]) {
      level
      message
    }
    ${seqLevelMutComments}
    ${seqLevelSuscSummary}
    allGeneMutations {
      ${geneSeqLevel}
    }
  }
`;

export default query;
