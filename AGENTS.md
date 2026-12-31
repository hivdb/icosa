# Guide for coding agents

Icosa is a monorepo of React 19 packages written in TypeScript. `README.md`
lists the packages and the commands. Follow the rules below whenever you touch
the repo.

---

## General Requirements

* **React components**: If any component is a **class**, convert it to a **function component**.
* **Package manager**: Use **Yarn 4** (Berry, node-modules linker). Ensure your local Yarn matches `packageManager` in `package.json`.
* **Tests**: For any `js/ts/tsx` code you modify, **add/update tests** to improve or maintain coverage. **Fix** failing tests.
* **Comments/Docstrings**: Add **verbose JSDoc/TS docstrings** for all edited functions, classes, and methods; document **args** and **returns**.
* **3rd‑party CSS shims (tests only)**: If a dependency’s CSS breaks Vitest, **shim it only for tests** (don’t remove it from runtime). Shims are in `tests/shims/`.
* **Lint/Warnings**: Address obvious warnings where possible.
* **OOM / heavy tests**: If a specific test exhausts memory and there’s no quick fix, **isolate and comment out that single test** (do not delete) with a `TODO` explaining the issue and a minimal repro.

---

## Testing

* Test runner: **Vitest**.
* Command:

  ```bash
  yarn test
  ```
* JSDOM is configured in `vitest.config.ts`.

### Avoiding stuck Vitest runs

If a test appears to hang (for example, a `waitFor()` never resolves and leaves open timers), run with a hard timeout to avoid the runner getting stuck:

- Single file (30s timeout): `timeout 30 yarn test packages/ui/tests/path/to/test.ts[x]`
- Full suite (300s timeout): `timeout 300 yarn test`

Note: The per-test timeout is configured in `vitest.config.ts`, but that doesn’t help if the process itself won’t exit; prefer the hard timeout during debugging.

### Coverage

* Generate coverage (text summary + lcov) with V8:

  ```bash
  yarn coverage
  ```

* Generate an HTML coverage report:

  ```bash
  yarn coverage:html
  ```

* Check that at least 90% of the lines are covered, as CI does:

  ```bash
  yarn coverage:check
  ```

### Coverage Expectations

* Add or update tests for changed code. Favor **component tests** with @testing-library/react and **unit tests** for utilities.
* If you must temporarily comment out a failing test to unblock CI, leave a **clear TODO** with rationale and a pointer to an issue/PR.
* Never use `/* c8 ignore */` comments to skip covering large sections of code—write tests instead.

---

## Build

* A new component needs a story in `packages/*/stories`.
* `yarn typecheck`, `yarn lint` (oxlint: no `any`, not even from a library, complete dependencies of hooks, no unused variables) and `yarn build` must pass.
* After a change of a query in `packages/sierra-views/src` run `yarn graphql-types`, which writes the type of its result into `*.graphql.types.ts`.
* `yarn build` rewrites the `exports` in each `package.json`; commit the result.
* A package may only import from another one through its name (`@hivdb/ui/button`), never through a relative path, and must list it in its `dependencies`.

* In the CSV files of the reports, `NA` means that there can't be a value, such as for a gene which the sequence does not cover; `None` and `0` mean that there could be one but there is none. See `packages/sierra-ui/README.md`.

---

## Migration Guidelines

* **Class → Function**: Prefer `useState`, `useMemo`, `useCallback`, and `useEffect` rather than reproducing lifecycle methods verbatim.
* **Props/State typing**: Use explicit `Props`/`State` interfaces (if applicable). Avoid `any`; if unavoidable, mark with `@todo` and a short explanation.
* **File extensions**: Prefer `.tsx` for React components; utilities may be `.ts`.
* **Side effects**: Keep effects idempotent; clean up subscriptions/timers.
* **Runtime types**: Where the boundary is dynamic (e.g., CMS/GraphQL), add light runtime guards (type predicates) around parsing.
* **Typing**: Use TypeScript’s type system to ensure type safety. Avoid `any` unless absolutely necessary, and document why with a `@todo` comment. `@ts-nocheck` is not allowed.

## TypeScript Typing Guidelines

