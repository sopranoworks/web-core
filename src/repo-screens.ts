// @shoka/web-core/repo-screens — the file-browser / repository-domain surface.
//
// These screens and their supporting components/libs are coupled to a
// repository-browser routing model: they call TanStack Router `<Link to="/p/…">`
// (and `params:{namespace,project,…}`) for routes only a Shoka/GitCote-style repo
// browser registers. A consumer that registers a different (narrower) route set —
// e.g. Rohrpost, whose app is Orders, not files — would fail to type-check this
// code if it were pulled into its module graph. Keeping it OUT of the main barrel
// (src/index.ts, which stays route-model-agnostic) lets such a consumer import the
// generic surface without dragging this route-coupled code into its type program.
//
// Consumers that ARE repo browsers (Shoka, GitCote) import these from
// `@shoka/web-core/repo-screens` instead of the main barrel. See the barrel-split
// note in src/index.ts.

// --- content screens -------------------------------------------------------
export { RepoListPage } from './pages/RepoListPage'
export { ProjectPage } from './pages/ProjectPage'
export { BlobPage } from './pages/BlobPage'
export { HistoryPage } from './pages/HistoryPage'
export { SearchPage } from './pages/SearchPage'

// --- admin / settings screens ----------------------------------------------
export { MyAccountPage } from './pages/MyAccountPage'
export { UserManagementPage } from './pages/UserManagementPage'
export { ConnectionsPage } from './pages/ConnectionsPage'
export { NamespaceManagementPage } from './pages/NamespaceManagementPage'
export { ServerInfoPage } from './pages/ServerInfoPage'
export { SettingsPage } from './pages/SettingsPage'

// --- content components ----------------------------------------------------
export { Sidebar, sidebarStyles } from './components/Sidebar'
export { FileTree, fileTreeStyles, fileOpenRoute, type TreeOpenMode } from './components/FileTree'
export { SettingsItemList } from './components/SettingsItemList'

// --- content config (injection seam) ---------------------------------------
export { ContentProvider, useContentConfig, type ContentConfig } from './lib/contentConfig'

// --- content supporting libs -----------------------------------------------
export {
  toTreeNodes,
  filterTree,
  sortTree,
  flattenFilePaths,
  ancestorDirs,
  namespacesOf,
  dirOf,
  type SortMode,
} from './lib/tree'
export { classifyFile, isHighlightableCode, type FileKind } from './lib/fileKind'
export {
  needsConversion,
  convertedName,
  validateUtf8,
  csvToMarkdownTable,
  prepareConversions,
  convertCandidate,
  type ConversionCandidate,
  type ConvertibleExt,
} from './lib/fileConvert'
export { searchFiles, useSearchQuery } from './lib/search'
export { fuzzyScore, fuzzyFilter, type FuzzyResult } from './lib/fuzzy'
export { deriveViewContext } from './lib/viewContext'
export { useDebouncedValue } from './lib/useDebouncedValue'
export { lineDiff, type DiffRow, type DiffRowType } from './lib/lineDiff'
export { languageForPath } from './lib/cmLanguages'

// --- file-operation dialogs ------------------------------------------------
export { ConversionConfirmDialog } from './components/ConversionConfirmDialog'
export { UploadDialog, validateDirPath, type UploadDialogProps } from './components/UploadDialog'
export { RenameDialog } from './components/RenameDialog'
export { MoveProjectDialog } from './components/MoveProjectDialog'
