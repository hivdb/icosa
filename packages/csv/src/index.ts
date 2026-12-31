/* Don't ever add global flag to this regexp.
 * You have been warned: https://stackoverflow.com/a/1520853/2644759
 */
const CSV_ESCAPE_PATTERN = /([",\n\r])/;

/* Text that spreadsheet programs may evaluate as a formula. The full-width
 * variants are normalized to the ASCII ones by some locales.
 */
const FORMULA_PATTERN = /^\s*[=+\-@\uff0b\uff0d\uff1d\uff20]/;

/* Harmless values that also start with a sign: plain numbers, and gapped
 * codons / amino acids such as "-", "---" and "-AG".
 */
const PLAIN_NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?$/i;
const GAPPED_SEQUENCE_PATTERN = /^-[A-Z-]*$/;

/** Whether a spreadsheet program could evaluate the value */
function isFormulaLike(value: string): boolean {
  // Leading apostrophes are skipped so that guardFormula is reversible
  value = value.replace(/^'+/, '');
  return (
    FORMULA_PATTERN.test(value) &&
    !PLAIN_NUMBER_PATTERN.test(value) &&
    !GAPPED_SEQUENCE_PATTERN.test(value)
  );
}

// Prefix formula-like text with an apostrophe, so spreadsheets keep it as text
function guardFormula(value: string): string {
  return isFormulaLike(value) ? `'${value}` : value;
}

// Reverse guardFormula, so an exported file can be imported again unchanged
function unguardFormula(value: string): string {
  return value.startsWith("'") && isFormulaLike(value) ?
    value.slice(1) : value;
}

/**
 * Escape a value for inclusion in a CSV or TSV cell.
 *
 * @param value - String value to escape.
 * @param delimiter - Character separating the cells.
 * @returns Escaped value.
 */
function csvEscape(value: string, delimiter = ','): string {
  value = guardFormula(value);
  // Some locales use semicolons to separate the cells of a CSV file
  const pattern = delimiter === '\t' ? /["\t\n\r]/ : /[",;\t\n\r]/;
  if (pattern.test(value) || value.includes(delimiter)) {
    value = `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Unescape a CSV cell value.
 */
function csvUnescape(value: string): string {
  if (CSV_ESCAPE_PATTERN.test(value)) {
    value = value.replace(/^"|"$/g, '');
    value = value.replace(/""/g, '"');
  }
  return unguardFormula(value);
}

/** Split a CSV text into cells, blank lines included */
function _csvParse(text: string): string[][] {
  const cells = text.split(CSV_ESCAPE_PATTERN);
  let quoteCount = 0;
  let cellBuffer: string[] = [];
  let rowBuffer: string[] = [];
  const rows: string[][] = [];
  for (let idx = 0; idx < cells.length; idx++) {
    const cell = cells[idx];
    if (/^[\n\r]$/.test(cell) && quoteCount % 2 === 0) {
      rowBuffer.push(csvUnescape(cellBuffer.join('')));
      rows.push(rowBuffer);
      cellBuffer = [];
      rowBuffer = [];
    }
    else if (cell === ',' && quoteCount % 2 === 0) {
      rowBuffer.push(csvUnescape(cellBuffer.join('')));
      cellBuffer = [];
    }
    else {
      cellBuffer.push(cell);
      if (cell === '"') {
        quoteCount += 1;
      }
    }
  }
  if (rowBuffer.length > 0 || cellBuffer.length > 0) {
    rowBuffer.push(csvUnescape(cellBuffer.join('')));
    rows.push(rowBuffer);
  }
  return rows;
}

/** A value that can be written into a cell. Null and undefined are empty. */
export type CSVCell = string | number | boolean | Date | null | undefined;

/** A row with a cell for each column of the header */
export type CSVRecord<K extends string = string> = {
  readonly [column in K]?: CSVCell;
};

/** How to write a row that is a list of cells */
export interface CSVOptions {
  /** Written for an empty cell. 0 and false are not empty. */
  missing?: string;
  /** Only for rows that are objects */
  header?: null;
}

/** How to write a row that is an object */
export interface CSVRecordOptions<K extends string = string> {
  /** Written for an empty cell. 0 and false are not empty. */
  missing?: string;
  /** Columns to write */
  header: readonly K[];
}

/**
 * Parse a CSV string into rows or objects.
 *
 * @template K - Names of the columns, if they are known.
 * @param text - CSV formatted string.
 * @param withHeader - When true, use first row as header and return objects.
 */
function csvParse<K extends string = string>(
  text: string, withHeader?: true
): Record<K, string>[];
function csvParse(text: string, withHeader: false): string[][];
function csvParse(
  text: string, withHeader = true
): Record<string, string>[] | string[][] {
  const rows: string[][] = [];
  for (const row of _csvParse(text)) {
    if (!row || row.length === 0) {
      continue;
    }
    if (row.length === 1 && row[0] === '') {
      continue;
    }
    rows.push(row);
  }
  if (withHeader) {
    const [header, ...records] = rows;
    return records.map(row =>
      header.reduce<Record<string, string>>((acc, k, idx) => {
        acc[k] = row[idx];
        return acc;
      }, {})
    );
  }
  else {
    return rows;
  }
}

/** The cells of a row, in the order of the header if there is one */
function getCells<K extends string>(
  row: CSVRecord<K> | readonly CSVCell[],
  header?: readonly K[] | null
): readonly CSVCell[] {
  if (header) {
    const record = row as CSVRecord<K>;
    return header.map(column => record[column]);
  }
  return row as readonly CSVCell[];
}

/**
 * Stringify an array or object into a CSV row.
 *
 * @param row - The cells, or an object with the cells by the `header`.
 */
function csvStringify<K extends string>(
  row: CSVRecord<NoInfer<K>>, options: CSVRecordOptions<K>
): string;
function csvStringify(row: readonly CSVCell[], options?: CSVOptions): string;
function csvStringify<K extends string>(
  row: CSVRecord<K> | readonly CSVCell[],
  options: CSVOptions | CSVRecordOptions<K> = {}
): string {
  const missing = options.missing ?? '';
  return getCells(row, options.header)
    .map(cell => (
      cell !== null && cell !== undefined && cell !== '' ?
        csvEscape(cell.toString()) : missing
    ))
    .join(',');
}

/**
 * Stringify an array or object into a TSV row.
 *
 * @param row - The cells, or an object with the cells by the `header`.
 */
function tsvStringify<K extends string>(
  row: CSVRecord<NoInfer<K>>, options: CSVRecordOptions<K>
): string;
function tsvStringify(row: readonly CSVCell[], options?: CSVOptions): string;
function tsvStringify<K extends string>(
  row: CSVRecord<K> | readonly CSVCell[],
  options: CSVOptions | CSVRecordOptions<K> = {}
): string {
  const missing = options.missing ?? '';
  return getCells(row, options.header)
    .map(cell => (
      cell !== null && cell !== undefined ?
        csvEscape(cell.toString(), '\t') : missing
    ))
    .join('\t');
}

export {csvEscape, csvUnescape, csvParse, csvStringify, tsvStringify};
