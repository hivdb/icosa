import React from 'react';
import FileInput from '@hivdb/ui/file-input';
import Button from '@hivdb/ui/button';

import readFile from '@hivdb/files/read-file';
import {makeDownload} from '@hivdb/files/download';
import useMounted from '@hivdb/hooks/use-mounted';

import isCSVFile from '../csv-file';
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


/**
 * Check the comments, and complete them: a comment without an ID gets one, and
 * dates get the same format.
 *
 * @returns The completed comments and the errors in the original ones
 */
function validateComments(
  origComments: AlgorithmComment[]
): [AlgorithmComment[], string[]] {
  const comments = origComments.map(comment => ({...comment}));
  const allErrors: string[] = [];
  const uniqCmtIds = new Map<string, number>();
  for (const [rowId, comment] of comments.entries()) {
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
    const sameIdRow = uniqCmtIds.get(comment.id);
    if (sameIdRow === undefined) {
      uniqCmtIds.set(comment.id, rowId);
    }
    else {
      errors.push(
        `duplicated comment ID '${comment.id}' already used at row ${
          sameIdRow + 2
        }`
      );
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


/** Props of {@link CommentsEditor} */
interface CommentsEditorProps {
  fileNamePrefix: string;
  comments: AlgorithmComment[];
  onChange: (comments: AlgorithmComment[]) => void;
}

/** Buttons to download and replace the comments, and the errors in them */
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
      if (!file || !isCSVFile(file)) {
        return;
      }
      try {
        const csvComments = await readFile(file);
        if (isMounted()) {
          onChange(csvToComments(csvComments));
        }
      }
      catch (error) {
        alert(`Unable to use ${file.name}: ${(error as Error).message}`);
      }
    },
    [onChange, isMounted]
  );

  const handleDownload = React.useCallback(
    () => {
      const csvComments = commentsToCSV(sanitizedComments);
      void makeDownload(`${fileNamePrefix}-comments.csv`, 'text/csv', csvComments);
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
         accept=".csv">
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
