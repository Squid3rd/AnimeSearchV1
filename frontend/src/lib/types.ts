export type Season = 'WINTER' | 'SPRING' | 'SUMMER' | 'FALL'

export interface Title {
  romaji: string
  english: string | null
  native: string | null
}

export interface FuzzyDate {
  year: number | null
  month: number | null
  day: number | null
}

export interface Anime {
  id: number
  idMal: number | null
  title: Title
  coverImage: { large: string; extraLarge: string; color: string | null }
  bannerImage: string | null
  format: string | null
  status: string | null
  episodes: number | null
  duration: number | null
  season: Season | null
  seasonYear: number | null
  averageScore: number | null
  popularity: number
  favourites: number
  genres: string[]
  studios: { nodes: { name: string }[] }
  nextAiringEpisode: { airingAt: number; episode: number } | null
  startDate: FuzzyDate
}

export interface AnimeDetail extends Anime {
  description: string | null
  synonyms: string[]
  source: string | null
  siteUrl: string
  meanScore: number | null
  endDate: FuzzyDate
  trailer: { id: string; site: string } | null
  tags: { name: string; rank: number; isMediaSpoiler: boolean }[]
  externalLinks: { site: string; url: string; type: string }[]
  allStudios: { nodes: { name: string; isAnimationStudio: boolean }[] }
  characters: {
    edges: { role: string; node: { id: number; name: { full: string }; image: { medium: string } } }[]
  }
  relations: {
    edges: {
      relationType: string
      node: {
        id: number
        type: string
        format: string | null
        title: { romaji: string; english: string | null }
        coverImage: { medium: string }
      }
    }[]
  }
}

export interface PageResult {
  pageInfo: { currentPage: number; hasNextPage: boolean; perPage: number }
  media: Anime[]
}

export interface Filters {
  season: Season
  year: number
  q: string
  allSeasons: boolean // search across every season instead of the selected one
  genre: string
  format: string
  sort: string
}
