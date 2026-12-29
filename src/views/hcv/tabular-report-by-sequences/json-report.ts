import rawJSON from '../../../components/tabular-report/raw-json';
import type {
  RawJSONParams
} from '../../../components/tabular-report/raw-json';
import {isMajorMutation} from '../drm';
import type {HCVGeneMutations} from '../types';

export default function jsonReport(
  props: RawJSONParams & {sequenceAnalysis: any[]}
) {
  const sequenceAnalysis = props.sequenceAnalysis.map(seqResult => ({
    ...seqResult,
    alignedGeneSequences: seqResult.alignedGeneSequences.map((geneSeq: HCVGeneMutations) => ({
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
