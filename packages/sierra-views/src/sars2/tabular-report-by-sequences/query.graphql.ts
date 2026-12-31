import gql from 'graphql-tag';
import {
  rootLevel,
  seqLevelMutComments,
  seqLevelSuscSummary,
  geneSeqLevel,
  pangolinQuery
} from '../common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {
  TabularReportBySequences, TabularReportBySequencesRoot
} from './query.graphql.types';

export function getExtraParams(subOptions: string[]) {
  const fetchMutComments = (
    subOptions.includes('Mutation comments') ||
    subOptions.includes('Raw JSON report')
  );
  const extraParams = ['$drdbVersion: String!'];
  if (fetchMutComments) {
    extraParams.push('$cmtVersion: String!');
  }
  return extraParams.join(', ');
}

export default function getQuery(subOptions: string[]): AnalysisFragment<
  TabularReportBySequences, TabularReportBySequencesRoot
> {
  const fetchMutComments = (
    subOptions.includes('Mutation comments') ||
    subOptions.includes('Raw JSON report')
  );
  const fetchSuscSummary = (
    subOptions.includes('Susceptibility summary') ||
    subOptions.includes('Raw JSON report')
  );
  return gql`
    fragment TabularReportBySequences_Root on Root {
      ${rootLevel}
      allGenes: genes {
        name
        refSequence
        length
      }
    }
    fragment TabularReportBySequences on SequenceAnalysis {
      inputSequence { header }
      bestMatchingSubtype {
        display
        referenceAccession
      }
      ${pangolinQuery()}
      availableGenes { name }
      mixtureRate
      mutationCount
      unusualMutationCount
      ${fetchMutComments ? seqLevelMutComments : ''}
      ${fetchSuscSummary ? seqLevelSuscSummary : ''}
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
        unusualMutationCount
        frameShifts {
          text
        }
      }
    }
  `;
}
