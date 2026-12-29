# @hivdb/ui

React components shared by the
[HIVDB](https://hivdb.stanford.edu) websites.

Import each component by its path:

```tsx
import Button from '@hivdb/ui/button';
import Select from '@hivdb/ui/select';
```

The Sass variables and mixins are in
[@hivdb/styles](https://github.com/hivdb/icosa/tree/main/packages/styles).

The components import Sass modules, so your bundler has to handle
`*.module.scss` files. Vite and webpack do once `sass` is installed.
