import type {
  SequenceReads as ParsedSequenceReads
} from '@hivdb/bio/sequence-reads';

import type {SeqReadsParams} from '../sierra-config';

/** Sequence reads of a sample, and how Sierra is to filter them */
export interface SequenceReads
  extends ParsedSequenceReads, Partial<SeqReadsParams> {}
