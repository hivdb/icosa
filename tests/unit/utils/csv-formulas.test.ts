import {
  csvEscape, csvParse, csvStringify, tsvStringify
} from '../../../src/utils/csv';
import {dumpCSV, dumpTSV} from '../../../src/utils/sheet-utils';

const FORMULAS = ['=1+1', '+1+1', '-1+1', '@A1', ' =1+1', '\t=1+1', '\uff1d1+1'];

test.each(FORMULAS)('formula-like text %j is exported as text', value => {
  expect(csvStringify([value])).toMatch(/^"?'/);
  expect(csvStringify({a: value}, {header: ['a']})).toMatch(/^"?'/);
  expect(tsvStringify([value])).toMatch(/^"?'/);
  expect(tsvStringify({a: value}, {header: ['a']})).toMatch(/^"?'/);
  expect(dumpCSV([[value]])).toMatch(/^"?'/);
  expect(dumpTSV([[value]])).toMatch(/^"?'/);
});

test.each([
  '-', '---', '-AG', '-1', '+0.5', '-1.5e-3', '-12.5%', 'K65R', 'a=b', "5'LTR"
])('ordinary value %j is unchanged', value => {
  expect(csvEscape(value)).toBe(value);
});

test('cell content cannot start a new cell or row', () => {
  expect(csvEscape('a"b"\n=1')).toBe('"a""b""\n=1"');
  expect(csvEscape('a;=1')).toBe('"a;=1"');
  expect(tsvStringify(['a\t=1', 'b'])).toBe('"a\t=1"\tb');
  expect(dumpCSV([['a"b",=1', 2, undefined, null]])).toBe('"a""b"",=1",2,,');
  expect(dumpTSV([['K65R, M184V']])).toBe('K65R, M184V');
});

test('exported CSV is imported unchanged', () => {
  const row = [...FORMULAS, "'=1", "''=1", "'x", "'-1", '-AG', 'say "a, b"'];
  expect(csvParse(csvStringify(row), false)).toEqual([row]);
});
