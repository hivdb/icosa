import React from 'react';
import FileInput from '@hivdb/ui/file-input';
import Button from '@hivdb/ui/button';
import fetchText from '@hivdb/files/fetch-text';
import readFile from '@hivdb/files/read-file';
import useMounted from '@hivdb/hooks/use-mounted';
import {csvParse, csvStringify} from '@hivdb/csv';
import {makeDownload} from '@hivdb/files/download';

import isCSVFile from './csv-file';
import type {Pattern} from './types';
import style from './style.module.scss';


/** Split a list of mutations such as "M41L+T215Y". */
function splitMutations(mutations: string) {
  return mutations.split(/[,;+ \t]+/g).filter(mut => mut);
}


/** Write the patterns as a CSV file that {@link csvToPatterns} can read. */
function patternsToCSV(patterns: Pattern[]) {
  const header = ['gene', 'drugClass', 'pattern', 'count'];
  return [
    csvStringify(header),
    ...patterns.map(
      ({pattern, ...row}) => csvStringify({
        pattern: pattern.join('+'),
        ...row
      }, {header})
    )
  ].join('\n');
}


/**
 * Read the patterns of a CSV file. The interpreter calls deletions "d" and
 * insertions "i".
 */
function csvToPatterns(csvPatterns: string): Pattern[] {
  return csvParse(csvPatterns)
    .map(
      ({drug_class, ...row}: Record<string, string>) => ({
        ...row,
        gene: row.gene,
        drugClass: drug_class ?? row.drugClass,
        pattern: splitMutations(row.pattern)
          .map(mut => mut.replace('-', 'd').replace('_', 'i')),
        count: Number.parseInt(row.count) || 0
      })
    );
}


/** Props of {@link PatternLoader} */
interface PatternLoaderProps {
  countLimit: number;
  setCountLimit: (countLimit: number) => void;
  patterns: Pattern[];
  onUpload: (files: File[]) => void;
}

/**
 * Element where users replace the patterns and choose how frequent these must
 * be
 */
function PatternLoader({
  countLimit,
  setCountLimit,
  patterns,
  onUpload
}: PatternLoaderProps) {
  const handleCountLimitChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => setCountLimit(
      Number.parseInt(event.currentTarget.value) || 0
    ),
    [setCountLimit]
  );

  const handleDownload = React.useCallback(
    () => {
      const csvPatterns = patternsToCSV(patterns);
      void makeDownload('patterns.csv', 'text/csv', csvPatterns);
    },
    [patterns]
  );

  return (
    <div className={style['asiface-cell-patterns-loader']}>
      <label>
        {patterns.length.toLocaleString('en-US')}
        {' '}patterns were loaded:{' '}
      </label>
      <FileInput
       hideSelected
       btnSize="small"
       name="patterns-input"
       className={style['patterns-input']}
       onChange={onUpload}
       accept=".csv">
        Upload
      </FileInput>
      <Button
       btnSize="small"
       btnStyle="default"
       id="patterns-output"
       name="patterns-output"
       className={style['patterns-output']}
       onClick={handleDownload}>
        Download
      </Button>
      <br />
      <br />
      <label htmlFor="count-limit">
        Only use patterns when # ≥ {' '}
      </label>
      <input
       type="number"
       id="count-limit"
       name="count-limit"
       min={1}
       step={10}
       onChange={handleCountLimitChange}
       value={countLimit} />
      {' '}Therefore, {patterns.filter(
        ({count}) => count < countLimit
      ).length.toLocaleString('en-US')
      } patterns were not used.
    </div>
  );
}


/**
 * Load the patterns that algorithms are compared on.
 *
 * @returns The patterns that are frequent enough, and the element where users
 * replace the patterns and choose the frequency.
 */
export default function usePatternLoader(
  defaultPatternsURL: string
): [Pattern[], React.ReactElement] {
  const isMounted = useMounted();
  const [countLimit, setCountLimit] = React.useState(50);
  const [patterns, setPatterns] = React.useState<Pattern[]>([]);

  React.useEffect(
    () => {
      fetchText(defaultPatternsURL).then(
        payload => {
          if (isMounted()) {
            setPatterns(csvToPatterns(payload));
          }
        },
        (error: Error) => alert(error.message)
      );
    },
    [isMounted, defaultPatternsURL]
  );

  const handleUpload = React.useCallback(
    async ([file]: File[]) => {
      if (!file || !isCSVFile(file)) {
        return;
      }
      try {
        const newPatterns = csvToPatterns(await readFile(file));
        if (isMounted()) {
          setPatterns(newPatterns);
        }
      }
      catch (error) {
        alert(`Unable to open ${file.name}: ${(error as Error).message}`);
      }
    },
    [isMounted]
  );

  return [
    patterns.filter(({count}) => count >= countLimit),
    <PatternLoader
     key="patterns-loader"
     countLimit={countLimit}
     setCountLimit={setCountLimit}
     patterns={patterns}
     onUpload={handleUpload} />
  ];
}
