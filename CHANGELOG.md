# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Unreleased

### Fixed

- **A copy that failed says it failed.** Where the clipboard was absent or refused
  and the fallback copy answered false, the connections page said "Selected — press
  Ctrl+C to copy" although the selection was already gone.
- A copy answered after its button was gone no longer starts a timer (file and
  server information pages).
- `ScopeInput`: returning to the field calls off the close that leaving it had put
  off, so the list of a refocused field stays.
- **`searchFiles` no longer discards the answer's envelope.** It ended
  `return res.matches ?? []`, so `truncated` — which the server has been sending
  since 2026-08-19 — never reached any layer above the socket. The UI then reported
  the number of rows it happened to receive as though it were the total: a search
  over 201 matching documents was presented as **"200 results"**, a positive claim
  that was false. `searchFiles` now returns a `SearchAnswer` (`{matches,
  truncated}`), and both search UIs say *"showing N · more matched"* with a line
  telling the reader the two moves that shrink an answer.
- **`SearchMatch` is an honest mirror.** It claimed to mirror Go's
  `storage.SearchMatch` while carrying two of its fields, and stated that "the
  backend does not carry a line number" — untrue since `offset` was added on
  2026-06-21. It now carries `offset` and says which of the Go type's fields this
  path actually has, and why the rest are absent.

### Added

- **A date range in the search UI.** `internal/ui/manager.go`'s
  `SearchFilesPayload` has always accepted `from`/`to` and the server has always
  honoured them; nothing in the client could send them. `searchFiles` and
  `useSearchQuery` take an optional `SearchRange`, the range is part of the query
  key, and both the sidebar search and the full search page carry a pair of date
  inputs.

### Changed

- The package no longer ships its test files or `src/test`.
- **The UI keeps no scope grammar.** `lib/scope.ts` (`parseScope`, `serializeScope`,
  `describeScope`), `validateScopeExistence`/`parseScopeTarget` in `ScopeInput.tsx`, the
  suggestion builder, and the `|| '*'` defaults in the connections page are gone. What a page needs
  to know about a scope string comes from the server (`SCOPE_ANALYZE`, `SCOPE_COMPLETE`): whether
  it is valid and why not, its grants, which names it refers to that do not exist, what can follow
  what is typed. `*:rw` was read by one of those copies as the namespace `*`, which does not
  exist (directives/2026-12-01-shoka-cli-global-https.md). A scope the server refuses is shown
  with the server's parse error and nothing is issued; a stored scope outside the grammar is
  listed with the reason.
- `src/lib/scope.ts` now exports the request functions and hooks for those two messages, and the
  `Grant`/`ScopeAnalysis` types they return.

### Fixed

- **`PromptDialog` no longer replaces what was typed with its default.** Its seeding effect ran on
  mount as well as on open, though `useState(defaultValue)` had already seeded the field. The
  effect runs after the commit, and when the dialog is opened from a timer or a promise (Shoka's
  palette runs a command from `setTimeout(fn, 0)`) that is a later task, so a destination typed
  in the gap was replaced by the source path and the move was refused as "That is the current
  path." with nothing sent. The field is now seeded again only when the dialog is opened again or
  its default changes. Found from a Playwright failure on GitHub
  (move.spec.ts 'collision -> Overwrite': the warning never appeared).
- **The same on-mount re-seed in five more places is gone.** `TypeToConfirmDialog`, `RenameDialog`,
  `MoveProjectDialog`, `UploadDialog` (its whole form reset on mount, so a file dropped before the
  effect was dropped from the list) and `SearchPage` (its field was set to the URL's `q` on mount)
  now use one hook, `useReseed(open, seed, apply)`, which seeds only when the dialog is opened
  again or the seed changes. `PromptDialog` uses it too.

### Fixed

- **A timer started from an event no longer outlives its component.** `ScopeInput`'s delayed close
  on blur and `ToastProvider`'s auto-dismissal were never cancelled. In this package's own CI the
  blur's timer fired after the test environment was gone (`ReferenceError: window is not defined`
  at `ScopeInput.tsx`), a run that failed with every test passed. Both now use one hook,
  `useTimeouts`, which cancels on unmount and starts nothing after it.
- The test setup fails a test that leaves a timer from a source file pending once its trees are
  unmounted, so this does not depend on how long the tests after it take.

## [1.0.0] - 2026-07-19

Initial standalone release. `@shoka/web-core` — previously an in-repo
workspace package inside Shoka (`packages/web-core`) — is extracted into its
own repository (`sopranoworks/web-core`) as a single, source-entry package
consumed as a peer by Shoka, GitCote, and Rohrpost. Step 2 of the 3-step
web-core extraction (feasibility investigation + Librarian relocation preceded
this).

### Added

- 🚀 **Standalone repository / package**: the full reusable web UI core — shell
  layout + providers, content screens (repo list, project, blob, history,
  search), the admin/settings framework, auth components/hooks, the WebSocket
  client + ops, and the shared rendering components (Markdown, CodeView,
  DiffView, FileTree) — now lives at the repo root with source-entry exports
  (`./src/index.ts`, `./tokens.css`, `./pages/SettingsPage`). No compiled-JS
  build step: every consumer already compiles the TypeScript itself via
  Vite/esbuild. The npm name is kept as `@shoka/web-core`, so no consumer import
  statement changes.

### Fixed

- 🐛 **Undeclared dependency manifest gap**: the rendering components imported
  `@uiw/react-codemirror`, the `@codemirror/*` family, `react-markdown`,
  `remark-gfm`, `rehype-highlight`, `mermaid`, and `react-arborist` while the
  package declared none of them — they resolved only via workspace hoisting
  inside Shoka's monorepo, which would have silently broken any external
  consumer. All are now declared. React, React-DOM, the TanStack Query/Router
  pair, `react-resizable-panels`, the CodeMirror family, and `mermaid` are
  `peerDependencies` (singletons the consumer must control — duplicate copies of
  React or `@codemirror/state` are runtime-breaking, and `mermaid` is large
  enough that a consumer should dedupe it); `react-markdown`, `remark-gfm`,
  `rehype-highlight`, and `react-arborist` are ordinary `dependencies` (owned
  entirely by web-core's own components). `@types/hast` (a type-only import) is a
  dev dependency.

### CI / Build

- ✅ **GitHub Actions CI** (`.github/workflows/ci.yml`): `npm run typecheck`
  (`tsc --noEmit`) + `npm run test` (vitest) on every push and pull request to
  `main`/`master`.

### Validation

- ✅ **External-consumability proof**: a clean-room bundle test in a fresh temp
  directory — a minimal consumer that depends only on `@shoka/web-core` (plus
  the declared peers) and bundles it through the exact npmgo cache + esbuild
  path GitCote's `build/frontend` uses. The bundle must succeed, proving the
  declared-dependency closure is actually complete. This proof is a MANDATORY
  release gate (see `docs/RELEASING.md`).
