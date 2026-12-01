import { useQuery } from '@tanstack/react-query'
import { wsClient } from './wsClient'
import type { SearchMatch } from './types'

// SearchRange narrows a search to the documents whose day falls in [from, to],
// inclusive. Either end may be omitted, which leaves that end open. The strings are
// YYYY-MM-DD, which is what `<input type="date">` produces and what the server
// parses; anything else is an error the server reports rather than ignores.
//
// A document's day is the date in its FILENAME when the name carries one, and the
// day its last commit landed otherwise — so a document is placed by what it is
// about, not by when it was last touched.
export interface SearchRange {
  from?: string
  to?: string
}

// SearchAnswer is the whole of what SEARCH_RESULT carries (Go:
// internal/ui/manager.go, `SearchResultPayload`), not just its rows.
//
// The envelope used to be dropped here — `searchFiles` ended `return res.matches ??
// []` and nothing above the socket ever saw the rest. What that cost was concrete:
// the server sends `truncated: true` when the answer STOPPED rather than ended, the
// client threw it away, and the UI then reported the number of rows it happened to
// receive as though it were the total. A search over 201 matching documents was
// presented as "200 results".
export interface SearchAnswer {
  matches: SearchMatch[]
  // truncated is true when more documents matched than the answer holds. It is
  // ABSENT on the wire when false, so it is normalised to a boolean here: absent and
  // false are the same statement — the answer holds every match there is — and
  // neither means "unknown".
  truncated: boolean
}

interface SearchResultPayload {
  matches?: SearchMatch[]
  truncated?: boolean
}

export async function searchFiles(
  namespace: string,
  project: string,
  query: string,
  range?: SearchRange,
): Promise<SearchAnswer> {
  const res = await wsClient().request<SearchResultPayload>('SEARCH_FILES', {
    namespace,
    projectName: project,
    query,
    search_in: 'both',
    // Omitted rather than sent empty: an empty string is not the same request as an
    // absent bound, and the server parses what it is given.
    ...(range?.from ? { from: range.from } : {}),
    ...(range?.to ? { to: range.to } : {}),
  })
  return { matches: res.matches ?? [], truncated: res.truncated === true }
}

export function useSearchQuery(
  namespace: string,
  project: string,
  query: string,
  range?: SearchRange,
) {
  const q = query.trim()
  // The range is part of the query key: two different ranges are two different
  // questions and must not share a cached answer.
  const from = range?.from ?? ''
  const to = range?.to ?? ''
  return useQuery({
    queryKey: ['search', namespace, project, q, from, to],
    enabled: q !== '',
    queryFn: () =>
      searchFiles(namespace, project, q, {
        from: from || undefined,
        to: to || undefined,
      }),
  })
}
