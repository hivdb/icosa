# @hivdb/markdown

Renders the Markdown of the [HIVDB](https://hivdb.stanford.edu) websites with
its additions: tables from data, genome maps, references, a table of contents
and more. They are described in
[docs/markdown-components.md](https://github.com/hivdb/icosa/tree/main/docs/markdown-components.md).

```tsx
import Markdown from '@hivdb/markdown';
import GenomeMap from '@hivdb/markdown/genome-map';
```

The genome map is here because its footnotes are Markdown and Markdown can have
genome maps.

Your bundler has to handle `*.module.scss` files, see
[@hivdb/ui](https://github.com/hivdb/icosa/tree/main/packages/ui).
