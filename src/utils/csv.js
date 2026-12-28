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

function isFormulaLike(value) {
  // Leading apostrophes are skipped so that guardFormula is reversible
  value = value.replace(/^'+/, '');
  return (
    FORMULA_PATTERN.test(value) &&
    !PLAIN_NUMBER_PATTERN.test(value) &&
    !GAPPED_SEQUENCE_PATTERN.test(value)
  );
}

// Prefix formula-like text with an apostrophe, so spreadsheets keep it as text
function guardFormula(value) {
  return isFormulaLike(value) ? `'${value}` : value;
}

// Reverse guardFormula, so an exported file can be imported again unchanged
function unguardFormula(value) {
  return value.startsWith("'") && isFormulaLike(value) ?
    value.slice(1) : value;
}

function csvEscape(value, delimiter = ',') {
  value = guardFormula(value);
  // Some locales use semicolons to separate the cells of a CSV file
  const pattern = delimiter === '\t' ? /["\t\n\r]/ : /[",;\t\n\r]/;
  if (pattern.test(value) || value.includes(delimiter)) {
    value = `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function csvUnescape(value) {
  if (CSV_ESCAPE_PATTERN.test(value)) {
    value = value.replace(/^"|"$/g, '');
    value = value.replace(/""/g, '"');
  }
  return unguardFormula(value);
}

function _csvParse(text) {
  const cells = text.split(CSV_ESCAPE_PATTERN);
  let quoteCount = 0;
  let cellBuffer = [];
  let rowBuffer = [];
  const rows = [];
  for (let idx = 0; idx < cells.length; idx ++) {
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

function csvParse(text, withHeader = true) {
  let header;
  let rows = [];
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
    return rows.map(
      row => header.reduce((acc, k, idx) => {
        acc[k] = row[idx];
        return acc;
      }, {})
    );
  }
  else {
    return rows;
  }
}

function csvStringify(row, options = {missing: '', header: null}) {
  if (options.header) {
    return options.header.map(h => (
      row[h] ? csvEscape(row[h].toString()) : options.missing
    )).join(',');
  }
  else {
    return row.map(c => (
      c ? csvEscape(c.toString()) : options.missing
    )).join(',');
  }
}

function tsvStringify(row, options = {missing: '', header: null}) {
  if (options.header) {
    return options.header.map(h => (
      (row[h] !== null && row[h] !== undefined) ?
        csvEscape(row[h].toString(), '\t') : options.missing
    )).join('\t');
  }
  else {
    return row.map(c => (
      (c !== null && c !== undefined) ?
        csvEscape(c.toString(), '\t') : options.missing
    )).join('\t');
  }
}

export {csvEscape, csvUnescape, csvParse, csvStringify, tsvStringify};
