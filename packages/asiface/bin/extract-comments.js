#!/usr/bin/env node

require('./setup-dom');

const fs = require('fs');
const parseArgs = require('./parse-args');
const {commentsFromASI} = require('../dist/visual-editor/asi-parser');
const {commentsToCSV} = require('../dist/visual-editor/comments-csv');

const {inputAsi, commentCsv} = parseArgs([
  {flag: '--input-asi', name: 'inputAsi', required: true,
   desc: 'Path to the input ASI XML file'},
  {flag: '--comment-csv', name: 'commentCsv', required: true,
   desc: 'Path to write the extracted comments CSV file'}
], 'Extract mutation and result comments from an ASI XML file and\n' +
   'write them to a CSV file. The CSV columns are: id, gene,\n' +
   'drugClass, text, sortTag, conditionType, condition, date.');

const asiXml = fs.readFileSync(inputAsi, 'utf-8');
const comments = commentsFromASI(asiXml);
fs.writeFileSync(commentCsv, commentsToCSV(comments) + '\n');
