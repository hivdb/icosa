#!/usr/bin/env node

require('./setup-dom');

const fs = require('fs');
const parseArgs = require('./parse-args');
const {rulesFromASI} = require('../dist/visual-editor/asi-parser');
const {rulesToCSV} = require('../dist/visual-editor/rules-csv');

const {inputAsi, drugclass, ruleCsv} = parseArgs([
  {flag: '--input-asi', name: 'inputAsi', required: true,
   desc: 'Path to the input ASI XML file'},
  {flag: '--drugclass', name: 'drugclass', required: true,
   desc: 'Drug class name to extract (e.g. NRTI, NNRTI, PI, INSTI)'},
  {flag: '--rule-csv', name: 'ruleCsv', required: true,
   desc: 'Path to write the extracted rules CSV file'}
], 'Extract scoring rules for a specific drug class from an ASI XML\n' +
   'file and write them to a CSV file. The first column is "rule"\n' +
   '(the condition text), followed by one column per drug with the\n' +
   'header "<DrugName> Score" or "<DrugName> Level".');

const asiXml = fs.readFileSync(inputAsi, 'utf-8');
const allDCRules = rulesFromASI(asiXml);
const dcRules = allDCRules.find(dc => dc.drugClass === drugclass);
if (!dcRules) {
  const available = allDCRules.map(dc => dc.drugClass).join(', ');
  console.error(
    `Drug class "${drugclass}" not found. Available: ${available}`
  );
  process.exit(1);
}
fs.writeFileSync(ruleCsv, rulesToCSV(dcRules.rules) + '\n');
