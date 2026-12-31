# icosa
The common library used by the websites ([hivdb.stanford.edu](https://hivdb.stanford.edu) and [covdb.stanford.edu](https://covdb.stanford.edu)) created by HIVDB team. This library uses React to create views and components.

## Packages

| Package | Content |
| --- | --- |
| [`@hivdb/csv`](packages/csv) | Read and write CSV and TSV |
| [`@hivdb/sheet`](packages/sheet) | Write Excel files |
| [`@hivdb/colors`](packages/colors) | Color palettes |
| [`@hivdb/styles`](packages/styles) | Sass variables, mixins and global styles |
| [`@hivdb/cms`](packages/cms) | Load pages and files from the CMS of the websites |
| [`@hivdb/hooks`](packages/hooks) | React hooks for saved settings and large data |
| [`@hivdb/sqlite`](packages/sqlite) | React hook that queries an SQLite database |
| [`@hivdb/bio`](packages/bio) | FASTA, sequence reads, codons and mutations |
| [`@hivdb/files`](packages/files) | Read selected files, offer downloads |
| [`@hivdb/ui`](packages/ui) | Shared components |
| [`@hivdb/forms`](packages/forms) | Form fields with labels and messages |
| [`@hivdb/simple-table`](packages/simple-table) | Sortable table with copy and download |
| [`@hivdb/markdown`](packages/markdown) | Markdown with macros, and the genome map |
| [`@hivdb/genome-viewer`](packages/genome-viewer) | Genome viewer |
| [`@hivdb/protein-viewer`](packages/protein-viewer) | Protein structure viewer |
| [`@hivdb/mut-annot-viewer`](packages/mut-annot-viewer) | Mutation annotation viewer |
| [`@hivdb/ngs2codfreq`](packages/ngs2codfreq) | Form that converts FASTQ files to codon frequencies |
| [`@hivdb/sierra-ui`](packages/sierra-ui) | Input forms, queries and reports of the sequence analysis programs |
| [`@hivdb/sierra-views`](packages/sierra-views) | The sequence analysis programs of HIV, HBV, HCV, EBV and SARS-CoV-2 |
| [`@hivdb/asiface`](packages/asiface) | Editor of drug resistance algorithms in the ASI XML format, with command line tools |

Each package only imports from those above it. The path of a file in `src` is
its import path: `packages/ui/src/button/index.tsx` is `@hivdb/ui/button`.

A new package also has to be listed in `scripts/build-packages.mjs` and in the
`paths` of `tsconfig.json`.

[`apps/demo`](apps/demo) shows all of them for development.

## Views and Components

### HIV Analysis Program

The HIVdb/HIVseq/HIValg programs share the same code base [`packages/sierra-views/src/hiv`](https://github.com/hivdb/icosa/tree/main/packages/sierra-views/src/hiv). Config JSON files are hosted on [cms.hivdb.org](https://cms.hivdb.org) for the different programs. Here are the source YAML files:

- HIVdb: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivpol.yml
- HIVdb-capsid: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivca.yml
- HIVdb-HIV2: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hiv2.yml
- HIVseq: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivseq.yml
- HIValg: https://github.com/hivdb/hivdb-cms/blob/master/pages/sierra-hivalg.yml

These YAML files need to be built into JSON format by `make build` command of `hivdb/hivdb-cms` repo before deployed to [cms.hivdb.org](https://cms.hivdb.org).

### SARS-CoV-2 Analysis Program

The [`packages/sierra-views/src/sars2`](https://github.com/hivdb/icosa/tree/main/packages/sierra-views/src/sars2) is the code base for the SARS-CoV-2 analysis program. It shares core components with HIV Analysis Program but has individual views and configurations for obivious reasons. The config JSON file is also hosted on [cms.hivdb.org](https://cms.hivdb.org). Here is the source YAML file:

- https://github.com/hivdb/chiro-cms/blob/main/pages/sierra-sars2.yml

Like HIV Analysis Program, this YAML file also need to be built into JSON format by `make build` command of `hivdb/chiro-cms` repo.

### Markdown renderer

The [`packages/markdown/src`](https://github.com/hivdb/icosa/tree/main/packages/markdown/src) component wraps and extends [`react-markdown`](https://github.com/remarkjs/react-markdown) for rendering Markdowns from cms.hivdb.org. It is the core component of the `/page/` prefixed pages on hivdb and covdb websites.

### Genome map

The [`packages/markdown/src/genome-map`](https://github.com/hivdb/icosa/tree/main/packages/markdown/src/genome-map) component plots a genome map and mutations according to input definitions. It is the core component of [the SARS-CoV-2 variants](https://covdb.stanford.edu/variants/) page.

### Simple table

The [`packages/simple-table/src`](https://github.com/hivdb/icosa/tree/main/packages/simple-table/src) component renders a sortable table using input column definitions and table data. Many tables hosted on hivdb and covdb websites depends on this component.

## Development

Icosa requires the Node.js version of `.nvmrc` and Yarn 4, which comes with
Node's `corepack enable`:

```bash
yarn install
yarn dev
```

This starts the demo app on http://localhost:3009. It requires [Sierra-HIV](https://github.com/hivdb/sierra)/[Sierra-SARS2](https://github.com/hivdb/sierra-sars2) running as the backends for running/developing the HIV/SARS-CoV-2 Sequence Analysis Programs.

The demo app and the tests use the source of the packages, so nothing has to
be built. `yarn typecheck` checks the types. `yarn lint` runs
[oxlint](https://oxc.rs) with the rules in `.oxlintrc.json`, such as that nothing
has the type `any` and that hooks list all their dependencies. `yarn graphql-types` writes the types of what the queries of
`sierra-views` return, from the schemas in `packages/sierra-views/graphql`. `yarn
build` builds what gets published into `packages/*/dist` and updates the
`exports` in each `package.json`; commit those.

## Storybook

`yarn storybook` opens a catalog of the components with live examples on
http://localhost:6006. The examples are in `packages/*/stories`. CI puts the
latest one on https://hivdb.github.io/icosa/.

`node apps/storybook/check.mjs` opens every example of a built Storybook
(`yarn build:storybook`) in a browser and fails when one has an error. It needs
the setup of [e2e](e2e/README.md).

## Releases

All packages have the same version. To release one:

```bash
yarn workspaces foreach -A --no-private version 0.5.1
yarn install
git commit -am "Release 0.5.1" && git tag v0.5.1 && git push origin HEAD v0.5.1
```

The tag starts the `Publish` workflow. A version such as `0.6.0-beta.1` is
published as `next` in place of `latest`.

The workflow has no npm token, npm trusts it instead
([documentation](https://docs.npmjs.com/trusted-publishers)). npm only lets you
set this up for a package that exists, so the first version of a new package is
published by hand, from an npm account that may publish to the scope `@hivdb`: the
user `hivdb`, or a member once `hivdb` is an organization. The account must have
two-factor authentication. The npm website asks for it
once, and offers to skip it for the next 5 minutes:

```bash
yarn install && yarn build
rm -rf /tmp/hivdb && mkdir /tmp/hivdb
yarn workspaces foreach -A --no-private pack -o /tmp/hivdb/%s-%v.tgz
npx npm@12 login
for file in /tmp/hivdb/*.tgz; do
  npx npm@12 publish "$file" --access public
done
for name in $(ls packages); do
  npx npm@12 trust github "@hivdb/$name" --file publish.yml --repo hivdb/icosa --env npm --allow-publish --yes
  sleep 2
done
```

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

Run the tests as CI does, which fails if less than 90% of the lines or of the
branches are covered:

```bash
yarn coverage:check
```
