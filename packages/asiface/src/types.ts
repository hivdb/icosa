/** An algorithm that users can load without having its file */
export interface Preload {
  family: string;
  version: string;
  date: string;
  url: string;
}

/** Settings of the editor, the same for all of its users */
export interface ASIFaceConfig {
  /** The first one is loaded at start */
  preloads: Preload[];
  /** CSV file of the mutation patterns that algorithms are compared on */
  defaultPatternsURL: string;
}

/** What changed in the algorithm; a `url` has to be loaded first */
export interface AlgorithmChange {
  url?: string;
  asiXml?: string | null;
  asiFileName?: string;
  autoSave?: boolean;
}

/** Mutations found together in a number of sequences */
export interface Pattern {
  gene: string;
  drugClass: string;
  pattern: string[];
  count: number;
}
