---
"@hivdb/cms": patch
"@hivdb/hooks": patch
"@hivdb/ui": patch
---

Add what several pages of hivdb-frontend share:

- `usePopover` from `@hivdb/ui/popover` describes links and buttons in a small box, for the
  pointer and for the keyboard.
- `useChangeQuery` from `@hivdb/hooks/use-change-query` opens the page with other parameters,
  and `getQueryParam` reads one.
- `createRequiredContext` from `@hivdb/hooks/create-required-context` creates a context whose
  hook throws outside of the provider, so its value is never null.
- `useLoadedPage` of `createCMS` returns the page or null, and throws the error.
