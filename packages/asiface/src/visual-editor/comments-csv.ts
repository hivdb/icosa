import type {AlgorithmComment} from './types';
import {csvStringify, csvParse} from '@hivdb/utils/csv';


export function commentsToCSV(comments: AlgorithmComment[]) {
  const header = [
    'id',
    'gene',
    'drugClass',
    'text',
    'sortTag',
    'conditionType',
    'condition',
    'date'
  ];
  return [
    csvStringify(header),
    ...comments.map(
      comment => csvStringify(comment, {header})
    )
  ].join('\n');
}


export function csvToComments(csvComments: string): AlgorithmComment[] {
  return csvParse(csvComments);
}
