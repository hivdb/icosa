import type {AlgorithmRule} from './types';
import {csvStringify, csvParse} from '@hivdb/csv';


/** Write the rules as a CSV file that {@link csvToRules} can read. */
export function rulesToCSV(rules: AlgorithmRule[]) {
  const headerMap: Record<string, boolean> = {rule: true};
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


/** Read the rules of a CSV file. */
export function csvToRules(csvRules: string): AlgorithmRule[] {
  return csvParse<'rule'>(csvRules);
}
