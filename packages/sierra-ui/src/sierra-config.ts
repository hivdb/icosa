import type {GeneValidatorDef} from '@hivdb/bio/sequence-reads';
import type {CMSStages} from '@hivdb/cms';
import type {RefDataLoader} from '@hivdb/ui/references';

import type {AnalyzeTab} from './analyze-forms/types';
import type {
  MutationSuggestion, PrefillOption
} from './mutations-input/types';
import type {RegionPresets} from './report/mutation-viewer/types';

/** Example data file listed below an input form */
export interface ExampleFile {
  url: string;
  title?: string;
}

/** Version of a drug resistance algorithm, the date is YYYY-MM-DD */
export type AlgorithmVersion = [
  version: string, publishDate: string, species: string
];

/** Thresholds applied to sequence reads when the URL has none */
export interface SeqReadsParams {
  strain: string;
  maxMixtureRate: number;
  minPrevalence: number;
  minCodonReads?: number;
  minPositionReads: number;
}

/** An alternative value of a threshold */
export interface ThresholdOption {
  value: number;
  label: string;
}

/** Drugs of a class which are hidden or shown together */
export interface DrugDisplayOption {
  drugClass: string;
  drugs: {name: string; disabled?: boolean}[];
}

/** Column of the table under the histogram of mutation frequencies */
export type MutStatTableColumn = {
  name: string;
  type?: undefined;
  label: string;
  /** GraphQL field giving the counts */
  query: string;
  formatter?: (count: number, total: number) => string;
} | {
  name: string;
  type: 'dividingLine';
  label?: undefined;
  query?: undefined;
  formatter?: undefined;
};

/** Settings which are in the package */
export interface CommonConfig {
  /** GraphQL endpoint of the Sierra service */
  graphqlURI: string;
  /** Address of the server, without the path of a service */
  server_host?: string;
  /** Host of the website mapped to the location of CMS files */
  cmsStages: CMSStages;
  maxProteinSize?: number;
  /** Loads the references of the texts, instead of those of the CMS */
  refDataLoader?: RefDataLoader;
  /** Labels of mutation and comment types */
  mutationTypesByGenes?: Record<string, Record<string, string>>;
  seqReadsCodonCovBgColors?: Record<string, string>;
  showCodonCov?: boolean;
  showLowAbundanceMutsChart?: boolean;
  sdrmButton?: boolean;
  showMutationsInSummary?: boolean;
  mutStatTableColumns?: MutStatTableColumn[];
}

/** Settings of a virus in the package, which has the others on the CMS */
export interface PackageConfig extends CommonConfig {
  /** JSON file with a {@link VirusConfig}, which wins over the package */
  configFromURL: string;
}

/** What a website can set itself, instead of the settings of the package */
export type ConfigOverrides = {
  [K in 'configFromURL' | 'graphqlURI' | 'refDataLoader']?: PackageConfig[K]
};

/**
 * Settings of a virus on the CMS, in `pages/sierra-*.json`. HCV has some of
 * them in the package, and none of those for sequence reads.
 */
export interface VirusConfig {
  species?: string;
  allGenes: string[];
  /** Genes whose mutations are shown in color in the mutation maps */
  highlightGenes: string[];
  /** Genes with their own read depth in the sequence summary */
  listReadDepthByGene?: string[];
  /** Names shown to the user, for genes where it is another one */
  geneDisplay: Record<string, string>;
  geneSynonyms: Record<string, string>;
  /** Amino acid sequences */
  geneReferences: Record<string, string>;
  /** How genes are recognized in files of sequence reads */
  geneValidatorDefs: GeneValidatorDef[];
  regionPresets: RegionPresets;
  /** Texts shown to the user */
  messages: Record<string, string>;

  /** Gene of a mutation in the URL which has none */
  defaultGene?: string;
  /** Gene of a typed mutation which has none */
  mutationDefaultGene?: string | null;
  mutationSplitGeneInput?: boolean;
  mutationSuggestions?: MutationSuggestion[] | null;
  mutationPrefills?: PrefillOption[] | null;
  sequenceExamples?: ExampleFile[];
  seqReadsExamples?: string[];

  refSequenceName?: string;
  /** Path of the FASTA file on the CMS */
  refSequencePath?: string;

  seqReadsDefaultParams: SeqReadsParams;
  seqReadsMaxMixtureRate: ThresholdOption[];
  seqReadsMinPrevalenceOptions: ThresholdOption[];
  /** Not on the CMS, no report offers a choice */
  seqReadsMinCodonReadsOptions?: ThresholdOption[];
  seqReadsMinPositionReadsOptions: ThresholdOption[];

  highlightUnusualMutation?: boolean;
  highlightDRM?: boolean;
  hideMutationViewToggler?: boolean;
  /** False, or the genes to list the mutations of */
  displaySDRMs?: boolean | string[];
  displaySubtype?: boolean;
  displayDRInterpretation?: boolean;
  displayMutationPrevalence?: boolean;
  displayAlgComparison?: boolean;
  /** Genes with tables of mutation scores */
  displayMutationScores?: string[];

  /** Tabs of the input form */
  formEnableTabs?: AnalyzeTab[];
  /** Labels of the available spreadsheet reports */
  formEnableTabularReportOptions?: string[];
  drugDisplayNames?: Record<string, string>;
  drugDisplayOptions?: false | DrugDisplayOption[];

  /** Versions by algorithm family, oldest first */
  algorithmVersions?: Record<string, AlgorithmVersion[]>;
  /** Regular expressions */
  excludeAlgorithmVersions?: string[];

  /** Versions of the SARS-CoV-2 susceptibility data and comments */
  drdbVersion?: string;
  cmtVersion?: string;
  /** Number of sequences by Pango lineage, from outbreak.info */
  outbreakInfo?: {
    lineages: {results: {name: string; total_count: number}[]};
  };
}

/** All settings of the input forms and reports of a virus */
export interface SierraConfig extends CommonConfig, VirusConfig {
  configFromURL?: string;
}
