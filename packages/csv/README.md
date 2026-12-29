# @hivdb/csv

Reads and writes CSV and TSV tables, used by the
[HIVDB](https://hivdb.stanford.edu) websites. Cells
that a spreadsheet program would run as a formula are made harmless.

```ts
import {csvParse, csvStringify, tsvStringify} from '@hivdb/csv';
```
