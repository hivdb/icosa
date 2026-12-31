import gql from 'graphql-tag';
import {
  geneSeqLevel
} from '../common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {ReportBySequences} from './query.graphql.types';

const query: AnalysisFragment<ReportBySequences> = gql`
  fragment ReportBySequences on SequenceAnalysis {
    inputSequence { header }
    strain { name display }
    availableGenes { name }
    validationResults {
      level
      message
    }
    alignedGeneSequences {
      firstAA
      lastAA
      ${geneSeqLevel}
      unsequencedRegions {
        size
        regions {
          posStart posEnd
        }
      }
      prettyPairwise {
        positionLine
        refAALine
        alignedNAsLine
        mutationLine
      }
      frameShifts {
        text
        position
        isInsertion
        isDeletion
      }
    }
  }
`;

export default query;
