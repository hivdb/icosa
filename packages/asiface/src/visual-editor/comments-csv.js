import {csvStringify, csvParse} from 'icosa/utils/csv';


export function commentsToCSV(comments) {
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


export function csvToComments(csvComments) {
  return csvParse(csvComments);
}
