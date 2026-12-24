import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimeCard, CardSkeleton } from './components/AnimeCard'
import { AnimeModal } from './components/AnimeModal'
import { fetchGenres } from './lib/api'
import { currentSeason, FORMATS, SEASON_LABEL, SEASON_SHORT, SEASONS, shiftSeason, SORTS } from './lib/format'
import { filtersFromURL, useAnimeList, useDebounced, useSyncURL } from './lib/hooks'
import type { Filters } from './lib/types'

export default function App() {
  const [filters, setFilters] = useState<Filters>(filtersFromURL)
  const [search, setSearch] = useState(filters.q)
  const [genres, setGenres] = useState<string[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    const id = Number(new URLSearchParams(window.location.search).get('id'))
    return id > 0 ? id : null
  })

  const debouncedSearch = useDebounced(search)
  useEffect(() => setFilters((f) => (f.q === debouncedSearch ? f : { ...f, q: debouncedSearch })), [debouncedSearch])

  useEffect(() => {
    const ctrl = new AbortController()
    fetchGenres(ctrl.signal).then(setGenres).catch(() => {})
    return () => ctrl.abort()
  }, [])

  useSyncURL(filters, selectedId)
  const { items, hasNext, loading, error, loadMore, retry } = useAnimeList(filters)

  const update = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }))
  const searchingAll = !!filters.q.trim() && filters.allSeasons
  const now = currentSeason()
  const yearOptions = Array.from({ length: now.year + 2 - 1960 + 1 }, (_, i) => now.year + 2 - i)

  // Infinite scroll: load the next page when the sentinel scrolls into view.
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = sentinel.current
    if (!el || !hasNext || loading || error) return
    const io = new IntersectionObserver((e) => e[0].isIntersecting && loadMore(), { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [hasNext, loading, error, loadMore])

  const closeModal = useCallback(() => setSelectedId(null), [])

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-zinc-950/85 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <a href="/" className="mr-2 text-lg font-bold tracking-tight">
            <span className="text-pink-400">Anime</span>Season
          </a>
          <div className="relative min-w-60 flex-1">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่ออนิเมะ (อังกฤษ / โรมาจิ / ญี่ปุ่น)…"
              className="w-full rounded-lg bg-zinc-900 px-4 py-2 pl-9 text-sm ring-1 ring-white/10 placeholder:text-zinc-500 focus:outline-none focus:ring-pink-400"
            />
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">⌕</span>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={filters.allSeasons}
              onChange={(e) => update({ allSeasons: e.target.checked })}
              className="accent-pink-400"
            />
            ค้นหาทุกซีซั่น
          </label>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {/* Season navigation */}
        <section className={`mb-5 ${searchingAll ? 'pointer-events-none opacity-40' : ''}`}>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => update(shiftSeason(filters.season, filters.year, -1))}
              className="rounded-lg bg-zinc-900 px-3 py-2 text-sm ring-1 ring-white/10 hover:bg-zinc-800"
              aria-label="ซีซั่นก่อนหน้า"
            >
              ‹
            </button>
            <div className="flex overflow-hidden rounded-lg ring-1 ring-white/10">
              {SEASONS.map((s) => (
                <button
                  key={s}
                  onClick={() => update({ season: s })}
                  title={SEASON_LABEL[s]}
                  className={`px-3 py-2 text-sm transition ${filters.season === s ? 'bg-pink-500 font-semibold text-white' : 'bg-zinc-900 hover:bg-zinc-800'}`}
                >
                  {SEASON_SHORT[s]}
                </button>
              ))}
            </div>
            <select
              value={filters.year}
              onChange={(e) => update({ year: Number(e.target.value) })}
              className="rounded-lg bg-zinc-900 px-3 py-2 text-sm ring-1 ring-white/10"
              aria-label="ปี"
            >
              {yearOptions.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
            <button
              onClick={() => update(shiftSeason(filters.season, filters.year, 1))}
              className="rounded-lg bg-zinc-900 px-3 py-2 text-sm ring-1 ring-white/10 hover:bg-zinc-800"
              aria-label="ซีซั่นถัดไป"
            >
              ›
            </button>
            {(filters.season !== now.season || filters.year !== now.year) && (
              <button onClick={() => update(now)} className="text-xs text-pink-300 underline">
                กลับซีซั่นปัจจุบัน
              </button>
            )}
          </div>
        </section>

        {/* Filters */}
        <section className="mb-6 flex flex-wrap gap-2 text-sm">
          <Select value={filters.genre} onChange={(genre) => update({ genre })} label="แนว">
            <option value="">ทุกแนว</option>
            {genres.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </Select>
          <Select value={filters.format} onChange={(format) => update({ format })} label="รูปแบบ">
            <option value="">ทุกรูปแบบ</option>
            {Object.entries(FORMATS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={filters.sort} onChange={(sort) => update({ sort })} label="เรียงตาม">
            {Object.entries(SORTS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          {(filters.genre || filters.format || filters.q) && (
            <button
              onClick={() => {
                setSearch('')
                update({ genre: '', format: '', q: '' })
              }}
              className="px-2 text-xs text-zinc-400 underline"
            >
              ล้างตัวกรอง
            </button>
          )}
        </section>

        <h1 className="mb-4 text-xl font-bold">
          {filters.q.trim() ? (
            <>
              ผลการค้นหา “{filters.q.trim()}”{' '}
              <span className="text-sm font-normal text-zinc-400">
                {searchingAll ? 'ในทุกซีซั่น' : `ใน ${filters.season} ${filters.year}`}
              </span>
            </>
          ) : (
            <>
              อนิเมะ {SEASON_SHORT[filters.season]} {filters.year}{' '}
              <span className="text-sm font-normal text-zinc-400">{SEASON_LABEL[filters.season]}</span>
            </>
          )}
        </h1>

        {error && (
          <div className="mb-6 rounded-lg bg-red-500/10 p-4 text-sm text-red-300 ring-1 ring-red-500/30">
            เกิดข้อผิดพลาด: {error}{' '}
            <button onClick={retry} className="ml-2 underline">
              ลองใหม่
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((a, i) => (
            <AnimeCard
              key={a.id}
              anime={a}
              rank={!filters.q.trim() && filters.sort === 'POPULARITY_DESC' ? i + 1 : undefined}
              showSeason={searchingAll}
              onSelect={setSelectedId}
            />
          ))}
          {loading && Array.from({ length: 12 }, (_, i) => <CardSkeleton key={`s${i}`} />)}
        </div>

        {!loading && !error && items.length === 0 && (
          <p className="py-20 text-center text-zinc-500">ไม่พบอนิเมะที่ตรงกับเงื่อนไข</p>
        )}
        <div ref={sentinel} className="h-10" />
      </main>

      <footer className="border-t border-white/5 py-6 text-center text-xs text-zinc-500">
        ข้อมูลจาก{' '}
        <a href="https://anilist.co" target="_blank" rel="noopener noreferrer" className="underline">
          AniList
        </a>
      </footer>

      {selectedId && <AnimeModal id={selectedId} onClose={closeModal} onSelect={setSelectedId} />}
    </div>
  )
}

function Select({
  value,
  onChange,
  label,
  children,
}: {
  value: string
  onChange: (v: string) => void
  label: string
  children: React.ReactNode
}) {
  return (
    <label className="flex items-center gap-2 rounded-lg bg-zinc-900 py-1 pl-3 pr-1 ring-1 ring-white/10">
      <span className="text-xs text-zinc-500">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="bg-transparent py-1 pr-2 focus:outline-none">
        {children}
      </select>
    </label>
  )
}
