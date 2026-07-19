# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-07-19

Initial standalone release. `@shoka/web-core` — previously an in-repo
workspace package inside Shoka (`packages/web-core`) — is extracted into its
own repository (`sopranoworks/web-core`) as a single, source-entry package
consumed as a peer by Shoka and other products. Step 2 of the 3-step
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
  path a consuming product's `build/frontend` uses. The bundle must succeed, proving the
  declared-dependency closure is actually complete. This proof is a MANDATORY
  release gate (see `docs/RELEASING.md`).
