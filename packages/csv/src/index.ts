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

/**
 * Parse a CSV string into rows or objects.
 *
 * @param text - CSV formatted string.
 * @param withHeader - When true, use first row as header and return objects.
 */
function csvParse(text: string, withHeader = true): any[] {
  let header: string[] | undefined;
  let rows: string[][] = [];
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
    [header, ...rows] = rows;
    return rows.map(row =>
      (header as string[]).reduce<Record<string, string>>((acc, k, idx) => {
        acc[k] = row[idx];
        return acc;
      }, {})
    );
  }
  else {
    return rows;
  }
}

/**
 * Stringify an array or object into a CSV row.
 */
function csvStringify(
  row: Record<string, any> | any[],
  options: {missing?: string; header?: string[] | null} = {missing: '', header: null}
): string {
  const missing = options.missing ?? '';
  if (options.header) {
    return options.header
      .map(h => (row as any)[h] ? csvEscape((row as any)[h].toString()) : missing)
      .join(',');
  }
  else {
    return (row as any[])
      .map(c => (c ? csvEscape(c.toString()) : missing))
      .join(',');
  }
}

/**
 * Stringify an array or object into a TSV row.
 */
function tsvStringify(
  row: Record<string, any> | any[],
  options: {missing?: string; header?: string[] | null} = {missing: '', header: null}
): string {
  const missing = options.missing ?? '';
  if (options.header) {
    return options.header
      .map(h =>
        (row as any)[h] !== null && (row as any)[h] !== undefined
          ? csvEscape((row as any)[h].toString(), '\t')
          : missing
      )
      .join('\t');
  }
  else {
    return (row as any[])
      .map(c =>
        c !== null && c !== undefined ?
          csvEscape(c.toString(), '\t') : missing
      )
      .join('\t');
  }
}

export {csvEscape, csvUnescape, csvParse, csvStringify, tsvStringify};
