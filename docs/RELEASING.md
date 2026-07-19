# Releasing `@shoka/web-core`

This mirrors the release discipline established by Gekka's release procedure
(semver tag + Keep-a-Changelog entry + a **mandatory** clean-room external
consumability proof), adapted from a Go module to a source-entry TS/npm package.

`@shoka/web-core` ships **TypeScript source**, not compiled JS. Consumers
(Shoka, GitCote, Rohrpost) fetch a pinned git ref and compile the source
themselves via Vite (dev / their own build) or the pure-Go `npmgo` + `esbuild`
embed path (GitCote's / Shoka's `build/frontend`). A release is therefore a
**git tag**, and the thing that can silently rot is not a build artifact but the
**dependency manifest**: a bare import that resolves only via a consumer's own
hoisted `node_modules` will pass CI here and still fail a real external bundle.
The clean-room proof exists to catch exactly that.

## Steps

1. **Bump the version** in `package.json` (semver: MAJOR for a breaking export
   change, MINOR for additive exports, PATCH for fixes).
2. **Add a CHANGELOG entry** (`CHANGELOG.md`, Keep-a-Changelog style) with a
   one-paragraph summary line and `Added` / `Changed` / `Fixed` /
   `CI / Build` / `Validation` sections as applicable. Reference commits.
3. **Green gate**, from a clean checkout:
   - `npm ci`
   - `npm run typecheck` — must be clean.
   - `npm run test` — vitest, all green.
4. **Commit** the bump + CHANGELOG (no AI attribution).
5. **Tag** `vX.Y.Z` and **push** the branch and the tag:
   - `git tag vX.Y.Z`
   - `git push origin main --tags`
6. **Clean-room external-consumability proof — MANDATORY.** A tag is NOT
   considered released until this passes. See below.

## The clean-room external-consumability proof (mandatory)

This is the TS/npm equivalent of Gekka's "`go get` + build from a clean external
directory." It proves three things the manifest can silently get wrong:

1. the pinned ref actually resolves and its tarball unpacks,
2. the package-name match picks the right subtree (trivial for a single-package
   repo — the root — but non-trivial once nested), and
3. **the declared-dependency closure is complete** — every bare import in the
   source resolves from the package's own declared deps + the peers a consumer
   is expected to provide, with nothing leaking in from a monorepo's hoisting.

Procedure:

1. In a **fresh temp directory** (not inside any workspace), write a minimal
   consumer `package.json` that pins the tag:

   ```json
   {
     "dependencies": {
       "@shoka/web-core": "github:sopranoworks/web-core#vX.Y.Z",
       "react": "^19.0.0",
       "react-dom": "^19.0.0",
       "@tanstack/react-query": "^5.62.0",
       "@tanstack/react-router": "^1.95.0",
       "react-resizable-panels": "^2.1.7",
       "@uiw/react-codemirror": "^4.25.10",
       "@codemirror/view": "^6.43.0",
       "@codemirror/state": "^6.6.0",
       "@codemirror/lang-go": "^6.0.1",
       "@codemirror/lang-javascript": "^6.2.5",
       "@codemirror/lang-json": "^6.0.2",
       "@codemirror/lang-markdown": "^6.5.0",
       "@codemirror/lang-yaml": "^6.1.3",
       "mermaid": "^11.15.0"
     }
   }
   ```

   (The peers are declared by the consumer — that is what `peerDependencies`
   means. `react-markdown`, `remark-gfm`, `rehype-highlight`, and
   `react-arborist` are NOT listed: they are web-core's own `dependencies` and
   must come in transitively. If the bundle fails to resolve one of them, the
   manifest is wrong.)

2. `npm install` to resolve the full closure into a `package-lock.json`.

3. Bundle a tiny entry that imports the whole surface
   (`import * as wc from '@shoka/web-core'`, plus a JSX use so React is pulled)
   through the **actual npmgo + esbuild path** the consumers use:
   `npmgo.CachePackages({ LockfilePath })` → `esbuildplugin.New(index)` →
   `esbuild.Build(...)` with the `#`-subpath compat plugin (for `react-markdown`
   → `vfile`) and the CSS loaders. Require **zero** esbuild errors.

4. If the bundle succeeds, the tag is genuinely released. If not, fix the
   manifest, bump a PATCH, and repeat — do not ship a tag that fails this proof.

### Environments without push access

If the environment cannot push to `github.com/sopranoworks/web-core` (no
credentials), state that limitation explicitly (as Gekka's own history does for
the equivalent Go case) and run the proof against a **local mirror**: serve the
`git archive` of the tag as the package tarball at a local URL and point the
consumer lockfile's `@shoka/web-core` entry at it, keeping the rest of the
closure resolving from the real npm registry. This exercises the identical
npmgo-cache + esbuild bundle path and the identical dependency-closure check;
only the tarball's origin host differs.
