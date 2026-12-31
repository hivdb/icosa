import React from 'react';
import {Tab, Tabs, TabList, TabPanel} from 'react-tabs';

import CheckboxInput from '@hivdb/ui/checkbox-input';
import RadioInput from '@hivdb/ui/radio-input';
import SimpleTable, {ColumnDef} from '@hivdb/simple-table';
import type {TableColumn} from '@hivdb/simple-table/types';

import type {DrugComparison, PatternComparison} from './compare-asis';
import style from './style.module.scss';


/** Shows "NA" in place of null */
function NA({children}: {children: React.ReactNode}) {
  return <>
    {children === null ? 'NA' : children}
  </>;
}


/** The old and the new score of a drug */
function DrugScoreCell({drug}: {drug: DrugComparison}) {
  const {oldScore, newScore, scoreChanged} = drug;
  return scoreChanged ?
    <strong>
      <NA>{oldScore}</NA> {'=>'} <NA>{newScore}</NA>
    </strong> : <span className={style.gray}>
      <NA>{newScore}</NA>
    </span>;
}


/** The old and the new interpretation of a drug */
function DrugSIRCell({drug}: {drug: DrugComparison}) {
  const {oldSIR, newSIR, sirChanged} = drug;
  return sirChanged ?
    <strong>
      <NA>{oldSIR}</NA> {'=>'} <NA>{newSIR}</NA>
    </strong> : <span className={style.gray}>
      <NA>{newSIR}</NA>
    </span>;
}


/** The old and the new level of a drug */
function DrugLevelCell({drug}: {drug: DrugComparison}) {
  const {oldLevel, newLevel, levelChanged} = drug;
  return levelChanged ?
    <strong>
      <NA>{oldLevel}</NA> {'=>'} <NA>{newLevel}</NA>
    </strong> : <span className={style.gray}>
      <NA>{newLevel}</NA>
    </span>;
}


/** Pattern and count, and the results by name of the drug */
type Row = Record<string, string | number | DrugComparison>;

/** What is compared */
type ComparedValue = 'score' | 'SIR' | 'level';

/** Props of {@link ASIComparison} */
interface ASIComparisonProps {
  /** Has to change with the results */
  cacheKey: string;
  comparisonResults: PatternComparison[];
}

/** Table of the patterns with their old and new results */
export default function ASIComparison({
  cacheKey,
  comparisonResults
}: ASIComparisonProps) {

  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [onlyDiffs, toggleOnlyDiffs] = React.useReducer(f => !f, true);
  const [cmpCol, setCmpCol] = React.useState<ComparedValue>('score');

  const colDefsByDrugClass = React.useMemo(
    () => {
      const colDefsByDrugClass: Record<
        string,
        Record<string, TableColumn<Row>>
      > = {};
      for (const {genes} of comparisonResults) {
        for (const {drugClasses} of genes) {
          for (const {drugClassName, drugs} of drugClasses) {
            if (!(drugClassName in colDefsByDrugClass)) {
              colDefsByDrugClass[drugClassName] = {
                $pattern: new ColumnDef<string, Row>({name: 'pattern', label: 'Pattern'}),
                $count: new ColumnDef<number, Row>({name: 'count', label: '#'})
              };
            }
            const colDefMap = colDefsByDrugClass[drugClassName];
            for (const {drugName} of drugs) {
              if (!(`$${drugName}` in colDefMap)) {
                colDefMap[`$${drugName}`] = new ColumnDef<DrugComparison, Row>({
                  name: drugName,
                  label: drugName,
                  ...(
                    cmpCol === 'score' ? {
                      render: (drug: DrugComparison) => <DrugScoreCell drug={drug} />
                    } : cmpCol === 'SIR' ? {
                      render: (drug: DrugComparison) => <DrugSIRCell drug={drug} />
                    } : {
                      render: (drug: DrugComparison) => <DrugLevelCell drug={drug} />
                    }
                  ),
                  sortable: false
                });
              }
            }
          }
        }
      }
      return Object.fromEntries(
        Object.entries(colDefsByDrugClass).map(
          ([dcName, colDefMap]) => [dcName, Object.values(colDefMap)]
        )
      );
    },
    [comparisonResults, cmpCol]
  );

  const dataByDrugClass = React.useMemo(
    () => {
      const dataByDrugClass: Record<string, Row[]> = {};
      for (const {pattern, count, genes} of comparisonResults) {
        for (const {drugClasses} of genes) {
          for (const {drugClassName, drugs} of drugClasses) {
            if (!(drugClassName in dataByDrugClass)) {
              dataByDrugClass[drugClassName] = [];
            }
            const rows = dataByDrugClass[drugClassName];
            const row: Row = {pattern: pattern.join(' + '), count};
            let everChanged = false;
            for (const dr of drugs) {
              row[dr.drugName] = dr;
              if (cmpCol === 'score' && dr.scoreChanged) {
                everChanged = true;
              }
              else if (cmpCol === 'SIR' && dr.sirChanged) {
                everChanged = true;
              }
              else if (cmpCol === 'level' && dr.levelChanged) {
                everChanged = true;
              }
            }
            if (everChanged || !onlyDiffs) {
              rows.push(row);
            }
          }
        }
      }
      return dataByDrugClass;
    },
    [comparisonResults, cmpCol, onlyDiffs]
  );

  return <div className={style['asi-comparison']}>
    <p>
      <CheckboxInput
       id="only-changes-toggler"
       name="only-changes-toggler"
       onChange={toggleOnlyDiffs}
       checked={onlyDiffs}>
        Shows only patterns with changed results
      </CheckboxInput>
    </p>
    <p>
      <label>Compare: </label>
      <RadioInput
       id="cmp-col-score"
       name="cmp-col"
       value="score"
       onChange={() => setCmpCol('score')}
       checked={cmpCol === 'score'}>
        score
      </RadioInput>
      <RadioInput
       id="cmp-col-sir"
       name="cmp-col"
       value="SIR"
       onChange={() => setCmpCol('SIR')}
       checked={cmpCol === 'SIR'}>
        SIR
      </RadioInput>
      <RadioInput
       id="cmp-col-level"
       name="cmp-col"
       value="level"
       onChange={() => setCmpCol('level')}
       checked={cmpCol === 'level'}>
        level
      </RadioInput>
    </p>
    <Tabs
     onSelect={setSelectedIndex}
     selectedIndex={selectedIndex}>
      <TabList>
        {Object.keys(dataByDrugClass).map(
          dcName => <Tab key={dcName}>{dcName}</Tab>
        )}
      </TabList>
      {Object.entries(dataByDrugClass).map(
        ([dcName, data]) => <TabPanel key={dcName}>
          {data.length === 0 ?
            <em>
              No {onlyDiffs ?
              'changes were found for this drug class' :
              'patterns were available for this drug class'}
            </em> :
            <SimpleTable
             noHeaderOverlapping
             key={`${dcName}-${onlyDiffs}-${cacheKey}`}
             cacheKey={`${dcName}-${cacheKey}`}
             columnDefs={colDefsByDrugClass[dcName]}
             data={data} />}
        </TabPanel>
      )}
    </Tabs>
  </div>;
}
