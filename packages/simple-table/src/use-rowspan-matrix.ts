import React from 'react';
import nestGet from 'lodash/get';
import type {CellValue, RowRecord, RowSpanKeyGetter} from './types';


/**
 * Count how many groups exist based on the given key getter.
 */
function countGroups<R extends RowRecord>(
  rows: R[],
  rowSpanKeyGetter: RowSpanKeyGetter<R>
) {
  let numGroups = 0;
  let prevRow: R | undefined;
  let prevName;
  for (const row of rows) {
    let curName;
    if (prevRow && rowSpanKeyGetter(prevRow) === rowSpanKeyGetter(row)) {
      curName = prevName;
    }
    else {
      curName = rowSpanKeyGetter(row);
      numGroups ++;
    }
    prevRow = row;
    prevName = curName;
  }
  return numGroups;
}

/** A column whose cells can be merged, at position `idx` */
interface RowSpanColumn<R extends RowRecord> {
  name: string;
  rowSpanKeyGetter: RowSpanKeyGetter<R>;
  idx: number;
  allNumRows?: number[];
  subGroups?: RowSpanGroup[];
}

/**
 * Merged cells of a column, starting at row `rowIdxOffset`. Each number of
 * `allNumRows` is the height of a cell.
 */
interface RowSpanGroup {
  colName: string;
  colIdx: number;
  rowIdxOffset: number;
  allNumRows: number[];
  subGroups?: RowSpanGroup[];
}

/**
 * Merge the cells of the first column, then those of the next columns within
 * each of the merged cells
 */
function groupByColumns<R extends RowRecord>(
  rows: R[],
  columns: RowSpanColumn<R>[],
  rowIdxOffset = 0
): RowSpanGroup {
  const {name, rowSpanKeyGetter, idx} = columns.shift()!;
  const groups: R[][] = [];
  let prevRow: R | undefined;
  let prevGroup: R[] | undefined;
  for (const row of rows) {
    let curGroup: R[];
    if (
      prevRow &&
      rowSpanKeyGetter(prevRow) === rowSpanKeyGetter(row)
    ) {
      prevGroup!.push(row);
      curGroup = prevGroup!;
    }
    else {
      curGroup = [row];
      groups.push(curGroup);
    }
    prevRow = row;
    prevGroup = curGroup;
  }
  if (columns.length === 0) {
    return {
      colName: name,
      colIdx: idx,
      rowIdxOffset,
      allNumRows: groups.map(group => group.length)
    };
  }
  else {
    const subGroups: RowSpanGroup[] = [];
    let subGroupRowIdxOffset = rowIdxOffset;
    for (const subRows of groups) {
      subGroups.push(groupByColumns(
        subRows,
        [...columns],
        subGroupRowIdxOffset
      ));
      subGroupRowIdxOffset += subRows.length;
    }
    return {
      colName: name,
      colIdx: idx,
      rowIdxOffset,
      allNumRows: subGroups.map(
        ({allNumRows}) => allNumRows.reduce((acc, numRows) => acc + numRows, 0)
      ),
      subGroups
    };
  }
}

/** Options of {@link useRowSpanMatrix} */
interface UseRowSpanMatrixArgs<R extends RowRecord> {
  columnDefs: Array<{
    name: string;
    rowSpanKey?: string;
    rowSpanKeyGetter?(row: R): CellValue;
    multiCells?: boolean;
  }>;
  data: R[];
}

/**
 * Calculate a rowspan matrix used to merge neighbouring cells.
 *
 * @param columnDefs - Definitions describing each column including rowspan
 *   behavior.
 * @param data - Table row data.
 * @returns Matrix of rowspan values matching the table shape.
 */
export default function useRowSpanMatrix<R extends RowRecord>({
  columnDefs,
  data
}: UseRowSpanMatrixArgs<R>) {
  return React.useMemo<number[][]>(
    () => {
      const matrix = data.map(
        () => new Array<number>(columnDefs.length).fill(1)
      );

      const rowSpanColumns = columnDefs
        .map(({
          name,
          rowSpanKey,
          rowSpanKeyGetter,
          multiCells
        }, idx) => {
          const getter: RowSpanKeyGetter<R> = rowSpanKeyGetter ?? (
            row => nestGet(row, rowSpanKey || name) as CellValue
          );
          return {
            name,
            rowSpanKeyGetter: getter,
            multiCells,
            numGroups: countGroups(data, getter),
            idx
          };
        })
        .filter(({multiCells}) => !multiCells)
        .sort(({numGroups: a}, {numGroups: b}) => a - b);

      if (
        rowSpanColumns.length === 0 ||
        rowSpanColumns.length === columnDefs.length
      ) {
        return matrix;
      }

      let curGroup: RowSpanGroup | null = groupByColumns(data, rowSpanColumns);
      const groupStack: RowSpanGroup[] = [];
      do {
        const subGroups: RowSpanGroup[] | undefined = curGroup!.subGroups;
        if (subGroups && subGroups.length > 0) {
          groupStack.push(curGroup!);
          curGroup = subGroups.shift()!;
        }
        else {
          const {colIdx, rowIdxOffset, allNumRows} = curGroup!;
          let curRowIdx = rowIdxOffset;
          for (const numRows of allNumRows) {
            matrix[curRowIdx][colIdx] = numRows;
            for (let offset = 1; offset < numRows; offset ++) {
              matrix[curRowIdx + offset][colIdx] = 0;
            }
            curRowIdx += numRows;
          }
          if (groupStack.length > 0) {
            curGroup = groupStack.pop()!;
          }
          else {
            curGroup = null;
          }
        }
      } while (curGroup);
      return matrix;
    },
    [columnDefs, data]
  );
}
