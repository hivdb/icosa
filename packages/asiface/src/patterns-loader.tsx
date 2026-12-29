import React from 'react';
import FileInput from '@hivdb/ui/file-input';
import Button from '@hivdb/ui/button';
import readFile from '@hivdb/utils/read-file';
import useMounted from '@hivdb/utils/use-mounted';
import {csvParse, csvStringify} from '@hivdb/utils/csv';
import {makeDownload} from '@hivdb/utils/download';

import type {Pattern} from './types';
import style from './style.module.scss';


function splitMutations(mutations: string) {
  return mutations.split(/[,;+ \t]+/g).filter(mut => mut);
}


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


function csvToPatterns(csvPatterns: string): Pattern[] {
  return csvParse(csvPatterns)
    .map(
      ({drug_class, ...row}: Record<string, string>) => ({
        ...row,
        gene: row.gene,
        drugClass: drug_class ?? row.drugClass,
        pattern: splitMutations(row.pattern)
          .map(mut => mut.replace('-', 'd').replace('_', 'i')),
        count: Number.parseInt(row.count)
      })
    );
}


interface PatternLoaderProps {
  countLimit: number;
  setCountLimit: (countLimit: number) => void;
  patterns: Pattern[];
  onUpload: (files: File[]) => void;
}

function PatternLoader({
  countLimit,
  setCountLimit,
  patterns,
  onUpload
}: PatternLoaderProps) {
  const handleCountLimitChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => setCountLimit(
      Number.parseInt(event.currentTarget.value)
    ),
    [setCountLimit]
  );

  const handleDownload = React.useCallback(
    () => {
      const csvPatterns = patternsToCSV(patterns);
      makeDownload('patterns.csv', 'text/csv', csvPatterns);
    },
    [patterns]
  );

  return (
    <div className={style['asiface-cell-patterns-loader']}>
      <label>
        {patterns.length.toLocaleString('en-US')}
        {' '}pattern were loaded:{' '}
      </label>
      <FileInput
       hideSelected
       btnSize="small"
       name="patterns-input"
       className={style['patterns-input']}
       onChange={onUpload}
       accept="*.csv">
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
      fetch(defaultPatternsURL)
        .then(resp => resp.text()
          .then(payload => isMounted() &&
          setPatterns(csvToPatterns(payload))));
    },
    [isMounted, defaultPatternsURL]
  );

  const handleUpload = React.useCallback(
    async ([file]: File[]) => {
      if (!file || !(/^text\/.+$/.test(file.type))) {
        return;
      }
      const payload = await readFile(file);
      if (isMounted()) {
        setPatterns(csvToPatterns(payload));
      }
    },
    [isMounted]
  );

  return [
    patterns.filter(({count}) => count >= countLimit),
    <PatternLoader
     countLimit={countLimit}
     setCountLimit={setCountLimit}
     patterns={patterns}
     onUpload={handleUpload} />
  ];
}
