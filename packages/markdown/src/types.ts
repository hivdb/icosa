import type React from 'react';
import type {Components, Options} from 'react-markdown';
import type {
  CellValue,
  ColumnDefOptions,
  ColumnRender
} from '@hivdb/simple-table/types';

/** Generic row shape for Markdown-driven tables. */
export interface MDRow {
  [key: string]: CellValue;
}

/** Column definition passed by CMS/preset for macro-table. */
export interface PresetColumnDef extends Omit<
  ColumnDefOptions<CellValue, MDRow>, 'render' | 'sort'
> {
  /** A function, or the name of one that this package has */
  render?: string | ColumnRender<CellValue, MDRow>;
  /** A function, or the name of one that this package has */
  sort?: string | ((rows: MDRow[], column?: string) => MDRow[]);
}

/** Table preset structure rendered by macro-table. */
export interface MarkdownTablePreset {
  columnDefs: PresetColumnDef[];
  data: MDRow[];
}

/**
 * Minimal props passed to ReactMarkdown renderer from macro-table/Table.
 */
export interface MarkdownRendererProps extends Omit<
  Options, 'children' | 'components'
> {
  components?: MarkdownComponentsMap;
}

/**
 * Components map for react-markdown with support for our custom macro elements,
 * whose names have a hyphen, like those of all custom elements of HTML.
 */
export type MarkdownComponentsMap = Components & {
  [tagName: `${string}-${string}`]: React.ElementType;
};

/** A publication in the cell of a table, for the renderer `articleList` */
export interface Article {
  doi?: string;
  journal?: string;
  journalShort?: string;
  freeText?: string;
  firstAuthor?: {
    surname?: string;
  };
  year?: number;
}

/** A compound in the cell of a table, for the renderer `compoundEC50Obj` */
export interface CompoundEC50 {
  name: string;
  ec50?: number;
  ec50Note?: string;
}
