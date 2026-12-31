# Using the packages

Install only the packages that you import from. The [README](../README.md#packages)
lists them all:

```bash
yarn add @hivdb/ui @hivdb/markdown
```

They need React 19. Yarn and npm name the other peer dependencies of a package, such
as `found`, or `@apollo/client` for `@hivdb/sierra-ui`: add these to your website too.

Types are included. The path after the name of the package is the path in its `src`:

```js
import Button from '@hivdb/ui/button';
import Markdown from '@hivdb/markdown';
```

```scss
@import "@hivdb/styles/colors";
```

[Storybook](https://hivdb.github.io/icosa/) shows the components.

## Upgrading

What is new is in the `CHANGELOG.md` of each package. While versions start with 0, a
new second number (0.5 to 0.6) can mean that you have to change your code, a new third
number (0.5.1 to 0.5.2) can't. `^0.5.1` therefore stays below 0.6.0.

Upgrade all of our packages together, so that a website doesn't end up with two
versions of one:

```bash
yarn up '@hivdb/*'          # Yarn 4
yarn dedupe --check
```

## Coming from `icosa`

The old package `icosa` was installed from GitHub (`hivdb/icosa#<commit>`). Its files
are now at:

| Old | New |
| --- | --- |
| `icosa/components/<name>` | `@hivdb/ui/<name>`, except for the following |
| `icosa/components/markdown` | `@hivdb/markdown` |
| `icosa/components/genome-map` | `@hivdb/markdown/genome-map` |
| `icosa/components/simple-table` | `@hivdb/simple-table` |
| `icosa/components/protein-viewer` | `@hivdb/protein-viewer` |
| `icosa/components/ngs2codfreq` | `@hivdb/ngs2codfreq` |
| `icosa/components/{analyze-forms,mutations-input,report,sequence-loader,…}` | `@hivdb/sierra-ui/<name>` |
| `icosa/views/{hiv,hbv,hcv,ebv,sars2}` | `@hivdb/sierra-views/<name>` |
| `icosa/views/genome-viewer` | `@hivdb/genome-viewer` |
| `icosa/views/mut-annot-viewer` | `@hivdb/mut-annot-viewer` |
| `icosa/styles/<name>` | `@hivdb/styles/<name>` |
| `icosa/utils/cms` | `@hivdb/cms` |
| `icosa/utils/colors` | `@hivdb/colors` |
| `icosa/utils/csv` | `@hivdb/csv` |
| `icosa/utils/sheet-utils` | `@hivdb/sheet` |
| `icosa/utils/sqlite3` | `@hivdb/sqlite` |
| `icosa/utils/{download,read-file}` | `@hivdb/files/<name>` |
| `icosa/utils/{big-data,use-mounted,use-smart-async,…}` | `@hivdb/hooks/<name>` |
| `icosa/utils/{fasta,mutation,sequence-reads,…}` | `@hivdb/bio/<name>` |
| `asiface/<path>` | `@hivdb/asiface/<path>` |

Load components with `@hivdb/ui/lazy` rather than `React.lazy`: React 19 shows the
loader for at least 0.3 seconds otherwise.

Titles of pages no longer end in the name of CoVDB. Tell the name of your website with
[`setSiteTitle`](../packages/hooks/README.md#title-of-the-website).
