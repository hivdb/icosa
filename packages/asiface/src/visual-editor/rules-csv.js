import {csvStringify, csvParse} from 'icosa/utils/csv';


export function rulesToCSV(rules) {
  const headerMap = {'rule': true};
  for (const rule of rules) {
    for (const col of Object.keys(rule)) {
      headerMap[col] = true;
    }
  }
  const header = Object.keys(headerMap);
  return [
    csvStringify(header),
    ...rules.map(
      rule => csvStringify(rule, {header})
    )
  ].join('\n');
}


export function csvToRules(csvRules) {
  return csvParse(csvRules);
}