* **Strict Typing**: Avoid `any` whenever possible. Use `unknown` for values from external sources (APIs, CMS, user input) that require runtime checks or type guards.
  - Use `any` only when interoperating with legacy JavaScript or when type information is truly unavailable.
  - Document each `any` usage with a `@todo` comment explaining why it’s necessary.
* **Runtime Safety**: At data boundaries, validate untyped inputs with runtime checks or type predicates to guard against invalid structures.
* **Type Precision**: Prefer explicit shapes over overly generic types. Do not “spray” `any`/`unknown` through the pipeline.
  - Model objects by their real construction: define interfaces for rows and payloads (e.g., `PrevalenceRow`, `SubtypeStat`, `DRComments`).
  - Use `Record<K, V>` or concrete interfaces when you truly have dynamic keys.
  - Example: define `RowRecord = Record<string, unknown>` for generic table rows, but prefer domain row interfaces and thread them via generics.
* **Local Placement**: Define types within the component where they are primarily used.
* **Shared Types**: When multiple components share types/interfaces, consolidate them into a `types.ts` file within the component/feature directory.
* **Canonical Definitions**: Eliminate duplicate type definitions. The source of truth should be the file that originally defines the behavior. Other files should import from that canonical definition.
* **Unify Signatures**: If a function’s signature matches an exported type/interface, reference that type directly instead of duplicating its structure.
  - Example: return `ColumnRender` from `createUnsafeRenderFromTpl` rather than repeating a structural type.
* **Typed reducers/maps**: Avoid `as any` in reducers and mappers. Provide accumulator generics, e.g. `reduce<Record<string, DRComments>>(..., {})` and `map<DesiredType>(...)`.
* **Generic components**: Prefer generics over loosening types: e.g., make table/column types generic on cell and row (`ColumnDef<Cell, Row>`), and propagate to header/body cells and sort state (`SortState<Row>`).
* **Boundary casting**: Perform `as ...` casts only at boundaries (e.g., `JSON.parse`, DOM dataset). Inside application code, keep types explicit so inference flows end‑to‑end.

## CSS & Assets in Tests

* Do **not** remove third‑party CSS. If it breaks tests, add a **shim** under `tests/shims/` and wire it via `vitest.config.ts`.
* Keep shims **scoped to tests** only.

## Changesets and Releases

- A change that users of a package can notice needs a changeset. `yarn changeset`
  asks questions, so write the file yourself, `.changeset/<some-words>.md`:

  ```md
  ---
  "@hivdb/ui": patch
  ---

  Fix the tooltip that stayed open after a click
  ```

  Name every package whose files you changed. While we are at 0.x, `patch` is for
  what doesn't break users, `minor` for what does. The text goes into the
  changelog: say what changes for the users of the package, not how it is done.
- When you change the same work again, check whether its changeset still says all
  of it, and update that file rather than add another.
- A commit hook stops a commit that changes a package without a changeset. If users
  can't notice the change, commit with `SKIP_CHANGESET=1` and say so in the PR.
  Don't use `--no-verify`.
- Never publish. GitHub Actions does it when a person merges the pull request
  "Release packages": don't merge or edit that one, and don't run
  `yarn changeset version`, `yarn changeset publish`, `yarn setup-npm` or
  `npm publish`. See [RELEASING.md](RELEASING.md).

## PR Checklist

* [ ] All new/changed code has tests; CI with `yarn test` passes.
* [ ] `yarn build` passes.
* [ ] The changeset names every changed package and says all of the change.
* [ ] Added/updated docstrings (args/returns) for touched surfaces.
* [ ] Left TODOs for any intentional test skips with context and next steps.

---

## Notes for Local Dev

* Node 22 and Yarn 4 are used in this branch.
* Yarn is configured via `.yarnrc.yml` with `nodeLinker: node-modules`.
* Common Yarn 4 commands:
  - Install: `yarn install`
  - Check outdated: `npm outdated --json > /tmp/outdated.json || true`
  - Upgrade (respecting ranges): `yarn up <pkg...>`
  - Upgrade to latest: `yarn up <pkg...>@latest`
* Dev server (if applicable): `yarn dev` -> [http://localhost:3009](http://localhost:3009)

---

## Commit Hygiene

* Use conventional‑style messages when possible (`feat:`, `fix:`, `refactor:`, `test:`, `chore:`).
* One logical change per commit; keep diffs reviewable.
