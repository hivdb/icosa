import React from 'react';
import FileInput from '@hivdb/ui/file-input';
import Button from '@hivdb/ui/button';

import readFile from '@hivdb/files/read-file';
import {makeDownload} from '@hivdb/files/download';
import useMounted from '@hivdb/hooks/use-mounted';

import isCSVFile from '../csv-file';
import {parseRule} from './asi-parser';
import {rulesToCSV, csvToRules} from './rules-csv';
import type {AlgorithmRule} from './types';
import style from './style.module.scss';

export {rulesToCSV, csvToRules};


/** Check the rules. Returns them and their errors. */
function validateRules(
  rules: AlgorithmRule[]
): [AlgorithmRule[], string[]] {
  const allErrors: string[] = [];
  for (const rule of rules) {
    try {
      parseRule(rule.rule);
    }
    catch (error) {
      allErrors.push((error as Error).message);
    }
  }
  return [rules, allErrors];
}


/** Props of {@link RulesEditor} */
interface RulesEditorProps {
  drugClass: string;
  fileNamePrefix: string;
  rules: AlgorithmRule[];
  onChange: (drugClass: string, rules: AlgorithmRule[]) => void;
}

/** Buttons to download and replace the rules of a drug class */
export default function RulesEditor({
  drugClass,
  fileNamePrefix,
  rules,
  onChange
}: RulesEditorProps) {

  const isMounted = useMounted();

  const [sanitizedRules, errors] = React.useMemo(
    () => validateRules(rules),
    [rules]
  );

  const handleUpload = React.useCallback(
    async ([file]: File[]) => {
      if (!file || !isCSVFile(file)) {
        return;
      }
      try {
        const csvRules = await readFile(file);
        if (isMounted()) {
          onChange(drugClass, csvToRules(csvRules));
        }
      }
      catch (error) {
        alert(`Unable to use ${file.name}: ${(error as Error).message}`);
      }
    },
    [onChange, drugClass, isMounted]
  );

  const handleDownload = React.useCallback(
    () => {
      const csvRules = rulesToCSV(sanitizedRules);
      void makeDownload(
        `${fileNamePrefix}-${drugClass}-rules.csv`,
        'text/csv',
        csvRules
      );
    },
    [drugClass, fileNamePrefix, sanitizedRules]
  );

  return (
    <div className={style['rules-editor']}>
      <div className={style['option-row']}>
        <label htmlFor="rules-input">{drugClass} Rules:</label>
        <FileInput
         hideSelected
         btnSize="small"
         name="rules-input"
         className={style['rules-input']}
         onChange={handleUpload}
         accept=".csv">
          Upload
        </FileInput>
        <Button
         btnSize="small"
         btnStyle="default"
         id="rules-output"
         name="rules-output"
         className={style['rules-output']}
         onClick={handleDownload}>
          Download
        </Button>
      </div>
      {errors && errors.length > 0 ?
        <ul className={style['errors']}>
          {errors.map(
            (text, idx) => <li key={idx}>
              {text}
            </li>
          )}
        </ul> : null}
    </div>
  );
}
