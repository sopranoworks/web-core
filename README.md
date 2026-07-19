# @shoka/web-core

The reusable web UI core shared by [Shoka](https://github.com/sopranoworks/shoka),
a repository browser, and a work-order tool: the shell layout and providers, the content screens (repo
list, project, blob, history, search), the admin/settings framework, the auth
components and hooks, the WebSocket client + ops, and the shared rendering
components (Markdown, CodeView, DiffView, FileTree).

## Source-entry package — no build step

This package ships **TypeScript source**, not compiled JS. The `exports` map
points straight at `.ts`/`.tsx`:

```json
"exports": {
  ".": "./src/index.ts",
  "./tokens.css": "./src/styles/tokens.css",
  "./pages/SettingsPage": "./src/pages/SettingsPage.tsx"
}
```

Every consumer already compiles TypeScript itself — via Vite (dev and its own
build) or the pure-Go `npmgo` + `esbuild` embed path (`build/frontend`). There is
deliberately no `dist/` and no compile step to keep in sync.

## Consuming it

Pin a git tag:

```jsonc
// consumer package.json
"dependencies": {
  "@shoka/web-core": "github:sopranoworks/web-core#v1.0.0"
}
```

and provide the **peer dependencies** (React, React-DOM, the TanStack
Query/Router pair, `react-resizable-panels`, the CodeMirror family, and
`mermaid`) — these are peers so there is exactly one copy of each in the final
bundle (duplicate React or `@codemirror/state` is runtime-breaking). Extend the
shell and screens via `ShellProvider`, `ContentProvider`, and
`CoreScreensProvider` — see how Shoka and the other consumers wire them.

## Development

```sh
npm install
npm run typecheck   # tsc --noEmit
npm run test        # vitest
```

## Releasing

See [`docs/RELEASING.md`](docs/RELEASING.md). A release is a semver git tag plus
a **mandatory** clean-room external-consumability bundle proof.
