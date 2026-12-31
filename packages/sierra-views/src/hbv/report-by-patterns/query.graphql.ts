import gql from 'graphql-tag';
import {
  seqLevel,
  geneSeqLevel
} from '../common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {ReportByPattern} from './query.graphql.types';

const query: AnalysisFragment<ReportByPattern> = gql`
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
