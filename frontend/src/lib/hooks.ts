import { useCallback, useEffect, useState } from 'react'
import { fetchAnimeList } from './api'
import { currentSeason, SEASONS } from './format'
import type { Anime, Filters, Season } from './types'

export function useDebounced<T>(value: T, ms = 400): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

/** Loads the anime list for the given filters, with "load more" paging. */
export function useAnimeList(filters: Filters) {
  const key = JSON.stringify(filters)
  const [items, setItems] = useState<Anime[]>([])
  // Page is tied to the filter key, so changing filters implicitly resets to page 1.
  const [pageState, setPageState] = useState({ key, page: 1 })
  const page = pageState.key === key ? pageState.page : 1
  const [hasNext, setHasNext] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)
    if (page === 1) setItems([])
    fetchAnimeList(JSON.parse(key) as Filters, page, ctrl.signal)
      .then((res) => {
        setItems((prev) => {
          const base = page === 1 ? [] : prev
          const seen = new Set(base.map((a) => a.id))
          return [...base, ...res.media.filter((a) => !seen.has(a.id))]
        })
        setHasNext(res.pageInfo.hasNextPage)
      })
      .catch((e: Error) => {
        if (e.name !== 'AbortError') setError(e.message)
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false)
      })
    return () => ctrl.abort()
  }, [key, page, reloadKey])

  const loadMore = useCallback(
    () => setPageState((s) => ({ key, page: (s.key === key ? s.page : 1) + 1 })),
    [key],
  )
  const retry = useCallback(() => setReloadKey((k) => k + 1), [])
  return { items, hasNext, loading, error, loadMore, retry }
}

const DEFAULT_SORT = 'POPULARITY_DESC'

export function filtersFromURL(): Filters {
  const p = new URLSearchParams(window.location.search)
  const cur = currentSeason()
  const s = p.get('season')?.toUpperCase() as Season | undefined
  const y = Number(p.get('year'))
  return {
    season: s && SEASONS.includes(s) ? s : cur.season,
    year: y >= 1940 && y <= cur.year + 2 ? y : cur.year,
    q: p.get('q') ?? '',
    allSeasons: p.get('all') === '1',
    genre: p.get('genre') ?? '',
    format: p.get('format') ?? '',
    sort: p.get('sort') ?? DEFAULT_SORT,
  }
}

/** Mirror filters into the URL so results are shareable / bookmarkable. */
export function useSyncURL(f: Filters, selectedId: number | null) {
  useEffect(() => {
    const p = new URLSearchParams()
    p.set('season', f.season)
    p.set('year', String(f.year))
    if (f.q) p.set('q', f.q)
    if (f.allSeasons) p.set('all', '1')
    if (f.genre) p.set('genre', f.genre)
    if (f.format) p.set('format', f.format)
    if (f.sort !== DEFAULT_SORT) p.set('sort', f.sort)
    if (selectedId) p.set('id', String(selectedId))
    window.history.replaceState(null, '', `?${p}`)
  }, [f, selectedId])
}
