package anilist

// Fields shared by list results (season browse + search).
const mediaListFields = `
  id
  idMal
  title { romaji english native }
  coverImage { large extraLarge color }
  bannerImage
  format
  status
  episodes
  duration
  season
  seasonYear
  averageScore
  popularity
  favourites
  genres
  studios(isMain: true) { nodes { name } }
  nextAiringEpisode { airingAt episode }
  startDate { year month day }
`

// ListQuery browses anime. All variables are optional; AniList ignores the
// ones that are omitted, so the same query serves both "season" and "search".
const ListQuery = `
query ($page: Int, $perPage: Int, $season: MediaSeason, $year: Int, $search: String,
       $genre: String, $format: MediaFormat, $sort: [MediaSort]) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { total currentPage lastPage hasNextPage perPage }
    media(type: ANIME, isAdult: false, season: $season, seasonYear: $year,
          search: $search, genre: $genre, format: $format, sort: $sort) {
      ` + mediaListFields + `
    }
  }
}`

const DetailQuery = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    ` + mediaListFields + `
    description(asHtml: false)
    synonyms
    source
    siteUrl
    meanScore
    endDate { year month day }
    trailer { id site }
    tags { name rank isMediaSpoiler }
    externalLinks { site url type }
    allStudios: studios { nodes { name isAnimationStudio } }
    characters(sort: [ROLE, FAVOURITES_DESC], perPage: 12) {
      edges {
        role
        node { id name { full } image { medium } }
      }
    }
    relations {
      edges {
        relationType
        node { id type format title { romaji english } coverImage { medium } }
      }
    }
  }
}`

const GenresQuery = `query { GenreCollection }`
