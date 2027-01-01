---
"@hivdb/ui": minor
"@hivdb/hooks": minor
"@hivdb/styles": minor
"@hivdb/sierra-ui": minor
"@hivdb/sierra-views": patch
"@hivdb/protein-viewer": minor
"@hivdb/genome-viewer": minor
"@hivdb/mut-annot-viewer": minor
---

Keep one of each component and hook that did the same as another.

- `@hivdb/ui/popup`: `HoverPopup` and the new `usePopup` share one implementation, which also
  shows the references. They now work with the keyboard as well: the popup opens on focus, the
  Tab key goes through the links in it, and Escape closes it. The dependency `reactjs-popup` is
  gone.
- `@hivdb/ui/dropdown` is removed, use `@hivdb/ui/select` with `isSearchable={false}`. So are
  `dropdown` and `react-dropdown` of `@hivdb/styles`, use the mixins of `select`.
- `@hivdb/ui/inline-loader` and `@hivdb/ui/fixed-loader` are removed, use `<Loader inline />` and
  `<Loader modal />`.
- `@hivdb/ui/promise-component` is removed, use `@hivdb/hooks/use-smart-async`.
- `@hivdb/ui/preset-selection` replaces `preset-selection` of `@hivdb/genome-viewer` and
  `@hivdb/mut-annot-viewer`.
- `GenomeViewer` takes `name` and `makePresetLoader` in place of `presetLoader`.
- `useWhenNoSequence` and `useWhenNoSeqReads` of `@hivdb/sierra-ui` are removed.
- Removed without a replacement, because nothing used them: `create-global-state` and
  `memoize-decorator` of `@hivdb/hooks`, `report/seqreads-summary` and
  `report/codon-coverage/BarStack` of `@hivdb/sierra-ui`, `buffer-shape` of
  `@hivdb/protein-viewer`.
