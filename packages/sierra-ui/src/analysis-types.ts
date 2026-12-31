/**
 * Types shared by the three analysis layouts (sequences, sequence reads and
 * mutation patterns) and by the reports they render.
 */
import type {DocumentNode} from 'graphql';

import type {FetchAnotherFn} from './cumu-query/types';
import type {SequenceReads} from './seqreads-analysis-layout/types';

/** Result of a sequence, with what identifies it */
export interface SequenceResult {
  inputSequence: {header: string};
}

/** Result of sequence reads or a mutation list, with what identifies it */
export interface NamedResult {
  name: string;
}

/** Fields of `Root` which the queries may select besides the results */
export interface RootFields {
  /** Selected by every query, with more fields in some of them */
  currentVersion?: {display?: string} | null;
  allGenes?: {name: string}[];
  mutationPrevalenceSubtypes?: {name: string}[];
  /** Date of the SARS-CoV-2 susceptibility data */
  drdbLastUpdate?: string;
  antibodies?: {name: string}[];
}

/**
 * GraphQL document with a fragment on the result of one input and, optionally,
 * one on `Root`, which knows the types of what they select. The types come
 * from the `*.graphql.types.ts` next to each query.
 */
export interface AnalysisFragment<
  Result extends SequenceResult | NamedResult,
  Root extends RootFields = RootFields
> extends DocumentNode {
  /** Never set, only there for the type checker */
  readonly __types?: {result: Result; root: Root};
}

/** The item that is open in a report */
export interface CurrentSelected {
  index: number;
  name: string;
}

/** Algorithm given by its XML instead of its name */
export interface CustomAlgorithm {
  name: string;
  xml: string;
}

/** Variables which a virus adds to the queries */
export interface ExtVariables {
  includeGenes?: string[];
  algorithm?: string;
  algorithms?: string[];
  customAlgorithms?: CustomAlgorithm[];
  drdbVersion?: string;
  cmtVersion?: string;
}

/** Adds variables to those of a query, changing the given object */
export type ExtendVariablesFn = <T extends ExtVariables>(variables: T) => T;

/** A version of the algorithm or of Sierra */
export interface Version {
  text: string;
  publishDate: string;
}

/** Root fields which every analysis query selects */
export interface AnalysisVersions {
  /** Drug resistance algorithm, null for viruses without one */
  currentVersion: Version | null;
  currentProgramVersion: Version;
}

/**
 * Root fields for the render function of an analysis layout. They may be
 * missing until everything is loaded.
 */
export type LoadedRoot<Root extends RootFields> =
  | ({loaded: true} & AnalysisVersions & Root)
  | ({loaded: false} & Partial<AnalysisVersions & Root>);

/** What every analysis layout gives to its render function */
export interface AnalysisArgs {
  currentSelected: CurrentSelected;
  /** Load the result of another input, by name */
  fetchAnother: FetchAnotherFn;
}

/** A sequence to analyze */
export interface Sequence {
  header: string;
  sequence: string;
  /** Length, not known to Sierra */
  size?: number;
}

/** A list of mutations to analyze */
export interface Pattern {
  uuid: string;
  name: string;
  mutations: string[];
}

/** What the sequence layout gives to its render function */
export type SequenceAnalysisArgs<
  Result extends SequenceResult,
  Root extends RootFields = RootFields
> = AnalysisArgs & LoadedRoot<Root> & {
  sequences: Sequence[];
  /** Results so far, their order may differ */
  sequenceAnalysis: Result[];
  extVariables: ExtVariables;
};

/** What the sequence reads layout gives to its render function */
export type SeqReadsAnalysisArgs<
  Result extends NamedResult,
  Root extends RootFields = RootFields
> = AnalysisArgs & LoadedRoot<Root> & {
  allSequenceReads: SequenceReads[];
  /** Results so far, their order may differ */
  sequenceReadsAnalysis: Result[];
  extVariables: ExtVariables;
};

/** What the mutation pattern layout gives to its render function */
export type PatternAnalysisArgs<
  Result extends NamedResult,
  Root extends RootFields = RootFields
> = AnalysisArgs & LoadedRoot<Root> & {
  patterns: Pattern[];
  /** Results so far, their order may differ */
  patternAnalysis: Result[];
};
