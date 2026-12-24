import { useEffect, useState } from 'react'
import { fetchAnime } from '../lib/api'
import { compact, displayTitle, formatDate, FORMATS, STATUS_LABEL } from '../lib/format'
import type { AnimeDetail } from '../lib/types'

interface Props {
  id: number
  onClose: () => void
  onSelect: (id: number) => void
}

export function AnimeModal({ id, onClose, onSelect }: Props) {
  const [data, setData] = useState<AnimeDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showSpoilers, setShowSpoilers] = useState(false)

  useEffect(() => {
    const ctrl = new AbortController()
    setData(null)
    setError(null)
    fetchAnime(id, ctrl.signal)
      .then(setData)
      .catch((e: Error) => e.name !== 'AbortError' && setError(e.message))
    return () => ctrl.abort()
  }, [id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/80 p-0 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden bg-zinc-900 ring-1 ring-white/10 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-lg hover:bg-black/80"
          aria-label="ปิด"
        >
          ✕
        </button>

        {error && <p className="p-10 text-center text-red-400">โหลดข้อมูลไม่สำเร็จ: {error}</p>}
        {!data && !error && <div className="h-96 animate-pulse bg-zinc-800" />}
        {data && <Detail a={data} showSpoilers={showSpoilers} setShowSpoilers={setShowSpoilers} onSelect={onSelect} />}
      </div>
    </div>
  )
}

function Detail({
  a,
  showSpoilers,
  setShowSpoilers,
  onSelect,
}: {
  a: AnimeDetail
  showSpoilers: boolean
  setShowSpoilers: (v: boolean) => void
  onSelect: (id: number) => void
}) {
  const studios = a.allStudios.nodes.filter((s) => s.isAnimationStudio).map((s) => s.name)
  const tags = a.tags.filter((t) => showSpoilers || !t.isMediaSpoiler).slice(0, 15)
  const hasSpoilers = a.tags.some((t) => t.isMediaSpoiler)
  const streaming = a.externalLinks.filter((l) => l.type === 'STREAMING')
  const relations = a.relations.edges.filter((r) => r.node.type === 'ANIME')

  return (
    <>
      <div className="relative h-40 bg-zinc-800 sm:h-56">
        {a.bannerImage && <img src={a.bannerImage} alt="" className="h-full w-full object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/40 to-transparent" />
      </div>

      <div className="relative -mt-24 flex flex-col gap-6 px-5 pb-8 sm:flex-row sm:px-8">
        <div className="shrink-0">
          <img
            src={a.coverImage.extraLarge}
            alt=""
            className="w-36 rounded-lg shadow-2xl ring-1 ring-white/10 sm:w-48"
          />
          <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs sm:grid-cols-1">
            <Info k="คะแนน" v={a.averageScore != null ? `★ ${a.averageScore}%` : '—'} />
            <Info k="ผู้ติดตาม" v={compact(a.popularity)} />
            <Info k="รูปแบบ" v={a.format ? FORMATS[a.format] : '—'} />
            <Info k="จำนวนตอน" v={a.episodes ? `${a.episodes} ตอน${a.duration ? ` × ${a.duration} นาที` : ''}` : '—'} />
            <Info k="สถานะ" v={a.status ? STATUS_LABEL[a.status] ?? a.status : '—'} />
            <Info k="เริ่มฉาย" v={formatDate(a.startDate)} />
            <Info k="ซีซั่น" v={a.season ? `${a.season} ${a.seasonYear}` : '—'} />
            <Info k="สตูดิโอ" v={studios.join(', ') || '—'} />
            <Info k="ต้นฉบับ" v={a.source?.replaceAll('_', ' ').toLowerCase() ?? '—'} />
          </dl>
        </div>

        <div className="min-w-0 flex-1 sm:pt-24">
          <h2 className="text-2xl font-bold leading-tight">{displayTitle(a)}</h2>
          <p className="mt-1 text-sm text-zinc-400">
            {a.title.romaji}
            {a.title.native && ` · ${a.title.native}`}
          </p>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {a.genres.map((g) => (
              <span key={g} className="rounded-full bg-pink-500/15 px-2.5 py-0.5 text-xs text-pink-300">
                {g}
              </span>
            ))}
          </div>

          {a.description && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-zinc-300">{a.description}</p>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            {a.trailer?.site === 'youtube' && (
              <LinkBtn href={`https://www.youtube.com/watch?v=${a.trailer.id}`}>▶ ดูตัวอย่าง</LinkBtn>
            )}
            <LinkBtn href={a.siteUrl}>AniList</LinkBtn>
            {a.idMal && <LinkBtn href={`https://myanimelist.net/anime/${a.idMal}`}>MyAnimeList</LinkBtn>}
            {streaming.map((l) => (
              <LinkBtn key={l.url} href={l.url}>
                {l.site}
              </LinkBtn>
            ))}
          </div>

          {tags.length > 0 && (
            <Section title="แท็ก">
              <div className="flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <span
                    key={t.name}
                    className={`rounded px-2 py-0.5 text-xs ${t.isMediaSpoiler ? 'bg-red-500/15 text-red-300' : 'bg-white/5 text-zinc-300'}`}
                  >
                    {t.name} <span className="text-zinc-500">{t.rank}%</span>
                  </span>
                ))}
                {hasSpoilers && (
                  <button onClick={() => setShowSpoilers(!showSpoilers)} className="text-xs text-zinc-400 underline">
                    {showSpoilers ? 'ซ่อนสปอยล์' : 'แสดงแท็กสปอยล์'}
                  </button>
                )}
              </div>
            </Section>
          )}

          {a.characters.edges.length > 0 && (
            <Section title="ตัวละคร">
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {a.characters.edges.map((c) => (
                  <div key={c.node.id} className="text-center">
                    <img src={c.node.image.medium} alt="" loading="lazy" className="aspect-[3/4] w-full rounded-md object-cover" />
                    <p className="mt-1 line-clamp-2 text-[11px] leading-tight">{c.node.name.full}</p>
                    <p className="text-[10px] text-zinc-500">{c.role === 'MAIN' ? 'ตัวหลัก' : 'ตัวรอง'}</p>
                  </div>
                ))}
              </div>
            </Section>
          )}

          {relations.length > 0 && (
            <Section title="ภาคที่เกี่ยวข้อง">
              <div className="flex gap-3 overflow-x-auto pb-2">
                {relations.map((r) => (
                  <button
                    key={r.node.id}
                    onClick={() => onSelect(r.node.id)}
                    className="w-24 shrink-0 text-left hover:opacity-80"
                  >
                    <img src={r.node.coverImage.medium} alt="" loading="lazy" className="aspect-[2/3] w-full rounded-md object-cover" />
                    <p className="mt-1 text-[10px] uppercase text-pink-300">{r.relationType.replaceAll('_', ' ')}</p>
                    <p className="line-clamp-2 text-[11px] leading-tight">{r.node.title.english || r.node.title.romaji}</p>
                  </button>
                ))}
              </div>
            </Section>
          )}
        </div>
      </div>
    </>
  )
}

const Info = ({ k, v }: { k: string; v: string }) => (
  <div>
    <dt className="text-zinc-500">{k}</dt>
    <dd className="capitalize text-zinc-200">{v}</dd>
  </div>
)

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-6">
    <h3 className="mb-2 text-sm font-semibold text-zinc-300">{title}</h3>
    {children}
  </section>
)

const LinkBtn = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20"
  >
    {children}
  </a>
)
