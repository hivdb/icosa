import React from 'react';

import Markdown from '@hivdb/markdown';
import SIRPcntBar from '../sir-pcnt-bar';
import SimpleTable, {ColumnDef} from '@hivdb/simple-table';

import ConfigContext from '@hivdb/sierra-ui/config-context';

import {
  getRowKey,
  displayFold
} from './funcs';
import type {VpSuscSummaryRow, VpSuscSummaryInput, Mutation, Reference} from './types';
import CellMutations from './cell-mutations';
import CellReferences, {LabelReferences} from './cell-references';
import useToggleDisplay from './toggle-display';
import style from './style.module.scss';

const SIRLevels = [
  'susceptible',
  'partial-resistance',
  'resistant'
];

/** Make a row for each combination of a virus and a vaccine. */
function buildPayload(vaccPlasmaSuscSummary: VpSuscSummaryInput[]): VpSuscSummaryRow[] {
  return vaccPlasmaSuscSummary
    .reduce(
      (acc: VpSuscSummaryRow[], {
        variant,
        mutations,
        itemsByVaccine,
        displayOrder
      }: VpSuscSummaryInput) => [
        ...acc,
        ...itemsByVaccine.map(
          ({
            vaccineName,
            references,
            cumulativeCount: numSamples,
            cumulativeFold: {median: medianFold},
            itemsByResistLevel
          }) => {
            const row: VpSuscSummaryRow = {
              variant,
              mutations,
              vaccineName,
              numRefs: references.length,
              numSamples,
              medianFold,
              references,
              displayOrder,
              levels: {}
            };
            for (const level of SIRLevels) {
              row.levels[level] = 0;
            }
            let total = 0;
            for (const {
              resistanceLevel,
              cumulativeCount
            } of itemsByResistLevel) {
              if (resistanceLevel && SIRLevels.includes(resistanceLevel)) {
                total += cumulativeCount;
                row.levels[resistanceLevel] = cumulativeCount;
              }
            }
            if (total > 0) {
              for (const level of SIRLevels) {
                row.levels[level] = row.levels[level] / total;
              }
            }
            return row;
          }
        )
      ],
      []
      )
      .filter((row: VpSuscSummaryRow) => row.displayOrder !== null);
}

/** Cell with the shares of the levels of susceptibility */
function renderPcntBar(_: number, row: VpSuscSummaryRow) {
  const {
    levels: {
      susceptible: levelS = 0,
      'partial-resistance': levelI = 0,
      resistant: levelR = 0
    }
  } = row;
  return <SIRPcntBar levelPcnts={[
    {level: '1', pcnt: levelS},
    {level: '2', pcnt: levelI},
    {level: '3', pcnt: levelR}
  ]} />;
}

/** Define the columns. */
function useColumnDefs({openRefInNewWindow}: {openRefInNewWindow: boolean}) {
  return React.useMemo(
    () => [
      new ColumnDef<Mutation[], VpSuscSummaryRow>({
        name: 'mutations',
        label: 'Variant',
        render: (mutations, {variant}) => (
          <CellMutations {...{mutations, variant}} />
        ),
          bodyCellStyle: {
            '--desktop-max-width': '14rem'
          } as React.CSSProperties,
        sort: [({mutations}) => [
          mutations.length,
          ...mutations.map(({position, AAs}) => [position, AAs])
        ]]
      }),
      new ColumnDef<string, VpSuscSummaryRow>({
        name: 'vaccineName',
        label: 'Vaccine'
      }),
      new ColumnDef<number, VpSuscSummaryRow>({
        name: 'numRefs',
        label: '# studies',
        multiCells: true
      }),
      new ColumnDef<number, VpSuscSummaryRow>({
        name: 'numSamples',
        label: '# samples',
        multiCells: true
      }),
      new ColumnDef<number, VpSuscSummaryRow>({
        name: 'levels.susceptible',
        label: 'Susceptibility distribution',
        render: renderPcntBar,
        multiCells: true,
        sortable: false
      }),
      new ColumnDef<number | null, VpSuscSummaryRow>({
        name: 'medianFold',
        label: 'Median Fold',
        render: displayFold,
        multiCells: true
      }),
      new ColumnDef<Reference[], VpSuscSummaryRow>({
        name: 'references',
        label: <LabelReferences />,
        render: (refs) => <CellReferences {...{refs, openRefInNewWindow}} />,
        multiCells: true,
        sortable: false
      })
    ],
    [openRefInNewWindow]
  );
}

/** Props of {@link VaccPlasmaSuscSummaryTable} */
interface VaccPlasmaSuscSummaryTableProps {
  rows: VpSuscSummaryRow[];
  openRefInNewWindow?: boolean;
}

  const VaccPlasmaSuscSummaryTable: React.FC<VaccPlasmaSuscSummaryTableProps> = ({rows, openRefInNewWindow = false}) => {
    const normalizedRows = rows.map(row => ({
      ...row,
      displayOrder: row.displayOrder ?? 0
    }));
    const {rows: displayRows, button, expanded} = useToggleDisplay(normalizedRows);
  const columnDefs = useColumnDefs({openRefInNewWindow});

  if (rows.length > 0) {
    return <>
      <SimpleTable
       cacheKey={`${expanded}`}
       compact lastCompact disableCopy
       className={style['susc-summary']}
       getRowKey={getRowKey}
       columnDefs={columnDefs}
       data={displayRows}
       afterTable={button} />
      <p>
        Susceptibility levels:{' '}
        <span className={style['level-label']} data-level="1">
          &lt;5-fold
        </span>{' '}
        <span className={style['level-label']} data-level="2">
          5-to-24-fold
        </span>{' '}
        <span className={style['level-label']} data-level="3">
          ≥25-fold
        </span>{' '}
        <span className={style['level-label']} data-level="na">
          Aggregated data only
        </span>
      </p>
    </>;
  }
  else {
    return <ConfigContext.Consumer>
      {({messages}) => (
        <Markdown escapeHtml={false}>
          {messages['no-vp-susc-result']}
        </Markdown>
      )}
    </ConfigContext.Consumer>;
  }
};

/** Props of {@link VaccPlasmaSuscSummary} */
interface VaccPlasmaSuscSummaryProps {
  vaccPlasmaSuscSummary: {itemsByVariantOrMutations: VpSuscSummaryInput[]};
}

/** Table of the susceptibility to the plasma of vaccinated persons */
function VaccPlasmaSuscSummary({
  vaccPlasmaSuscSummary: {
    itemsByVariantOrMutations
  }
}: VaccPlasmaSuscSummaryProps) {
  itemsByVariantOrMutations = itemsByVariantOrMutations
    .filter(({itemsByVaccine}) => itemsByVaccine.length > 0);
  const payload = buildPayload(itemsByVariantOrMutations);

  return (
    <VaccPlasmaSuscSummaryTable
     rows={payload}
     openRefInNewWindow />
  );
}

export {
  buildPayload,
  useColumnDefs,
  VaccPlasmaSuscSummaryTable
};

export default React.memo(VaccPlasmaSuscSummary);
