import gql from 'graphql-tag';
import {geneSeqLevel} from './common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {HCVPatternReport} from './pattern-query.graphql.types';

const query: AnalysisFragment<HCVPatternReport> = gql`
  fragment HCVPatternReport on MutationsAnalysis {
    name
    validationResults { level message }
    allGeneMutations {
      ${geneSeqLevel}
    }
  }
`;

export default query;
