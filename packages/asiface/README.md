# @hivdb/asiface

Editor of drug resistance interpretation algorithms in the ASI XML format. It
runs in the browser and compares the scores of two algorithms with the help of
[ASI Interpreter](https://github.com/hivdb/asi_interpreter).

```tsx
import ASIFace from '@hivdb/asiface/asiface';

<ASIFace config={{
  preloads: [{
    family: 'HIVDB',
    version: '9.1',
    date: '2022-06-02',
    url: 'https://example.org/HIVDB_9.1.xml'
  }],
  defaultPatternsURL: 'https://example.org/patterns.csv'
}} />
```

It needs a [found](https://github.com/4Catalyzer/found) router, and a bundler
that handles `*.module.scss` files, see
[@hivdb/ui](https://github.com/hivdb/icosa/tree/main/packages/ui).

## Command line tools

They need Node.js 22.13 or later. Each one explains its options with `--help`.

| Command | What it does |
| --- | --- |
| `extract-comments` | Write the comments of an algorithm to a CSV file |
| `apply-comments` | Replace the comments of an algorithm with a CSV file |
| `extract-rules` | Write the rules of a drug class to a CSV file |
| `apply-rules` | Replace the rules of a drug class with a CSV file |

## Development

- `yarn build-grammar` updates `asi-rules.ts`, the parser of rules, after a
  change of `asi-rules.ne`.
- `node scripts/update-asi-interpreter.mjs <commit>` updates ASI Interpreter,
  which is under the Apache License 2.0.
