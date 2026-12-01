// Scope strings, as the page sees them: not at all. The page keeps NO scope grammar. Whatever it
// needs to know about a scope string — whether it is valid and why not, what it grants, which
// names it refers to that do not exist, what can follow what is being typed — it asks the
// server (/ws/ui SCOPE_ANALYZE, SCOPE_COMPLETE), which answers with the one reading of the
// grammar, pkg/authz. Nothing in this package splits, matches or rewrites a scope string.

import { useQuery } from '@tanstack/react-query'
import { wsClient } from './wsClient'

// A grant as a page edits it: a target (`*` or a namespace), the project it is narrowed to, and a
// level. `level` is one of the values the server lists in ScopeAnalysis.levels.
export interface Grant {
  zone?: string
  target: string
  project?: string
  level: string
  none?: boolean
}

export interface LevelChoice {
  value: string
  label: string
  default?: boolean // what a newly added grant starts at
  strongest?: boolean // what a wildcard grant starts at
}

// A name a scope refers to that does not exist (yet).
export interface ScopeIssue {
  raw: string
  message: string
}

export interface ScopeAnalysis {
  levels: LevelChoice[]
  valid: boolean
  error?: string // the server's parse error when not valid
  canonical?: string
  description?: string
  grants?: Grant[]
  missing?: ScopeIssue[]
}

export interface ScopeCompletion {
  label: string
  replacement: string
  detail?: string
}

export interface ScopeCompletions {
  start: number
  end: number
  suggestions: ScopeCompletion[]
}

export function analyzeScope(scope: string): Promise<ScopeAnalysis> {
  return wsClient().request('SCOPE_ANALYZE', { scope })
}

// scopeFromGrants asks the server which scope string the edited grants stand for.
export function scopeFromGrants(grants: Grant[]): Promise<ScopeAnalysis> {
  return wsClient().request('SCOPE_ANALYZE', { scope: '', grants })
}

export function completeScope(text: string, cursor: number): Promise<ScopeCompletions> {
  return wsClient().request('SCOPE_COMPLETE', { text, cursor })
}

export function useScopeAnalysis(scope: string) {
  return useQuery({ queryKey: ['scope-analysis', scope], queryFn: () => analyzeScope(scope), staleTime: 30_000 })
}

// useScopeLevels is the levels the grammar has, for a level picker.
export function useScopeLevels(): LevelChoice[] {
  const { data } = useScopeAnalysis('*')
  return data?.levels ?? []
}

export function useScopeFromGrants(grants: Grant[]) {
  return useQuery({
    queryKey: ['scope-from-grants', JSON.stringify(grants)],
    queryFn: () => scopeFromGrants(grants),
    staleTime: 30_000,
  })
}
