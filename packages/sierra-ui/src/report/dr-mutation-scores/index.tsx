import React from 'react';

import {H3} from '@hivdb/ui/heading-tags';
import {parseMutation} from '@hivdb/bio/mutation';
import SimpleTable, {ColumnDef} from '@hivdb/simple-table';
import type {TableColumn} from '@hivdb/simple-table/types';

import ReportSection from '../report-section';
import parentStyle from '../style.module.scss';

import style from './style.module.scss';

/** The scores of a rule, by the names of the drugs */
type ScoreRow = Record<string, string | number | null>;

/** What a rule adds to the score of a drug */
interface PartialScore {
  mutations: {text: string}[];
  score: number | null;
}

/** The score of a drug and what it is made of */
interface DrugScore {
  drug: {name: string; displayAbbr: string};
  score: number;
  partialScores: PartialScore[];
  drugClass?: {name: string};
}

/** A class of drugs, such as NRTI */
interface DrugClass {
  name: string;
  fullName: string;
}

/**
 * Convert drug score data into a table-friendly structure: a row for each rule
 * and, if there are several, a row with the totals.
 */
function scoresToTableData(scores: DrugScore[]): ScoreRow[] {
  if (scores.length === 0) {
    return [];
  }
  const map = new Map<string, ScoreRow>();
  for (const {drug, partialScores} of scores) {
    for (const mutScore of partialScores) {
      const rule = mutScore.mutations.map(({text}) => text).join(' + ');
      if (!map.has(rule)) {
        // set default values
        map.set(
          rule,
          scores.reduce((row, drugScore2) => {
            row[drugScore2.drug.name] = 0;
            return row;
          }, {rule} as ScoreRow)
        );
      }
      const row = map.get(rule)!;
      row[drug.name] = mutScore.score;
    }
  }
  if (map.size < 2) {
    return [...map.values()];
  }
  const totalRow: ScoreRow = {rule: 'Total'};
  for (const {drug: {name}, score} of scores) {
    totalRow[name] = score;
  }
  return [...map.values(), totalRow];
}

/** Props of {@link DRClassMutScores} */
interface DRClassMutScoresProps {
  drugClass: DrugClass;
  scores: DrugScore[];
  disabledDrugs?: string[];
}

/**
 * Render mutation scores for a specific drug class.
 */
function DRClassMutScores({drugClass, scores, disabledDrugs = []}: DRClassMutScoresProps) {
  const disabledDrugSet = React.useMemo(() => new Set(disabledDrugs), [disabledDrugs]);

  const colDefs = React.useMemo<TableColumn<ScoreRow>[]>(
    () => [
      new ColumnDef<string, ScoreRow>({
        name: 'rule',
        render: rule => {
          const [pos] = parseMutation(rule);
          return rule === 'Total' ? (
            <span>{rule}</span>
          ) : (
            <a
              className={parentStyle['link-style']}
              href={`/cgi-bin/Marvel.cgi?pos=${pos}&class=${drugClass.name}`}
            >
              {rule}
            </a>
          );
        },
        sortable: false
      }),
      ...scores
        .filter(({drug}) => !disabledDrugSet.has(drug.name))
        .map(({drug}) => new ColumnDef<number, ScoreRow>({
          name: drug.name,
          label: drug.displayAbbr
        }))
    ],
    [disabledDrugSet, drugClass.name, scores]
  );

  const data = React.useMemo(() => scoresToTableData(scores), [scores]);

  return (
    <>
      {data.length > 0 ? (
        <>
          <H3
            disableAnchor
            data-with-table
            className={style['dr-mutation-scores-table-header']}
          >
            Drug resistance mutation scores of {drugClass.name}:
          </H3>
          <SimpleTable
            compact
            lastCompact
            className={style['dr-mutation-scores-table']}
            columnDefs={colDefs}
            data={data}
            cacheKey={drugClass.name}
            key={drugClass.name}
          />
        </>
      ) : (
        <H3 disableAnchor className={style['dr-mutation-scores-table-header']}>
          No drug resistance mutations were found for {drugClass.name}.
        </H3>
      )}
    </>
  );
}

/** Props of {@link DRMutationScores} */
interface DRMutationScoresProps {
  geneDR: {
    algorithm: {family: string; version: string; publishDate: string};
    gene: {name: string; drugClasses: DrugClass[]};
    drugScores: DrugScore[];
  };
  disabledDrugs?: string[];
}

/**
 * Display drug resistance mutation scores for each drug class of a gene.
 */
export default function DRMutationScores({geneDR, disabledDrugs = []}: DRMutationScoresProps) {
  const {algorithm, gene} = geneDR;
  return (
    <ReportSection
      title={`Mutation scoring: ${gene.name}`}
      titleAnnotation={
        <>
          {algorithm.family} {algorithm.version} ({algorithm.publishDate})
        </>
      }
    >
      {geneDR.gene.drugClasses.map((drugClass, idx) => (
        <DRClassMutScores
          key={idx}
          {...{drugClass, disabledDrugs}}
          scores={geneDR.drugScores.filter(
            ds => ds.drugClass && ds.drugClass.name === drugClass.name
          )}
        />
      ))}
    </ReportSection>
  );
}
