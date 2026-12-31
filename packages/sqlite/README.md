# @hivdb/sqlite

A React hook that queries an SQLite database, which is downloaded and opened in
a web worker with [sql.js](https://github.com/sql-js/sql.js).

```ts
import {useQuery} from '@hivdb/sqlite';
```

`useQuery()` returns `isPending`, then either the rows as `payload` or, if the
download or the query failed, an `error`. Mount the component again to retry.

Up to four queries run at once, each in its own worker (fewer on computers with
less than five cores). **Every worker holds a copy of the whole database in
memory**, so keep the databases small.
