#!/usr/bin/env node

require('./setup-dom');

const fs = require('fs');
const parseArgs = require('./parse-args');
const {updateASIRules} = require('../dist/visual-editor/asi-parser');
const {csvToRules} = require('../dist/visual-editor/rules-csv');

const {drugclass, ruleCsv, inputAsi, outputAsi} = parseArgs([
  {flag: '--drugclass', name: 'drugclass', required: true,
   desc: 'Drug class name to update (e.g. NRTI, NNRTI, PI, INSTI)'},
  {flag: '--rule-csv', name: 'ruleCsv', required: true,
   desc: 'Path to the rules CSV file to apply'},
  {flag: '--input-asi', name: 'inputAsi', required: true,
   desc: 'Path to the input ASI XML file'},
  {flag: '--output-asi', name: 'outputAsi', required: true,
   desc: 'Path to write the modified ASI XML file'}
], 'Apply scoring rules from a CSV file to a specific drug class in\n' +
   'an ASI XML file. The CSV must have a "rule" column for the\n' +
   'condition text and one column per drug ("<DrugName> Score" or\n' +
   '"<DrugName> Level"). Existing rules for matching drugs are\n' +
   'replaced; drugs in the same drug class not present in the CSV\n' +
   'are removed from the ASI.');

const csvText = fs.readFileSync(ruleCsv, 'utf-8');
const asiXml = fs.readFileSync(inputAsi, 'utf-8');
const rules = csvToRules(csvText);
const newXml = updateASIRules(asiXml, drugclass, rules);
fs.writeFileSync(outputAsi, newXml + '\n');
