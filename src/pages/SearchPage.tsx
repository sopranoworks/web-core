import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams, useRouter, useSearch } from '@tanstack/react-router'
import { useSearchQuery } from '../lib/search'
import { useDebouncedValue } from '../lib/useDebouncedValue'
import { useReseed } from '../lib/useReseed'
import styles from './SearchPage.module.css'

export function SearchPage() {
  const { namespace, project } = useParams({ strict: false }) as {
    namespace: string
    project: string
  }
  const { q = '' } = useSearch({ strict: false }) as { q?: string }
  const navigate = useNavigate()
  const router = useRouter()

  const goBack = useCallback(() => {
    if (window.history.length > 1) {
      router.history.back()
    } else {
      void navigate({
        to: '/p/$namespace/$project',
        params: { namespace, project },
      })
    }
  }, [router, navigate, namespace, project])

  const [term, setTerm] = useState(q)
  const debounced = useDebouncedValue(term, 250)

  // The field follows the URL's q when it CHANGES (back/forward), not for the q it was
  // initialised with: that would replace what was typed before the effect ran.
  useReseed(true, q, setTerm)

  useEffect(() => {
    if (debounced === q) return
    void navigate({
      to: '/p/$namespace/$project/search',
      params: { namespace, project },
      search: debounced ? { q: debounced } : {},
      replace: true,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        goBack()
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [goBack])

  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const { data: answer, isFetching, isError } = useSearchQuery(
    namespace,
    project,
    q,
    { from, to },
  )
  const matches = answer?.matches

  const hasQuery = q.trim() !== ''

  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <button
          className={styles.backBtn}
          onClick={goBack}
          title="Close search (Escape)"
          aria-label="Close search"
          data-testid="search-back-button"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
            <path
              d="M12 4L4 12M4 4l8 8"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <span className={styles.scope} title={`${namespace}/${project}`}>
          Search <strong>{project}</strong>
        </span>
        <form
          className={styles.form}
          onSubmit={(e) => {
            e.preventDefault()
            void navigate({
              to: '/p/$namespace/$project/search',
              params: { namespace, project },
              search: term ? { q: term } : {},
              replace: true,
            })
          }}
        >
          <input
            autoFocus
            className={styles.input}
            type="search"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Search files in this project…"
            aria-label="Search query"
          />
        </form>
        <div className={styles.dates}>
          <input
            className={styles.date}
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            aria-label="From date"
            title="Only documents on or after this day"
          />
          <span className={styles.datesSep}>→</span>
          <input
            className={styles.date}
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            aria-label="To date"
            title="Only documents on or before this day"
          />
        </div>
      </div>

      <div className={styles.body} data-scroll-restoration-id="search-body">
        {!hasQuery ? (
          <div className={styles.hint}>
            Type to search file names and contents in{' '}
            <code>{namespace}/{project}</code>.
          </div>
        ) : isError ? (
          <div className={styles.error}>Search failed. Try again.</div>
        ) : !matches ? (
          <div className={styles.hint}>Searching…</div>
        ) : matches.length === 0 ? (
          <div className={styles.hint}>
            No results for <code>{q}</code>.
          </div>
        ) : (
          <>
            <div className={styles.count}>
              {answer?.truncated
                ? `showing ${matches.length} · more matched`
                : `${matches.length} ${matches.length === 1 ? 'result' : 'results'}`}
              {isFetching && <span className={styles.fetching}> · updating…</span>}
            </div>
            {answer?.truncated && (
              <div className={styles.truncated}>
                This search stopped at {matches.length} documents — there are more.
                Add another word, or narrow the date range.
              </div>
            )}
            <ul className={styles.results}>
              {matches.map((m) => (
                <li key={m.path}>
                  <button
                    className={styles.result}
                    onClick={() =>
                      void navigate({
                        to: '/p/$namespace/$project/blob/$',
                        params: { namespace, project, _splat: m.path },
                      })
                    }
                  >
                    <span className={styles.resultPath}>{m.path}</span>
                    {m.snippet && (
                      <span className={styles.snippet}>{m.snippet}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  )
}
