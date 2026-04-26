#!/usr/bin/env node

require('./setup-dom');

const fs = require('fs');
const parseArgs = require('./parse-args');
const {updateASIComments} = require('../dist/visual-editor/asi-parser');
const {csvToComments} = require('../dist/visual-editor/comments-csv');

const {commentCsv, inputAsi, outputAsi} = parseArgs([
  {flag: '--comment-csv', name: 'commentCsv', required: true,
   desc: 'Path to the comments CSV file to apply'},
  {flag: '--input-asi', name: 'inputAsi', required: true,
   desc: 'Path to the input ASI XML file'},
  {flag: '--output-asi', name: 'outputAsi', required: true,
   desc: 'Path to write the modified ASI XML file'}
], 'Apply comments from a CSV file to an ASI XML file. The CSV\n' +
   'must have the columns: id, gene, drugClass, text, sortTag,\n' +
   'conditionType, condition, date. The existing comment definitions,\n' +
   'mutation comments, and result comments in the ASI are replaced\n' +
   'with the contents of the CSV.');

const csvText = fs.readFileSync(commentCsv, 'utf-8');
const asiXml = fs.readFileSync(inputAsi, 'utf-8');
const comments = csvToComments(csvText);
const newXml = updateASIComments(asiXml, comments);
fs.writeFileSync(outputAsi, newXml + '\n');
