# @hivdb/hooks

React hooks and small helpers around them, used by the
[HIVDB](https://hivdb.stanford.edu) websites.

- `@hivdb/hooks/use-persisted-state`, `use-persisted-reducer`: state that is
  saved in the browser
- `@hivdb/hooks/use-location-state`: state that is saved in the history entry
- `@hivdb/hooks/use-change-query`: open the page with other parameters
- `@hivdb/hooks/create-required-context`: context that throws without its provider
- `@hivdb/hooks/create-global-state`: state that components share
- `@hivdb/hooks/big-data`: pass data that is too large for a URL to a page
- `@hivdb/hooks/use-smart-async`: load data, again when its parameters change
- `@hivdb/hooks/use-messages`: texts of the configuration by their names
- `@hivdb/hooks/set-title`: title of the document, see below
- `@hivdb/hooks/use-mounted`, `use-scroll-observer`, `memoize-decorator`

## Title of the website

The sequence analysis programs set the title of the document. A website adds its own
name to all of these titles by telling it once, before it renders:

```js
import {setSiteTitle} from '@hivdb/hooks/set-title';

setSiteTitle('HIV Drug Resistance Database');
// "Sequence Analysis Report: M184V - HIV Drug Resistance Database"
```
