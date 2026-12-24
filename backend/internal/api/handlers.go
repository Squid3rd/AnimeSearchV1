// Package api wires HTTP handlers that proxy (and cache) AniList queries.
package api

import (
	"context"
	"encoding/json"
	"errors"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/Squid3rd/AnimeSearchV1/backend/internal/anilist"
	"github.com/Squid3rd/AnimeSearchV1/backend/internal/cache"
	"github.com/gofiber/fiber/v2"
)

type Handler struct {
	al    *anilist.Client
	cache *cache.Cache
}

func New(al *anilist.Client, c *cache.Cache) *Handler {
	return &Handler{al: al, cache: c}
}

func (h *Handler) Register(r fiber.Router) {
	r.Get("/anime", h.listAnime)
	r.Get("/anime/:id", h.getAnime)
	r.Get("/genres", h.genres)
}

var (
	validSeasons = map[string]bool{"WINTER": true, "SPRING": true, "SUMMER": true, "FALL": true}
	validFormats = map[string]bool{
		"TV": true, "TV_SHORT": true, "MOVIE": true, "SPECIAL": true, "OVA": true, "ONA": true, "MUSIC": true,
	}
	validSorts = map[string]bool{
		"POPULARITY_DESC": true, "SCORE_DESC": true, "TRENDING_DESC": true,
		"FAVOURITES_DESC": true, "START_DATE_DESC": true, "START_DATE": true, "TITLE_ROMAJI": true,
	}
	genreRe = regexp.MustCompile(`^[A-Za-z\- ]{1,40}$`)
)

// GET /api/anime?season=FALL&year=2026&q=&genre=&format=&sort=&page=
//
// - With season+year: browse that season.
// - With q only: search across all seasons.
// - Both: search inside that season.
func (h *Handler) listAnime(c *fiber.Ctx) error {
	vars := map[string]any{"perPage": 30}

	page, err := strconv.Atoi(c.Query("page", "1"))
	if err != nil || page < 1 || page > 500 {
		return badRequest(c, "invalid page")
	}
	vars["page"] = page

	season := strings.ToUpper(c.Query("season"))
	yearStr := c.Query("year")
	if season != "" {
		if !validSeasons[season] {
			return badRequest(c, "invalid season")
		}
		vars["season"] = season
	}
	if yearStr != "" {
		year, err := strconv.Atoi(yearStr)
		if err != nil || year < 1940 || year > time.Now().Year()+2 {
			return badRequest(c, "invalid year")
		}
		vars["year"] = year
	}

	q := strings.TrimSpace(c.Query("q"))
	if len(q) > 100 {
		return badRequest(c, "query too long")
	}
	if q != "" {
		vars["search"] = q
	}

	if season == "" && q == "" {
		return badRequest(c, "provide season+year or q")
	}

	if g := c.Query("genre"); g != "" {
		if !genreRe.MatchString(g) {
			return badRequest(c, "invalid genre")
		}
		vars["genre"] = g
	}
	if f := strings.ToUpper(c.Query("format")); f != "" {
		if !validFormats[f] {
			return badRequest(c, "invalid format")
		}
		vars["format"] = f
	}

	sort := strings.ToUpper(c.Query("sort", "POPULARITY_DESC"))
	if !validSorts[sort] {
		return badRequest(c, "invalid sort")
	}
	if q != "" && sort == "POPULARITY_DESC" && c.Query("sort") == "" {
		// When searching without an explicit sort, best match first.
		vars["sort"] = []string{"SEARCH_MATCH", "POPULARITY_DESC"}
	} else {
		vars["sort"] = []string{sort}
	}

	return h.cachedQuery(c, anilist.ListQuery, vars, func(data json.RawMessage) (any, error) {
		var out struct {
			Page json.RawMessage `json:"Page"`
		}
		err := json.Unmarshal(data, &out)
		return out.Page, err
	})
}

// GET /api/anime/:id
func (h *Handler) getAnime(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil || id <= 0 {
		return badRequest(c, "invalid id")
	}
	return h.cachedQuery(c, anilist.DetailQuery, map[string]any{"id": id}, func(data json.RawMessage) (any, error) {
		var out struct {
			Media map[string]any `json:"Media"`
		}
		if err := json.Unmarshal(data, &out); err != nil {
			return nil, err
		}
		if d, ok := out.Media["description"].(string); ok {
			out.Media["description"] = cleanDescription(d)
		}
		return out.Media, nil
	})
}

// GET /api/genres
func (h *Handler) genres(c *fiber.Ctx) error {
	return h.cachedQuery(c, anilist.GenresQuery, nil, func(data json.RawMessage) (any, error) {
		var out struct {
			GenreCollection []string `json:"GenreCollection"`
		}
		if err := json.Unmarshal(data, &out); err != nil {
			return nil, err
		}
		// Exclude adult genre from the picker.
		genres := make([]string, 0, len(out.GenreCollection))
		for _, g := range out.GenreCollection {
			if g != "Hentai" {
				genres = append(genres, g)
			}
		}
		return genres, nil
	})
}

// cachedQuery runs a query through the cache, transforms the result, and writes JSON.
func (h *Handler) cachedQuery(c *fiber.Ctx, query string, vars map[string]any, transform func(json.RawMessage) (any, error)) error {
	keyBytes, _ := json.Marshal(vars)
	key := query + "|" + string(keyBytes)

	c.Set(fiber.HeaderContentType, fiber.MIMEApplicationJSON)
	if cached, ok := h.cache.Get(key); ok {
		c.Set("X-Cache", "HIT")
		return c.Send(cached)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Second)
	defer cancel()

	data, err := h.al.Query(ctx, query, vars)
	if err != nil {
		if errors.Is(err, anilist.ErrRateLimited) {
			c.Set("Retry-After", "60")
			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{
				"error": "AniList rate limit reached, please try again in a minute",
			})
		}
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": err.Error()})
	}

	result, err := transform(data)
	if err != nil {
		return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{"error": "unexpected upstream response"})
	}
	body, err := json.Marshal(result)
	if err != nil {
		return err
	}
	h.cache.Set(key, body)
	c.Set("X-Cache", "MISS")
	return c.Send(body)
}

var (
	brRe  = regexp.MustCompile(`(?i)<br\s*/?>`)
	tagRe = regexp.MustCompile(`<[^>]+>`)
)

// cleanDescription turns AniList's lightly-HTML'd description into plain text.
func cleanDescription(s string) string {
	s = brRe.ReplaceAllString(s, "\n")
	s = tagRe.ReplaceAllString(s, "")
	s = strings.NewReplacer("&quot;", `"`, "&amp;", "&", "&#039;", "'", "&lt;", "<", "&gt;", ">").Replace(s)
	for strings.Contains(s, "\n\n\n") {
		s = strings.ReplaceAll(s, "\n\n\n", "\n\n")
	}
	return strings.TrimSpace(s)
}

func badRequest(c *fiber.Ctx, msg string) error {
	return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"error": msg})
}
