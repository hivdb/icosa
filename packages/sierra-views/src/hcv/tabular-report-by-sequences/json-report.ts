import rawJSON from '@hivdb/sierra-ui/tabular-report/raw-json';
import type {TabularReport} from '@hivdb/sierra-ui/tabular-report/types';
import {isMajorMutation} from '../drm';

import type {ReportArgs} from './types';

/** Build a JSON file for each sequence, with the type of each mutation. */
export default function jsonReport(
  props: Omit<ReportArgs, 'config' | 'patternsTo'>
): TabularReport[] {
  const sequenceAnalysis = props.sequenceAnalysis.map(seqResult => ({
    ...seqResult,
    alignedGeneSequences: seqResult.alignedGeneSequences.map(geneSeq => ({
      ...geneSeq,
      mutations: geneSeq.mutations.map(mutation => ({
        ...mutation,
        mutationType: mutation.isUnsequenced ? null :
          (isMajorMutation(geneSeq.gene.name, mutation) ? 'Major' : 'Other')
      }))
    }))
  }));
  return rawJSON({...props, sequenceAnalysis});
}
