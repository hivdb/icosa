import React from 'react';
import SimpleTable, {ColumnDef} from '@hivdb/simple-table';
import type {TableColumn} from '@hivdb/simple-table/types';
import '@hivdb/styles/griddle-table.scss';

import ReportSection from '../report-section';
import DRCommentByTypes from '../dr-comment-by-types';
import type {DRComments} from '../dr-comment-by-types';

import {subtypeDisplayNames, geneToDrugClass} from './common';
import PrevalenceData from './prevalence-data';
import PrevalenceMutCol from './prevalence-mut-col';
import type {SubtypeStat, PrevalenceRow} from './types';
import style from './style.module.scss';

/**
 * Build column definitions for the prevalence table.
 *
 * @param subtypeStats - Statistics grouped by subtype.
 * @param gene - Current gene name.
 * @returns Array of column definitions.
 */
function useColumnDefs(subtypeStats: SubtypeStat[], gene: string) {
  return React.useMemo(
    () => {
      let colDefs: TableColumn<PrevalenceRow>[] = [
        new ColumnDef<string, PrevalenceRow>({
          name: 'mutation',
          render: (mut, row) => (
            <PrevalenceMutCol mutation={mut} row={row} />
          ),
          sortable: false
        }),
        new ColumnDef<string, PrevalenceRow>({
          name: 'triplet',
          label: 'Codon',
          sortable: false,
          none: ''
        })
      ];

      for (const type of ['Naive', 'Treated']) {
        colDefs = colDefs.concat(subtypeStats.flatMap(
          ({name, stats}) => {
            const stat = stats.find(({gene: {name}}) => name === gene);
            if (!stat) {
              return [];
            }
            const total = stat[`total${type}` as 'totalNaive' | 'totalTreated'];
            const display = subtypeDisplayNames[name] || name;
            return [new ColumnDef<[string, number][], PrevalenceRow>({
              name: `${type.toLowerCase()}${name}`,
              label: (
                <span>
                  {display}<br />
                  <small>N={total}</small>
                </span>
              ),
              render: (percents, row) => (
                <PrevalenceData
                 gene={gene}
                 subtype={name}
                 rxType={type.toLowerCase()}
                 percents={percents}
                 row={row} />
              ),
              sortable: false
            })];
          }
        ));
      }
      return colDefs;
    },
    [subtypeStats, gene]
  );
}

/** Props of {@link GeneMutationPrevalence} */
export interface GeneMutationPrevalenceProps {
  gene: string;
  subtypeStats: SubtypeStat[];
  /** Comments grouped by mutation type */
  mutationComments: DRComments;
  data: PrevalenceRow[];
}

/**
 * Render mutation prevalence table for a gene. A click on a mutation shows or
 * hides the rows with the other mutations at its position.
 *
 * @returns Report section with prevalence table and comments.
 */
export default function GeneMutationPrevalence({
  gene,
  subtypeStats,
  mutationComments,
  data
}: GeneMutationPrevalenceProps) {
  const [expandedIds, setExpandedIds] =
    React.useState<ReadonlySet<number | undefined>>(new Set());

  const colDefs = useColumnDefs(subtypeStats, gene);

  const displayData = React.useMemo(
    () => data.flatMap(row => expandedIds.has(row.rowId) ?
      [{...row, showChildren: true}, ...row.children ?? []] : [row]
    ),
    [data, expandedIds]
  );

  const handleRowClick = React.useCallback(
    ({rowId, children}: PrevalenceRow) => {
      if (children) {
        setExpandedIds(prevIds => {
          const ids = new Set(prevIds);
          if (!ids.delete(rowId)) {
            ids.add(rowId);
          }
          return ids;
        });
      }
    },
    []
  );

  const drugClass = geneToDrugClass[gene];

  return (
    <ReportSection
     title={`Mutation percentage according to subtype and ${drugClass} treatment`}
     className={style['gene-mutation-prevalence']}
     data-drug-class={drugClass}>
      <SimpleTable
       disableCopy
       className={style['gene-mutation-prevalence-table']}
       columnDefs={colDefs}
       data={displayData}
       onRowClick={handleRowClick} />
      <DRCommentByTypes
       {...mutationComments} />
    </ReportSection>
  );
}
