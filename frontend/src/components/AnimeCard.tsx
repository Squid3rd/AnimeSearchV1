import { airingIn, compact, displayTitle, FORMATS } from '../lib/format'
import type { Anime } from '../lib/types'

interface Props {
  anime: Anime
  rank?: number
  showSeason?: boolean
  onSelect: (id: number) => void
}

export function AnimeCard({ anime: a, rank, showSeason, onSelect }: Props) {
  const title = displayTitle(a)
  const studio = a.studios.nodes[0]?.name
  return (
    <button
      type="button"
      onClick={() => onSelect(a.id)}
      className="group flex flex-col overflow-hidden rounded-xl bg-zinc-900 text-left ring-1 ring-white/5 transition hover:-translate-y-1 hover:ring-white/20 focus-visible:outline-2 focus-visible:outline-pink-400"
      style={{ ['--accent' as string]: a.coverImage.color ?? '#f472b6' }}
    >
      <div className="relative aspect-[2/3] overflow-hidden bg-zinc-800">
        <img
          src={a.coverImage.large}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        {rank !== undefined && (
          <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-bold backdrop-blur">
            #{rank}
          </span>
        )}
        {a.averageScore != null && (
          <span className="absolute right-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-semibold text-amber-300 backdrop-blur">
            ★ {a.averageScore}%
          </span>
        )}
        {a.nextAiringEpisode && (
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 to-transparent px-2 pb-1.5 pt-6 text-[11px] text-zinc-200">
            EP {a.nextAiringEpisode.episode} · {airingIn(a.nextAiringEpisode.airingAt)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug group-hover:text-[var(--accent)]" title={title}>
          {title}
        </h3>
        <p className="line-clamp-1 text-xs text-zinc-400">
          {[
            a.format && FORMATS[a.format],
            a.episodes && `${a.episodes} ตอน`,
            studio,
            showSeason && a.season && `${a.season} ${a.seasonYear}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <div className="mt-auto flex flex-wrap gap-1 pt-1">
          {a.genres.slice(0, 3).map((g) => (
            <span key={g} className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-zinc-300">
              {g}
            </span>
          ))}
        </div>
        <p className="text-[11px] text-zinc-500">♥ {compact(a.popularity)} คนติดตาม</p>
      </div>
    </button>
  )
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl bg-zinc-900 ring-1 ring-white/5">
      <div className="aspect-[2/3] bg-zinc-800" />
      <div className="space-y-2 p-3">
        <div className="h-3 rounded bg-zinc-800" />
        <div className="h-3 w-2/3 rounded bg-zinc-800" />
      </div>
    </div>
  )
}
