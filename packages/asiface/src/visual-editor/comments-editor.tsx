import React from 'react';
import FileInput from '@hivdb/ui/file-input';
import Button from '@hivdb/ui/button';

import readFile from '@hivdb/utils/read-file';
import {makeDownload} from '@hivdb/utils/download';
import useMounted from '@hivdb/utils/use-mounted';

import {commentsToCSV, csvToComments} from './comments-csv';
import type {AlgorithmComment} from './types';
import style from './style.module.scss';

export {commentsToCSV, csvToComments};


/** Turn the dates of Excel (1/31/22) into 2022-01-31 */
export function normDate(date: string) {
  const match = /^([1-9]|10|11|12)\/([12]?[1-9]|[123]0|31)\/(\d\d)$/.exec(date);
  if (match) {
    const [, month, day, year] = match;
    const century = Math.floor(new Date().getFullYear() / 100) * 100;
    return [
      century + Number.parseInt(year),
      month.padStart(2, '0'),
      day.padStart(2, '0')
    ].join('-');
  }
  return date;
}


function validateComments(
  comments: AlgorithmComment[]
): [AlgorithmComment[], string[]] {
  const allErrors: string[] = [];
  const uniqCmtIds: Record<string, number> = {};
  for (let rowId = 0; rowId < comments.length; rowId ++) {
    const comment = comments[rowId];
    const errors = [];

    /* gene */
    if (!comment.gene) {
      errors.push(`column 'gene' is empty`);
    }

    /* condition */
    if (!comment.condition) {
      errors.push(`column 'condition' is empty`);
    }

    /* comment ID */
    if (!comment.id) {
      comment.id = `${comment.gene}${comment.condition}`;
    }
    if (comment.id in uniqCmtIds) {
      errors.push(`duplicated comment ID '${
        comment.id
      }' already used at row ${uniqCmtIds[comment.id] + 2 }`);
    }
    else {
      uniqCmtIds[comment.id] = rowId;
    }

    /* text */
    if (!comment.text) {
      errors.push(`column 'text' is empty`);
    }

    /* conditionType */
    if (!comment.conditionType) {
      errors.push(`column 'conditionType' is empty`);
    }
    else if (!(['MUTATION', 'DRUGLEVEL'].includes(comment.conditionType))) {
      errors.push(
        `column 'conditionType' can only be 'MUTATION' or 'DRUGLEVEL'`
      );
    }

    /* date */
    if (!comment.date) {
      errors.push(`column 'date' is empty`);
    }
    comment.date = normDate(comment.date ?? '');
    if (errors.length > 0) {
      allErrors.push(`Row ${rowId + 2}: ${errors.join('; ')}`);
    }
  }
  return [comments, allErrors];
}


interface CommentsEditorProps {
  fileNamePrefix: string;
  comments: AlgorithmComment[];
  onChange: (comments: AlgorithmComment[]) => void;
}

export default function CommentsEditor({
  fileNamePrefix,
  comments,
  onChange
}: CommentsEditorProps) {

  const isMounted = useMounted();

  const [sanitizedComments, errors] = React.useMemo(
    () => validateComments(comments),
    [comments]
  );

  const handleUpload = React.useCallback(
    async ([file]: File[]) => {
      if (!file || !(/^text\/.+$/.test(file.type))) {
        return;
      }
      const csvComments = await readFile(file);
      if (isMounted()) {
        onChange(csvToComments(csvComments));
      }
    },
    [onChange, isMounted]
  );

  const handleDownload = React.useCallback(
    () => {
      const csvComments = commentsToCSV(sanitizedComments);
      makeDownload(`${fileNamePrefix}-comments.csv`, 'text/csv', csvComments);
    },
    [fileNamePrefix, sanitizedComments]
  );

  return (
    <div className={style['comments-editor']}>
      <div className={style['option-row']}>
        <label htmlFor="comments-input">Comments CSV:</label>
        <FileInput
         hideSelected
         btnSize="small"
         name="comments-input"
         className={style['comments-input']}
         onChange={handleUpload}
         accept="*.csv">
          Upload
        </FileInput>
        <Button
         btnSize="small"
         btnStyle="default"
         id="comments-output"
         name="comments-output"
         className={style['comments-output']}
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
