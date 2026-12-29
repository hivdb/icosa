# @hivdb/sierra-ui

Input forms and reports of the [HIVDB](https://hivdb.stanford.edu) sequence
analysis programs. They get their results from
[Sierra](https://github.com/hivdb/sierra), the GraphQL service of HIVDB.

Each program is a function that returns [found](https://github.com/4Catalyzer/found)
routes:

```tsx
import HIVRoutes from '@hivdb/sierra-ui/views/hiv';

const routes = (
  <Route path="/">
    {HIVRoutes({pathPrefix: 'hivdb/', config: {graphqlURI: '/graphql'}})}
  </Route>
);
```

The others are `views/hbv`, `views/hcv`, `views/ebv` and `views/sars2`.

Your bundler has to handle `*.module.scss` files, see
[@hivdb/ui](https://github.com/hivdb/icosa/tree/main/packages/ui).
