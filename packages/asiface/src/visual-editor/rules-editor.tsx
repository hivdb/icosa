import React from 'react';
import FileInput from '@hivdb/ui/file-input';
import Button from '@hivdb/ui/button';

import readFile from '@hivdb/utils/read-file';
import {makeDownload} from '@hivdb/utils/download';
import useMounted from '@hivdb/utils/use-mounted';

import {parseRule} from './asi-parser';
import {rulesToCSV, csvToRules} from './rules-csv';
import type {AlgorithmRule} from './types';
import style from './style.module.scss';

export {rulesToCSV, csvToRules};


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


interface RulesEditorProps {
  drugClass: string;
  fileNamePrefix: string;
  rules: AlgorithmRule[];
  onChange: (drugClass: string, rules: AlgorithmRule[]) => void;
}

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
      if (!file || !(/^text\/.+$/.test(file.type))) {
        return;
      }
      const csvRules = await readFile(file);
      if (isMounted()) {
        onChange(drugClass, csvToRules(csvRules));
      }
    },
    [onChange, drugClass, isMounted]
  );

  const handleDownload = React.useCallback(
    () => {
      const csvRules = rulesToCSV(sanitizedRules);
      makeDownload(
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
         accept="*.csv">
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
