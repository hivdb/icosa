/**
 * Type definitions for the NGS2CodFreq component and related utilities.
 */
import type {CMSConfig} from '@hivdb/cms';

/**
 * Description of a filename pattern used to detect pairing.
 *
 * This is a discriminated union:
 * - Single-end reads: reverse === -1, delimiter is null
 * - Paired reads: reverse === 0 or 1, delimiter is a string
 */
export type PairPattern =
  | {
      delimiter: null;
      diffOffset: -1;
      posPairedMarker: -1;
      reverse: -1;
    }
  | {
      delimiter: string;
      diffOffset: number;
      posPairedMarker: number;
      reverse: 0 | 1;
    };

/**
 * A FASTQ pair entry. `pair` contains the two files; one may be `null` for
 * single-end reads. `n` indicates how many files are present (1 or 2).
 */
export interface FastqPair {
  name: string;
  pair: [File | null, File | null];
  pattern: PairPattern;
  n: number;
}

/** Settings, which are part of those of the analysis programs */
export interface NGS2CodFreqConfig extends CMSConfig {
  /**
   * Texts shown to the user, by these keys: `ngs2codfreq-placeholder`,
   * `ngs2codfreq-primer-fasta-input-desc`, `ngs2codfreq-primer-bed-input-desc`
   */
  messages: Record<string, string>;
  /** Name of the sequence to which the locations of primers refer */
  refSequenceName?: string;
  /** Path of the FASTA file with this sequence on the CMS */
  refSequencePath?: string;
}

/** A task runner: how to align the reads and which genes to look for */
export interface NGSRunner {
  /** Name of the profile file on the server, such as `HIV1.json` */
  profile: string;
}

/** The codons that the reads have at a position */
export interface CodFreqPosition {
  gene: string | null;
  position: number | null;
  totalReads: number;
  allCodonReads: {codon: string; reads: number}[];
}

/** A CodFreq file, which is the result of a task */
export interface CodFreq {
  name: string;
  allReads: CodFreqPosition[];
  untranslatedRegions?: {
    name: string;
    refStart: number;
    refEnd: number;
    consensus: string;
  }[];
}

/**
 * Arguments passed to the updateProgress function.
 */
export interface UpdateProgressArgs {
  progress: TaskProgress;
  progressLookup: Record<string, ProgressPayload>;
  forceUpdate: () => void;
  onTriggerRunner?: (taskKey: string) => boolean;
  onLoad?: (codfreqs: CodFreq[]) => void;
}

/**
 * Progress payload from the worker.
 */
export interface ProgressPayload {
  step: string;
  taskKey?: string;
  loaded?: boolean;
  codfreqs?: CodFreq[];
  /** The description is not a step, but something that the user should know. */
  isWarning?: boolean;
  description: string;
  count: number;
  total: number;
}

/** Progress of a step, before it is known which task it belongs to */
export interface StepProgress {
  step: string;
  description: string;
  count: number;
  total: number;
  isWarning?: boolean;
  /** Number of tasks running at the same time, and which one this is about */
  numParallels?: number;
  parallelTaskId?: string;
}

/** Progress of a task, with its results once they are loaded */
export type TaskProgress = StepProgress & {taskKey: string} & (
  | {loaded: false; codfreqs?: undefined}
  | {loaded: true; codfreqs: CodFreq[]}
);

/**
 * Props for the NGS2CodFreq main component.
 */
export interface NGS2CodFreqProps {
  config: NGS2CodFreqConfig;
  showOptionsForm?: boolean;
  taskKey?: string;
  onTriggerRunner?: (taskKey: string) => boolean;
  onLoad?: (codfreqs: CodFreq[]) => void;
  onAnalyze?: (codfreqs: CodFreq[]) => void;
  className?: string;
  runners?: NGSRunner[];
}

/**
 * Props for the NGSResults component.
 */
export interface NGSResultsProps {
  taskKey?: string;
  progressLookup: Record<string, ProgressPayload>;
  /** Why the task failed. */
  error?: string | null;
  className?: string;
  onAnalyze?: (codfreqs: CodFreq[]) => void;
}

/**
 * Props for the NGSUploadForm component.
 */
export interface NGSUploadFormProps {
  config: NGS2CodFreqConfig;
  isOptionsDefault: boolean;
  showOptionsForm: boolean;
  className?: string;
  onSubmit?: (pairs: FastqPair[]) => void;
}
