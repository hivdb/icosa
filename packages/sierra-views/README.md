# @hivdb/sierra-views

The sequence analysis programs of [HIVDB](https://hivdb.stanford.edu), made of
the forms and reports of
[@hivdb/sierra-ui](https://github.com/hivdb/icosa/tree/main/packages/sierra-ui).
They get their results from [Sierra](https://github.com/hivdb/sierra), the
GraphQL service of HIVDB.

Each program is a function that returns [found](https://github.com/4Catalyzer/found)
routes:

```tsx
import HIVRoutes from '@hivdb/sierra-views/hiv';

const routes = (
  <Route path="/">
    {HIVRoutes({pathPrefix: 'hivdb/', config: {graphqlURI: '/graphql'}})}
  </Route>
);
```

The others are `hbv`, `hcv`, `ebv` and `sars2`.

Your bundler has to handle `*.module.scss` files, see
[@hivdb/ui](https://github.com/hivdb/icosa/tree/main/packages/ui).
