# @hivdb/cms

Loads pages and files that are built from
[hivdb-cms](https://github.com/hivdb/hivdb-cms) and
[chiro-cms](https://github.com/hivdb/chiro-cms), for the
[HIVDB](https://hivdb.stanford.edu) and
[CoV-RDB](https://covdb.stanford.edu) websites.

Every website has its own copies (stages) of the content. Tell which one belongs
to which host name; `*` is for all others:

```js
import {createCMS} from '@hivdb/cms';

export const {usePage, useLoadedPage, loadPage, loadBinary, fetchCMS, getFullLink} = createCMS({
  'covdb.stanford.edu': 's3-us-west-2.amazonaws.com/cms.hivdb.org/chiro-prod',
  '*': 's3-us-west-2.amazonaws.com/cms.hivdb.org/chiro-dev'
});
```

- `usePage(name, skip)`: hook that loads `pages/<name>.json`, returns
  `[page or error, is pending, has error]`
- `useLoadedPage(name)`: the same, but returns the page or `null` and throws the
  error
- `loadPage(name, props)`: the page as a promise, with `props` added
- `loadBinary(path)`: `{payload, resPath}` with an `ArrayBuffer`
- `fetchCMS(path)`: `[response, stage]`, not cached
- `getFullLink(path)`: the address of a file

Components that get the stages as a part of their configuration use
`useCMS(path, config)` and `getFullLink(path, config)`.
