import gql from 'graphql-tag';
import {
  geneSeqLevel
} from '../common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {
  TabularReportBySequences, TabularReportBySequencesRoot
} from './query.graphql.types';

export function getExtraParams(): string {
  return '';
}

export default function getQuery(): AnalysisFragment<
  TabularReportBySequences, TabularReportBySequencesRoot
> {
  return gql`
    fragment TabularReportBySequences_Root on Root {
      allGenes: genes(names: $includeGenes) {
        name
        refSequence
        length
      }
    }
    fragment TabularReportBySequences on SequenceAnalysis {
      inputSequence { header }
      availableGenes { name }
      mixtureRate
      mutationCount
      bestMatchingSubtype {
        display
      }
      alignedGeneSequences(includeGenes: $includeGenes) {
        firstAA
        lastAA
        ${geneSeqLevel}
        unsequencedRegions {
          size
          regions {
            posStart posEnd
          }
        }
        gene { name }
        mutations {
          text
          position
          displayAAs
          primaryType
          isInsertion
          isDeletion
          hasStop
          isUnsequenced
          isAmbiguous
        }
        mutationCount
        frameShifts {
          text
        }
      }
    }
  `;
}
