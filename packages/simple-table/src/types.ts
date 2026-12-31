import type {ReactNode} from 'react';

/**
 * Function that sorts an array of rows based on a column name.
 * Used in the {@link SortColumn} interface.
 * @template T Type of the row data.
 * @param rows Array of row data to sort.
 * @param name Column name to sort by.
 * @returns New array of sorted rows.
 */
export type ColumnSort<R extends RowRecord> = (rows: R[], name: string) => R[];

/**
 * Sort information for a single column.
 */
export interface SortColumn<R extends RowRecord> {
  /** Column key used to access a cell value on a row. */
  name: string;
  /** Current direction for this column. */
  direction: 'ascending' | 'descending' | null;
  /** Whether to push null/empty values to the bottom. */
  nullsLast?: boolean;
  /** Sorter compatible with the SimpleTable pipeline. */
  sort: ColumnSort<R>;
}

/**
 * State returned by the sorting hook.
 */
export interface SortState<R extends RowRecord> {
  /** Active sort columns in application order. */
  columns: SortColumn<R>[];
  /** Sorted copy of the input data. */
  sortedData: R[];
}
/**
 * Generic row shape for SimpleTable data. Use a broad object type to allow
 * domain-specific row interfaces to be passed in without an index signature.
 */
export type RowRecord = object;

/** Any value a cell can have, when its type is not known */
export type CellValue =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | object;

/** A value that rows can be compared or sorted by */
export type RowKey =
  | string
  | number
  | bigint
  | boolean
  | null
  | undefined
  | readonly RowKey[];

/**
 * Function to extract a string key from a row for rowspan calculations.
 */
export type RowSpanKeyGetter<R extends RowRecord = RowRecord> = (
  row: R
) => CellValue;

/**
 * Passed to all cell renderers of a column, which may keep values in it for
 * the next rows.
 */
export type RowContext = Record<string, CellValue>;

/**
 * Configuration object passed to cell renderers for custom behavior.
 */
export type RenderConfig = Record<string, CellValue>;

/** Changes the value of a cell before it is rendered, sorted or exported */
export type Decorator<T extends CellValue, R extends RowRecord> = (
  cellData: T,
  rowData: R,
  rowContext?: RowContext
) => T;

/** Get what is shown in a cell from its value and row */
export type ColumnRender<T extends CellValue, R extends RowRecord> = (
  cellData: T,
  rowData: R,
  rowContext: RowContext,
  renderConfig: RenderConfig
) => ReactNode;

/** An object is written into one column for each of its keys */
export type ExportRecord = {readonly [key: string]: CellValue};

/** What the file or the clipboard gets for a cell. Lists are merged. */
export type ExportValue = CellValue | readonly CellValue[];

/** Get what is exported for a cell from its value and row */
export type ColumnExportCell<T extends CellValue, R extends RowRecord> = (
  cellData: T,
  rowData: R
) => ExportValue;

/** Get the value by which a row is sorted */
export type SortKeyGetter<R extends RowRecord> = (
  row: R
) => RowKey;

/** Options of a column. The constructor of {@link ColumnDef} explains them. */
export interface ColumnDefOptions<
  T extends CellValue = CellValue,
  R extends RowRecord = RowRecord
> {
  name: string;
  label?: ReactNode;
  exportLabel?: string;
  decorator?: Decorator<T, R>;
  render?: ColumnRender<T, R>;
  renderTpl?: string;
  renderConfig?: RenderConfig;
  exportCell?: ColumnExportCell<T, R>;
  exportRaw?: boolean;
  sort?: ColumnSort<R> | (string | SortKeyGetter<R>)[];
  sortable?: boolean;
  textAlign?: 'left' | 'right' | 'center' | 'justify';
  nullsLast?: boolean;
  none?: string;
  multiCells?: boolean;
  rowSpanKey?: string;
  rowSpanKeyGetter?: RowSpanKeyGetter<R>;
  headCellStyle?: React.CSSProperties;
  bodyCellStyle?: React.CSSProperties;
  bodyCellColSpan?: number;
}

/**
 * A column of a table with rows of type `R`, whatever its cells contain. Every
 * `ColumnDef<T, R>` is one, so a table can have cells of different types.
 *
 * The functions are declared as methods on purpose: TypeScript allows these to
 * accept fewer types of cells than `CellValue`.
 */
export interface TableColumn<R extends RowRecord> extends Pick<
  Required<ColumnDefOptions<CellValue, R>>,
  | 'name'
  | 'renderConfig'
  | 'sortable'
  | 'textAlign'
  | 'nullsLast'
  | 'multiCells'
  | 'headCellStyle'
  | 'bodyCellStyle'
  | 'bodyCellColSpan'
> {
  label: ReactNode;
  exportLabel?: string;
  rowSpanKey?: string;
  rowSpanKeyGetter?(row: R): CellValue;
  sort(rows: R[], name: string): R[];
  render(
    cellData: CellValue,
    rowData: R,
    rowContext: RowContext,
    renderConfig: RenderConfig
  ): ReactNode;
  exportCell?(cellData: CellValue, rowData: R): ExportValue;
}
