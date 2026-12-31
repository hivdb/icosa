import {
  write as xlsxWrite,
  utils as xlsxUtils
} from 'xlsx';
import type {CellObject, WorkSheet} from 'xlsx';
import {csvEscape} from '@hivdb/csv';

type Cell = string | number | boolean | null | undefined;

/**
 * Dump rows to a CSV formatted string.
 *
 * @param rows - Array of rows where each row is an array of cells.
 * @param delimiter - Field delimiter, defaults to comma.
 * @param utf8bom - Whether to prefix the output with UTF-8 BOM.
 * @returns CSV formatted string.
 */
export function dumpCSV(
  rows: Cell[][],
  delimiter = ',',
  utf8bom = false
): string {
  delimiter = delimiter.slice(0, 1);
  let prepend = '';
  if (utf8bom) {
    prepend = '\ufeff';
  }

  return (
    prepend +
    rows
      .map(row =>
        row
          .map(cell =>
            cell === null || cell === undefined
              ? ''
              : csvEscape(cell.toString(), delimiter)
          )
          .join(delimiter)
      )
      .join('\n')
  );
}

/**
 * Dump rows to a TSV formatted string.
 */
export function dumpTSV(
  rows: Cell[][],
  delimiter = '\t',
  utf8bom = false
): string {
  return dumpCSV(rows, delimiter, utf8bom);
}

/**
 * Create a simple Excel sheet from 2D array data.
 *
 * @param rows - Matrix of cell values.
 * @param sheetName - Worksheet name.
 * @param config - Additional worksheet configuration.
 * @returns Blob containing the XLSX file.
 */
export function dumpExcelSimple(
  rows: string[][],
  sheetName = 'Sheet1',
  config: WorkSheet = {}
): Blob {
  const wb = xlsxUtils.book_new();
  const ws = xlsxUtils.aoa_to_sheet(rows);
  for (const key in ws) {
    if (key.startsWith('!')) {
      continue;
    }
    const cell = ws[key] as CellObject;
    cell.s = {alignment: {wrapText: true}};
  }
  Object.assign(ws, config);

  xlsxUtils.book_append_sheet(wb, ws, sheetName);
  const wopts = {
    bookType: 'xlsx' as const,
    bookSST: true,
    type: 'array' as const,
    cellStyles: true
  };
  const wbout = xlsxWrite(wb, wopts) as ArrayBuffer;
  return new Blob(
    [wbout],
    {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}
  );
}
