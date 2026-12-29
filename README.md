# icosa
The common library used by the websites ([hivdb.stanford.edu](https://hivdb.stanford.edu) and [covdb.stanford.edu](https://covdb.stanford.edu)) created by HIVDB team. This library uses React to create views and components.

## Packages

| Package | Content |
| --- | --- |
| [`@hivdb/utils`](packages/utils) | Hooks and helpers without a user interface |
| [`@hivdb/ui`](packages/ui) | Shared components and Sass styles |
| [`@hivdb/viewers`](packages/viewers) | Protein structure, mutation annotation and genome viewers |
| [`@hivdb/sierra-ui`](packages/sierra-ui) | Input forms and reports of the sequence analysis programs |
| [`@hivdb/asiface`](packages/asiface) | Editor of drug resistance algorithms in the ASI XML format, with command line tools |

Each package only imports from those above it. The path of a file in `src` is
its import path: `packages/ui/src/button/index.tsx` is `@hivdb/ui/button`.

[`apps/demo`](apps/demo) shows all of them for development.

## Views and Components

### HIV Analysis Program

The HIVdb/HIVseq/HIValg programs share the same code base [`packages/sierra-ui/src/views/hiv`](https://github.com/hivdb/icosa/tree/main/packages/sierra-ui/src/views/hiv). Config JSON files are hosted on [cms.hivdb.org](https://cms.hivdb.org) for the different programs. Here are the source YAML files:

- HIVdb: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivpol.yml
- HIVdb-capsid: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivca.yml
- HIVdb-HIV2: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hiv2.yml
- HIVseq: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivseq.yml
- HIValg: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivalg.yml

These YAML files need to be built into JSON format by `make build` command of `hivdb/hivdb-cms` repo before deployed to [cms.hivdb.org](https://cms.hivdb.org).

### SARS-CoV-2 Analysis Program

The [`packages/sierra-ui/src/views/sars2`](https://github.com/hivdb/icosa/tree/main/packages/sierra-ui/src/views/sars2) is the code base for the SARS-CoV-2 analysis program. It shares core components with HIV Analysis Program but has individual views and configurations for obivious reasons. The config JSON file is also hosted on [cms.hivdb.org](https://cms.hivdb.org). Here is the source YAML file:

- https://github.com/hivdb/chiro-cms/blob/main/pages/sierra-sars2.yml

Like HIV Analysis Program, this YAML file also need to be built into JSON format by `make build` command of `hivdb/chiro-cms` repo.

### Markdown renderer

The [`packages/ui/src/markdown`](https://github.com/hivdb/icosa/tree/main/packages/ui/src/markdown) component wraps and extends [`react-markdown`](https://github.com/remarkjs/react-markdown) for rendering Markdowns from cms.hivdb.org. It is the core component of the `/page/` prefixed pages on hivdb and covdb websites.

### Genome map

The [`packages/ui/src/genome-map`](https://github.com/hivdb/icosa/tree/main/packages/ui/src/genome-map) component plots a genome map and mutations according to input definitions. It is the core component of [the SARS-CoV-2 variants](https://covdb.stanford.edu/variants/) page.

### Simple table

The [`packages/ui/src/simple-table`](https://github.com/hivdb/icosa/tree/main/packages/ui/src/simple-table) component renders a sortable table using input column definitions and table data. Many tables hosted on hivdb and covdb websites depends on this component.

## Development

Icosa requires the Node.js version of `.nvmrc` and Yarn 4, which comes with
Node's `corepack enable`:

```bash
yarn install
yarn dev
```

This starts the demo app on http://localhost:3009. It requires [Sierra-HIV](https://github.com/hivdb/sierra)/[Sierra-SARS2](https://github.com/hivdb/sierra-sars2) running as the backends for running/developing the HIV/SARS-CoV-2 Sequence Analysis Programs.

The demo app and the tests use the source of the packages, so nothing has to
be built. `yarn typecheck` checks the types. `yarn build` builds what gets
published into `packages/*/dist` and updates the `exports` in each
`package.json`; commit those.

## Testing & Coverage

Unit tests are described here, tests in a real browser in [`e2e`](e2e).

Run tests with Vitest:

```bash
yarn test
```

Generate coverage reports (text summary + lcov) using V8:

```bash
yarn coverage
```

Generate an HTML coverage report:

```bash
yarn coverage:html
```

Optionally enforce minimum coverage thresholds:

```bash
yarn coverage:check
```
