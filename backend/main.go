package main

import (
	"log"
	"os"
	"time"

	"github.com/Squid3rd/AnimeSearchV1/backend/internal/anilist"
	"github.com/Squid3rd/AnimeSearchV1/backend/internal/api"
	"github.com/Squid3rd/AnimeSearchV1/backend/internal/cache"
	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/compress"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
)

func main() {
	port := getenv("PORT", "8080")
	staticDir := getenv("STATIC_DIR", "../frontend/dist")

	app := fiber.New(fiber.Config{AppName: "AnimeSearch API"})
	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(compress.New())
	app.Use(cors.New(cors.Config{AllowOrigins: getenv("CORS_ORIGINS", "http://localhost:5173")}))

	h := api.New(anilist.New(), cache.New(30*time.Minute))
	apiGroup := app.Group("/api")
	apiGroup.Get("/health", func(c *fiber.Ctx) error { return c.JSON(fiber.Map{"ok": true}) })
	h.Register(apiGroup)

	// In production, serve the built React app from the same server.
	if _, err := os.Stat(staticDir); err == nil {
		app.Static("/", staticDir)
		app.Get("/*", func(c *fiber.Ctx) error { return c.SendFile(staticDir + "/index.html") })
		log.Printf("serving frontend from %s", staticDir)
	}

	log.Fatal(app.Listen(":" + port))
}

func getenv(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
