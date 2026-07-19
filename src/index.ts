// @shoka/web-core — the reusable, route-model-agnostic core surface: shell layout,
// providers, auth, the WebSocket client + ops, generic content components
// (Markdown/CodeView/DiffView), the generic Timeline/tile pane, the settings
// framework data, and shared hooks. A consumer imports these and extends them via
// ShellProvider + CoreScreensProvider — without modifying this package. Design
// tokens: `@shoka/web-core/tokens.css`.
//
// Barrel split (see repo-screens.ts): the repository-browser screens and their
// route-coupled components/libs (RepoListPage/ProjectPage/BlobPage/HistoryPage/
// SearchPage, Sidebar, FileTree, SettingsItemList, the settings/admin routed
// screens, the content config + file-tree/search/convert libs, and the file-op
// dialogs) live behind `@shoka/web-core/repo-screens`, NOT here. They call TanStack
// `<Link to="/p/…">` against a repo-browser route registry, so importing them forces
// that route model onto the consumer's type program. Keeping this barrel free of
// them lets a consumer with a different route model (e.g. Rohrpost = Orders) import
// the generic surface without a route-registry type conflict. Repo-browser consumers
// (Shoka, GitCote) import those screens from `@shoka/web-core/repo-screens`.

// --- shell layout ----------------------------------------------------------
export { Shell } from './components/Shell'
export { TitleBar, titleBarStyles } from './components/TitleBar'
export { ActivityRail, activityRailStyles } from './components/ActivityRail'
export { StatusBar } from './components/StatusBar'
export { ConnectionStatus } from './components/ConnectionStatus'
export { Banner } from './components/Banner'

// --- shell config (injection seam) -----------------------------------------
export {
  ShellProvider,
  useShellConfig,
  useSimpleRailControls,
  useNoopRailReset,
  type ShellConfig,
  type RailItemDef,
} from './lib/shellConfig'

// --- shell providers -------------------------------------------------------
export { ThemeProvider, useTheme, type Theme } from './lib/theme'
export { PaletteProvider, usePalette } from './lib/palette'
export { BannerProvider, useBanner } from './lib/banner'
export { EditSignalProvider, useEditSignal, type EditSignal } from './lib/editSignal'
export { useMediaQuery } from './lib/useMediaQuery'
export { useConnectionStatus } from './lib/useConnectionStatus'
export { useLocalDraft } from './lib/useLocalDraft'

// --- generic content components (route-model-agnostic, presentational) ------
export { Markdown } from './components/Markdown'
export { CodeView } from './components/CodeView'
export { DiffView, type DiffViewProps } from './components/DiffView'
export { RecoverButton } from './components/RecoverButton'

// --- generic timeline / tile pane ------------------------------------------
// A backend-agnostic, props-driven pane rendering a sequence of accumulated
// history entries (pkg/agent/history.Entry-shaped: kind/actor/at/body/choices/
// selected/note/class) as tiles, with per-choice action dispatch. Rohrpost's Order
// timeline is its first consumer; any tile-timeline need (e.g. a PR confirm-stage
// history view) can reuse it.
export {
  Timeline,
  timelineStyles,
  type TimelineEntry,
  type TimelineChoice,
  type TimelineProps,
} from './components/Timeline'

// --- generic dialogs -------------------------------------------------------
export { PromptDialog } from './components/PromptDialog'
export { TypeToConfirmDialog } from './components/TypeToConfirmDialog'

// --- settings framework (data) ---------------------------------------------
export {
  SETTINGS_ITEMS,
  visibleSettingsItems,
  type SettingsItem,
  type SettingsVisibility,
} from './lib/settingsRegistry'

// --- extension seam --------------------------------------------------------
export {
  CoreScreensProvider,
  useCoreScreens,
  type CoreScreensConfig,
} from './lib/coreScreens'

// --- WebSocket client + protocol -------------------------------------------
export * from './lib/wsClient'

// --- shared payload types --------------------------------------------------
export * from './lib/types'

// --- auth hooks ------------------------------------------------------------
export * from './lib/authClient'
export * from './lib/authStatus'

// --- auth components -------------------------------------------------------
export { AuthGate } from './components/AuthGate'
export { LoginScreen } from './components/LoginScreen'
export { FirstRunWizard } from './components/FirstRunWizard'
export { RedeemInvite } from './components/RedeemInvite'
export * from './lib/admin'

// --- toast / notify --------------------------------------------------------
export * from './lib/toast'
export * from './lib/notifyRouter'

// --- ops + reusable queries ------------------------------------------------
export * from './lib/accountOps'
// adminOps minus InviteInfo: the public InviteInfo is authClient's (redeem-side); adminOps'
// admin-list InviteInfo is consumed only internally by UserManagementPage. Re-exporting both
// via `export *` would be an ambiguous-name error.
export {
  type UserInfo,
  type InviteCreated,
  listUsers,
  setUserScope,
  setUserEnabled,
  setUserPassword,
  removeUser,
  createInvite,
  listInvites,
  revokeInvite,
} from './lib/adminOps'
export * from './lib/oauthOps'
export * from './lib/domainOps'
export * from './lib/confidentialOps'
export * from './lib/nsManageOps'
export * from './lib/serverInfoOps'
export * from './lib/scope'
export * from './lib/queries'
