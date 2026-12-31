# @hivdb/sierra-ui

Input forms and reports of the [HIVDB](https://hivdb.stanford.edu) sequence
analysis programs, and the components that send the queries to
[Sierra](https://github.com/hivdb/sierra), the GraphQL service of HIVDB.

```tsx
import MutationsInput from '@hivdb/sierra-ui/mutations-input';
```

## Cells of the downloaded tables

| Cell | Meaning |
| --- | --- |
| `NA` | There is no value, such as for a gene which the sequence does not cover |
| `None`, `0` | The sequence covers the gene, but it has no such mutations |

A report returns `null` or `undefined` for `NA`, an empty list for `None` and the
number 0 for `0` (`src/tabular-report`). Never write `0` or `None` for a gene which
is not covered.

## Programs

The complete programs are in
[@hivdb/sierra-views](https://github.com/hivdb/icosa/tree/main/packages/sierra-views).

Your bundler has to handle `*.module.scss` files, see
[@hivdb/ui](https://github.com/hivdb/icosa/tree/main/packages/ui).
