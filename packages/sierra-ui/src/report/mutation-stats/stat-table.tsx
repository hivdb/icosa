import React from 'react';

import type {Match, Router} from 'found';

import config from '../../config';
import type {SitesType} from './types';
import style from './style.module.scss';

/** Props of {@link StatTable} other than the data of the columns. */
interface StatTableOwnProps {
  /** Router used to navigate when cutoff is changed. */
  router: Pick<Router, 'push'>;
  /** Match object describing current location. */
  match: Pick<Match, 'location'>;
  /** Currently selected cutoff value. */
  currentCutoff: number;
  /** Total number of positions considered in statistics. */
  numPositions: number;
}

/** Props of {@link StatTable}, with the counts of each column by its name. */
export type StatTableProps<Column extends string> =
  StatTableOwnProps & Partial<Record<Column, SitesType>>;

/**
 * Render the mutation statistics table summarizing counts at various cutoffs.
 *
 * @param props - {@link StatTableProps} describing table content.
 * @returns A table element displaying mutation statistics.
 */
export default function StatTable<Column extends string>({
  router,
  match,
  currentCutoff,
  numPositions,
  ...data
}: StatTableProps<Column>) {
  const mutationStats = React.useMemo(() => {
    const rows: Array<Record<string, number>> = [];
    let i = 0;
    let breakFlag = false;
    while (i > -1) {
      const row: Record<string, number> = {};
      for (const {name, query} of config.mutStatTableColumns) {
        if (!query) {
          continue;
        }
        const targetData = (data as Partial<Record<string, SitesType>>)[name]?.[i];
        if (!targetData) {
          breakFlag = true;
          break;
        }
        row.cutoff = targetData.percentStart;
        row[name] = targetData.count;
      }
      if (breakFlag) {
        break;
      }
      rows.push(row);
      i++;
    }
    return rows;
  }, [data]);

  const handleCutoffChange = (event: React.MouseEvent<HTMLTableRowElement>) => {
    const newLoc = {...match.location};
    newLoc.query = newLoc.query ? {...newLoc.query} : {};
    newLoc.query.cutoff = String(
      parseFloat(event.currentTarget.dataset.cutoff || '0')
    );
    router.push(newLoc);
  };

  const {mutStatTableColumns: cols} = config;

  return (
    <table className={style['stat-table']}>
      <thead>
        <tr>
          <th>Mutation detection threshold</th>
          {cols.map(({label, type}, idx) =>
            type === 'dividingLine' ? (
              <th key={`th-${idx}`} className={style['dividing-line']} />
            ) : (
              <th key={`th-${idx}`}>{label}</th>
            )
          )}
        </tr>
      </thead>
      <tbody>
        {mutationStats.map((ms, idx) => (
          <tr
            onDoubleClick={handleCutoffChange}
            data-cutoff={(ms.cutoff / 100).toFixed(3)}
            data-current={Math.abs(ms.cutoff - currentCutoff * 100) < 1e-5}
            key={idx}
          >
            <td>{Number(ms.cutoff.toPrecision(1))}%</td>
            {cols.map(({name, type, formatter = c => c}, cidx) =>
              type === 'dividingLine' ? (
                <td key={`td-${idx}-${cidx}`} className={style['dividing-line']} />
              ) : (
                <td key={`td-${idx}-${cidx}`}>{formatter(ms[name], numPositions)}</td>
              )
            )}
          </tr>
        ))}
        <tr className={style.footnote}>
          <td colSpan={8}>
            You can select a different "% cutoff" by double clicking corresponding row.
          </td>
        </tr>
      </tbody>
    </table>
  );
}
