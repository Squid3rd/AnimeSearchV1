import type { Anime, Season } from './types'

export const SEASONS: Season[] = ['WINTER', 'SPRING', 'SUMMER', 'FALL']

export const SEASON_LABEL: Record<Season, string> = {
  WINTER: 'ฤดูหนาว (ม.ค.–มี.ค.)',
  SPRING: 'ฤดูใบไม้ผลิ (เม.ย.–มิ.ย.)',
  SUMMER: 'ฤดูร้อน (ก.ค.–ก.ย.)',
  FALL: 'ฤดูใบไม้ร่วง (ต.ค.–ธ.ค.)',
}

export const SEASON_SHORT: Record<Season, string> = {
  WINTER: '❄️ Winter',
  SPRING: '🌸 Spring',
  SUMMER: '☀️ Summer',
  FALL: '🍁 Fall',
}

export const FORMATS: Record<string, string> = {
  TV: 'TV',
  TV_SHORT: 'TV Short',
  MOVIE: 'Movie',
  SPECIAL: 'Special',
  OVA: 'OVA',
  ONA: 'ONA',
  MUSIC: 'Music',
}

export const SORTS: Record<string, string> = {
  POPULARITY_DESC: 'ยอดนิยม',
  SCORE_DESC: 'คะแนนสูงสุด',
  TRENDING_DESC: 'กำลังมาแรง',
  FAVOURITES_DESC: 'ถูกใจมากสุด',
  START_DATE: 'วันฉาย (เก่า→ใหม่)',
  TITLE_ROMAJI: 'ชื่อ A–Z',
}

export const STATUS_LABEL: Record<string, string> = {
  FINISHED: 'จบแล้ว',
  RELEASING: 'กำลังฉาย',
  NOT_YET_RELEASED: 'ยังไม่ฉาย',
  CANCELLED: 'ยกเลิก',
  HIATUS: 'พักฉาย',
}

/** Broadcast-cour season for a given date (Jan–Mar = Winter, …). */
export function currentSeason(d = new Date()): { season: Season; year: number } {
  return { season: SEASONS[Math.floor(d.getMonth() / 3)], year: d.getFullYear() }
}

export function shiftSeason(season: Season, year: number, delta: number) {
  const idx = SEASONS.indexOf(season) + delta
  const y = year + Math.floor(idx / 4)
  return { season: SEASONS[((idx % 4) + 4) % 4], year: y }
}

export const displayTitle = (a: Pick<Anime, 'title'>) => a.title.english || a.title.romaji

export const compact = (n: number) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)

export function airingIn(airingAt: number): string {
  const s = airingAt - Date.now() / 1000
  if (s <= 0) return 'ฉายแล้ว'
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  if (d > 0) return `อีก ${d} วัน ${h} ชม.`
  const m = Math.floor((s % 3600) / 60)
  return `อีก ${h} ชม. ${m} นาที`
}

export function formatDate(d: { year: number | null; month: number | null; day: number | null }) {
  if (!d.year) return '—'
  if (!d.month) return String(d.year)
  return new Date(d.year, d.month - 1, d.day ?? 1).toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'short',
    ...(d.day ? { day: 'numeric' } : {}),
  })
}
