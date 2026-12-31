/**
 * Type definitions for analyze forms components.
 *
 * This module provides types for the analyze forms system which allows users
 * to submit mutations, sequences, or sequence reads for analysis.
 */

import type React from 'react';
import type {Match, Router} from 'found';
import type {SequenceReads} from '@hivdb/bio/sequence-reads';

import type {Pattern, Sequence} from '../analysis-types';
import type {SierraLocationState} from '../location-state';
import type {NGSRunner} from '@hivdb/ngs2codfreq/types';
import type {ExampleFile} from '../sierra-config';

export type {NGSRunner, Sequence};

/** The mutation patterns entered in the form */
export interface PatternPayload {
  patterns: Omit<Pattern, 'uuid'>[];
}

/** The state of the location which a submitted form goes to */
export type FormSubmitState = SierraLocationState;

/** The query of the location which a submitted form goes to */
export type QueryParams = Record<string, string>;

/**
 * Props for {@link AnalyzeBaseForm}.
 */
export interface AnalyzeBaseFormProps {
  /** Destination pathname to navigate after successful submission. */
  to: string;
  /** Submit handler returning validation result, state and optional query. */
  onSubmit(
    e: React.SyntheticEvent
  ): Promise<[boolean, FormSubmitState, QueryParams?]>;
  /** Reset handler invoked when user clicks reset. */
  onReset(e: React.SyntheticEvent): void;
  /** Form body or render function receiving saved input. */
  children: React.ReactNode | ((state: FormSubmitState) => React.ReactNode);
  /** Optional CSS class applied to the container. */
  className?: string;
  /** Whether reset button should be disabled. */
  resetDisabled: boolean;
  /** Whether submit button should be disabled. */
  submitDisabled: boolean;
}

/**
 * Props for {@link AnalyzeFormsContainer}.
 */
export interface AnalyzeFormsContainerProps {
  /** Name of the currently active tab. */
  tabName: string;
  /** Optional additional CSS class. */
  className?: string;
  /** Inner content of the container. */
  children?: React.ReactNode;
}

/** An example FASTA file, with its display title */
export type ExampleFasta = ExampleFile;

/**
 * Data given to the renderer of an output option: the input, the state that
 * `onSubmit` returned and what to call when the output is complete.
 */
export type OutputOptionState<
  Input extends SequenceOutputInput | SeqReadsOutputInput
> =
  Input & Omit<FormSubmitState, keyof Input> & {onFinish(): void};

/** The input of the sequence form and the indices of the selected outputs */
export interface SequenceOutputInput {
  sequences: Sequence[];
  subOptionIndices: number[];
}

/** The input of the reads form and the indices of the selected outputs */
export interface SeqReadsOutputInput {
  allSequenceReads: SequenceRead[];
  children: Set<number> | null;
}

/**
 * Configuration for a single output option in sequence forms.
 */
export interface OutputOptionConfig<
  Input extends SequenceOutputInput | SeqReadsOutputInput
> {
  /** Label displayed for this option. */
  label: React.ReactNode;
  /** Optional sub-options that can be selected. */
  subOptions?: React.ReactNode[];
  /** Default indices of sub-options to select. */
  defaultSubOptions?: number[];
  /** Optional renderer function for custom output. */
  renderer?: (state: OutputOptionState<Input>) => React.ReactNode;
  /** Alternative name for subOptions (backward compatibility). */
  children?: React.ReactNode[];
  /** Alternative name for defaultSubOptions (backward compatibility). */
  defaultChildren?: number[];
}

/**
 * Props for {@link SequenceInputForm}.
 */
export interface SequenceInputFormProps {
  /** Optional children elements. */
  children?: React.ReactNode;
  /** Where to place children relative to form inputs. */
  childrenPlacement?: 'top' | 'bottom';
  /** Example FASTA files users can load. */
  exampleFasta?: ExampleFasta[];
  /** Destination path after submission. */
  to?: string;
  /** Available output options. */
  outputOptions?: Record<string, OutputOptionConfig<SequenceOutputInput>>;
  /** Submit handler receiving sequences. */
  onSubmit?(e: React.SyntheticEvent, sequences: Sequence[]): Promise<[boolean, FormSubmitState, QueryParams?]>;
}

/**
 * Sequence read data structure.
 */
export interface SequenceRead extends SequenceReads {
  gene?: string;
}

/**
 * Props for {@link SequenceReadsInputForm}.
 */
export interface SequenceReadsInputFormProps {
  children?: React.ReactNode;
  to: string;
  outputOptions?: Record<string, OutputOptionConfig<SeqReadsOutputInput>>;
  onSubmit?(e: React.SyntheticEvent, seqReads: SequenceRead[]): Promise<[boolean, FormSubmitState, QueryParams?]>;
  exampleCodonReads?: string[];
}

/**
 * Tab types supported by analyze forms.
 */
export type AnalyzeTab = 'patterns' | 'sequences' | 'reads';

/**
 * Props for {@link AnalyzeForms}.
 */
export interface AnalyzeFormsProps {
  /** Router match object providing current location. */
  match: Match;
  /** Router instance used for navigation actions. */
  router: Router;
  /** Optional submit handler invoked by individual forms. */
  onSubmit?(
    e: React.SyntheticEvent,
    input: PatternPayload | Sequence[] | SequenceRead[]
  ): Promise<[boolean, FormSubmitState, QueryParams?]>;
  /** Tabs to display. Defaults to patterns, sequences and reads. */
  enableTabs?: AnalyzeTab[];
  /** Enabled tabs which can be opened by address but are not listed. */
  hiddenTabs?: AnalyzeTab[];
  /** Base path used when constructing tab links. */
  basePath: string;
  /** Destination path for mutation pattern submission. */
  patternsTo: string;
  /** Destination path for sequence submission. */
  sequencesTo: string;
  /** Destination path for sequence read submission. */
  readsTo?: string;
  /** Configuration for sequence output options. */
  sequencesOutputOptions?:
    Record<string, OutputOptionConfig<SequenceOutputInput>>;
  /** Configuration for sequence read output options. */
  seqReadsOutputOptions?:
    Record<string, OutputOptionConfig<SeqReadsOutputInput>>;
  /** Available NGS runners passed to the ngs2codfreq form. */
  ngsRunners?: NGSRunner[];
  /** Optional sidebar element displayed with ngs2codfreq. */
  ngs2codfreqSide?: React.ReactNode;
  /** Children elements placed above all forms. */
  children?: React.ReactNode;
  /** Example FASTA files of the sequence form. */
  exampleFasta?: ExampleFasta[];
  /** Where the sequence form places the children. */
  childrenPlacement?: SequenceInputFormProps['childrenPlacement'];
  /** Addresses of the example files of the reads form. */
  exampleCodonReads?: string[];
}
