# @hivdb/ui

React components and Sass styles shared by the
[HIVDB](https://hivdb.stanford.edu) websites.

Import each component by its path:

```tsx
import Button from '@hivdb/ui/button';
import SimpleTable, {ColumnDef} from '@hivdb/ui/simple-table';
```

The Sass members are available the same way:

```scss
@use "@hivdb/ui/styles/colors" as *;
```

The components import Sass modules, so your bundler has to handle
`*.module.scss` files. Vite and webpack do once `sass` is installed.
