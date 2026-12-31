import gql from 'graphql-tag';
import { rootLevel, seqLevel, geneSeqLevel } from '../common-query.graphql';
import type {AnalysisFragment} from '@hivdb/sierra-ui/analysis-types';

import type {
  TabularReportBySeqReads, TabularReportBySeqReadsRoot
} from './query.graphql.types';

/**
 * Additional GraphQL parameters required by the query.
 *
 * @param _subOptions - Unused sub-option labels.
 * @returns GraphQL variable definitions.
 */
export function getExtraParams(_subOptions?: string[]): string {
  return `
    $includeGenes: [EnumGene!]!,
    $algorithms: [ASIAlgorithm!],
    $customAlgorithms: [CustomASIAlgorithm!]
  `;
}

/**
 * Build the GraphQL query for the tabular sequence-reads report.
 *
 * @param subOptions - Sub report labels to include.
 * @returns GraphQL document for fetching report data.
 */
export default function getQuery(subOptions: string[]): AnalysisFragment<
  TabularReportBySeqReads, TabularReportBySeqReadsRoot
> {
  const fetchConsensus =
    subOptions.includes('Consensus sequence (FASTA)') ||
    subOptions.includes('Raw JSON report');
  return gql`
    fragment TabularReportBySeqReads_Root on Root {
      ${rootLevel}
      currentVersion { family version publishDate }
      allGenes: genes(names: $includeGenes) {
        name
        refSequence
        length
        drugClasses {
          name
          hasSurveilDrugResistMutations
          hasRxSelectedMutations
          mutationTypes
          drugs {
            name
            fullName
            displayAbbr
          }
        }
      }
    }
    fragment TabularReportBySeqReads on SequenceReadsAnalysis {
      name
      ${seqLevel}
      bestMatchingSubtype {
        display
        distance
        referenceAccession
      }
      readDepthStats {
        median: percentile(p: 50)
      }
      availableGenes { name }
      mixtureRate
      maxMixtureRate
      actualMinPrevalence
      minPrevalence
      minPositionReads
      mutations(
        filterOptions: [SEQUENCED_ONLY],
        includeGenes: $includeGenes
      ) { gene { name } text position }
      unusualMutations: mutations(
        filterOptions: [SEQUENCED_ONLY, UNUSUAL],
        includeGenes: $includeGenes
      ) { gene { name } text position }
      insertions: mutations(
        filterOptions: [SEQUENCED_ONLY, INSERTION],
        includeGenes: $includeGenes
      ) { gene { name } text position }
      deletions: mutations(
        filterOptions: [SEQUENCED_ONLY, DELETION],
        includeGenes: $includeGenes
      ) { gene { name } text position }
      stopCodons: mutations(
        filterOptions: [SEQUENCED_ONLY, STOPCODON],
        includeGenes: $includeGenes
      ) { gene { name } text position }
      ambiguousMutations: mutations(
        filterOptions: [SEQUENCED_ONLY, AMBIGUOUS],
        includeGenes: $includeGenes
      ) { gene { name } text position }
      apobecMutations: mutations(
        filterOptions: [SEQUENCED_ONLY, APOBEC],
        includeGenes: $includeGenes
      ) { gene { name } text position }
      ${fetchConsensus ? `
        assembledConsensus
        assembledUnambiguousConsensus
      ` : ''}
      allGeneSequenceReads(includeGenes: $includeGenes) {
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
        sdrms: mutations(filterOptions: [SDRM]) {
          text
          SDRMDrugClass { name }
        }
        tsms: mutations(filterOptions: [TSM]) {
          text
          TSMDrugClass { name }
        }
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
      }
    }
  `;
}
