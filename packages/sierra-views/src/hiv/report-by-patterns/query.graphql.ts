import gql from 'graphql-tag';
import {rootLevel, seqLevel, geneSeqLevel} from '../common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {
  ReportByPattern, ReportByPatternRoot
} from './query.graphql.types';

/**
 * GraphQL fragments for the pattern analysis report.
 */
const query: AnalysisFragment<
  ReportByPattern, ReportByPatternRoot
> = gql`
  fragment ReportByPatternRoot on Root {
    ${rootLevel}
  }
  fragment ReportByPattern on MutationsAnalysis {
    name
    validationResults {
      level
      message
    }
    ${seqLevel}
    allGeneMutations {
      ${geneSeqLevel}
    }
  }
`;

export default query;
