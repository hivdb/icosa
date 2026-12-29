# End-to-end regression tests

These tests compare two builds of icosa in a real browser. They drive a page
the way a user does (typing, pasting, dropdowns, tabs, submitting) and keep

- a screenshot of the page, and
- a journal of what the user can observe after each step: tags, error
  messages, open menus, focus, enabled buttons, report text and links.

The baseline build writes both. The build under test has to match them, so no
expected value is written by hand. The tests avoid class names and markup of
third-party components, which lets the same script run before and after a
dependency is replaced.

## Usage

Needs Node 20 or later. In `e2e/`, once:

```sh
npm install && npx playwright install chromium
```

Build the two versions to compare (any directory with an `index.html`), then:

```sh
E2E_SITE_DIR=/path/to/baseline-build  npm run baseline
E2E_SITE_DIR=/path/to/candidate-build npm run compare
npm run report   # side by side view of every difference
```

Baselines are not committed, because fonts render differently between
machines. Run both commands on the same machine.

## Recorded data

Nothing here reaches the network. `replay.js` serves the build at
`http://site.test` and answers every other request from `recordings/`. A
request without a recording fails the test.

`npm run record` fetches missing recordings from the real services. GraphQL
requests go to the address in the page's configuration
(`http://localhost:8111/sierra` for HIV), so a local Sierra must be running.
Delete a recording to refresh it.

The configuration of the genome viewer and the protein structures are not
recorded. `data/` has made-up ones; `data/make-structures.py` wrote the
structures.

## Intended changes

The TypeScript / React 19 upgrade changes these on purpose. The tests ignore
exactly these points, for both builds:

- Mutation list form: "Analyze" and "Reset" are disabled while no mutation has
  been entered. They used to be enabled.
- Mutation list form: the menus of suggested mutations can be reached with the
  Tab key and take the focus. They used to work with the mouse only.
