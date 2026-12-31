import type {ProteinView} from '@hivdb/protein-viewer';
import type {RefDataLoader} from '@hivdb/ui/references';

/** Annotation definition describing a selectable annotation option. */
export interface Annotation {
  /** Unique annotation name */
  name: string;
  /** Optional human friendly label */
  label?: string;
  /** Level at which annotation applies */
  level: 'position' | 'aminoAcid';
  /** Whether to hide citation list */
  hideCitations?: boolean;
  /** Optional color rules applied when rendering */
  colorRules?: string[];
  /** Associated category name */
  category?: string;
}

/** Citation information for a particular mutation annotation. */
export interface Citation {
  citationId: number;
  sectionId: number;
  author: string;
  year: number;
  doi?: string;
  section: string;
}

/** Individual annotation attached to a position. */
export interface PosAnnotation {
  name: string;
  value?: string;
  description?: string;
  aminoAcids?: string[];
  citationIds: string[];
}

/** Position information including all annotations for that position. */
export interface Position {
  position: number;
  annotations: PosAnnotation[];
}

/** Available sizes for the sequence viewer component. */
export type SeqViewerSize = 'large' | 'middle' | 'small';

/** Styles supported by annotation categories. */
export type AnnotStyle =
  | 'colorBox'
  | 'circleInBox'
  | 'underscore'
  | 'aminoAcids'
  | 'hide';

/** Configuration of an annotation category. */
export interface AnnotCategory {
  name: string;
  display?: string | boolean;
  dropdown?: boolean;
  checkbox?: boolean;
  multiSelect?: boolean;
  defaultAnnot?: string;
  defaultAnnots?: string[];
  annotStyle: AnnotStyle;
  color?: string;
}

/** Version identifier for data payload. */
export type Version = '20200924115632';

/** Inclusive `[start, end]` positions of a part of the sequence. */
export type SeqFragment = [start: number, end: number];

/** Fragment option representing a selectable region. */
export interface FragmentOption {
  name: string;
  seqFragment: SeqFragment;
}

/** Array of annotation names used for a category. */
export type CurAnnotNamesArray = string[];

/** Lookup mapping category name to selected annotation names. */
export type CurAnnotNameLookup = Record<string, string[]>;


/** Comments shown in the footnote for a position. */
export interface PositionComment {
  position: number;
  /** Comments in Markdown. */
  comment: string[];
}

/** Everything the viewer shows for a gene, apart from the sequence. */
export interface AnnotationData {
  fragmentOptions: FragmentOption[];
  proteinViews: ProteinView[];
  annotCategories: AnnotCategory[];
  annotations: Annotation[];
  positions: Position[];
  /** Citations by `<citationId>.<sectionId>`. */
  citations: Record<string, Citation>;
  comments: {
    data: PositionComment[];
    /** Reference definitions, in Markdown, used by the comments. */
    references: string;
  };
}

/** A gene which can be selected in the viewer. */
export interface MutAnnotPreset {
  /** Used in the address of the page. */
  name: string;
  /** Name shown in the list of genes. */
  display: React.ReactNode;
  annotationLoader: () => Promise<{refSequence: string} & AnnotationData>;
}

/** Options of the `mutAnnotViewerRoutes` function. */
export interface MutAnnotViewerRoutesOptions {
  pathPrefix?: string;
  presets?: MutAnnotPreset[];
  /** CSS variables which override the default colors. */
  colors?: Record<string, string>;
  className?: string;
  refDataLoader?: RefDataLoader;
}
