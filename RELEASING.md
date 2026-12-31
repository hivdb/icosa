# Releasing the packages

GitHub Actions publishes the packages `@hivdb/…` on npm. Nobody needs an npm login
for it. Each package has its own version, and
[changesets](https://changesets.dev) keep track of what is new.

## With each change: a changeset

```bash
yarn changeset
```

It asks which packages you changed, how much, and for a sentence for the changelog.
Commit the file that it writes together with your change.

While our versions start with 0:

| Bump | For |
| --- | --- |
| `patch` | Fixes and additions which don't break the websites that use the package |
| `minor` | Changes after which these websites may have to change their code |
| `major` | Only for the step to 1.0.0 |

A hook reminds you before a commit that changes the files of a package:

- No changeset names the package: it warns, and asks whether to commit without one.
- There is one, but this commit doesn't touch it: it shows the text and asks whether
  that is still complete.

`yarn install` turns the hook on. `SKIP_CHANGESET=1 git commit` skips it.

## To release: merge "Release packages"

Everything else happens in the job `release` of the workflow
[CI](https://github.com/hivdb/icosa/actions/workflows/ci.yml), which only runs for
`main`, after all tests have passed:

1. When there are changesets on `main`, it opens the pull request **Release packages**,
   or updates it. The pull request turns the changesets into versions and changelogs.
   Packages which depend on a new `minor` version get a new version as well.
2. When you merge that pull request, the job publishes the new versions and tags the
   commit with each of them, such as `@hivdb/ui@0.5.1`.

So merging it is the decision to publish. Before that, read

- the new versions and their changelogs. To change them, change the files in
  `.changeset` on `main`, not the pull request, which is written again each time
- the WARNING at the top, if there is one: it lists packages which were changed since
  their last version, but have no changeset. Their changes are not published. Merge a
  changeset for them into `main` first, or go on without them

A published version can't be changed or used again: to fix it, release another one. If
the job fails halfway, use "Re-run failed jobs" on GitHub. It skips what is already on
npm.

`yarn find-unreleased` (after `yarn build`) shows the same warning on your computer.

## Set up once

These settings stay, they are not needed again for later releases.

1. [Settings > Actions > General](https://github.com/hivdb/icosa/settings/actions):
   turn on "Allow GitHub Actions to create and approve pull requests".
2. [Settings > Environments](https://github.com/hivdb/icosa/settings/environments): add
   the environment `npm`, and under "Deployment branches and tags" select only the
   branch `main`. This way no other branch can publish.
3. Tell npm to trust the workflow. This needs the login of the npm user
   [hivdb](https://www.npmjs.com/~hivdb) with two-factor authentication:

   ```bash
   yarn install
   yarn setup-npm
   ```

   npm can't trust a workflow for a package that doesn't exist. So this publishes an
   empty version 0.0.0 of the packages that npm doesn't know, and then sets up the
   trust ([documentation](https://docs.npmjs.com/trusted-publishers)). When npm asks
   for the second factor in the browser, choose to skip it for the next 5 minutes, or
   it asks for each package.

   Do this at most 48 hours before the packages are published: npm drops a trust that
   is not used until then. If that happens, run `yarn setup-npm` again.

Only a **new package** needs step 3 again, for that package. The command finds it.
