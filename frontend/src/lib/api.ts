import type { AnimeDetail, Filters, PageResult } from './types'

async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`)
  return body as T
}

export function fetchAnimeList(f: Filters, page: number, signal?: AbortSignal) {
  const p = new URLSearchParams({ page: String(page) })
  const q = f.q.trim()
  if (q) p.set('q', q)
  if (!q || !f.allSeasons) {
    p.set('season', f.season)
    p.set('year', String(f.year))
  }
  if (f.genre) p.set('genre', f.genre)
  if (f.format) p.set('format', f.format)
  // Leave sort empty while searching so the server ranks by best match.
  if (f.sort && !(q && f.sort === 'POPULARITY_DESC')) p.set('sort', f.sort)
  return get<PageResult>(`/api/anime?${p}`, signal)
}

export const fetchAnime = (id: number, signal?: AbortSignal) =>
  get<AnimeDetail>(`/api/anime/${id}`, signal)

export const fetchGenres = (signal?: AbortSignal) => get<string[]>('/api/genres', signal)
