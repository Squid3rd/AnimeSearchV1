# AnimeSearchV1

รวบรวมอนิเมะทุกเรื่องในแต่ละซีซั่น (Winter / Spring / Summer / Fall) เรียงตามความนิยม
พร้อมค้นหา กรองตามแนว/รูปแบบ และดูรายละเอียดแต่ละเรื่อง ข้อมูลจาก [AniList](https://anilist.co) (ไม่ต้องใช้ API key)

**Stack:** Go Fiber (backend) + React + Vite + TypeScript + Tailwind CSS v4 (frontend)

## โครงสร้าง

```
backend/            Go Fiber API — proxy + cache ไปยัง AniList GraphQL
  main.go
  internal/anilist  GraphQL client และ queries
  internal/api      HTTP handlers
  internal/cache    in-memory TTL cache (30 นาที) กันโดน rate limit
frontend/           React app
  src/App.tsx       หน้าหลัก: เลือกซีซั่น, ค้นหา, ตัวกรอง, infinite scroll
  src/components/   AnimeCard, AnimeModal (รายละเอียด)
  src/lib/          api client, hooks, types, formatters
```

## รันตอนพัฒนา

ต้องมี Go 1.22+ และ Node 20+

```bash
# terminal 1 — backend (http://localhost:8080)
cd backend
go run .

# terminal 2 — frontend (http://localhost:5173, proxy /api ไปที่ :8080)
cd frontend
npm install
npm run dev
```

## รันแบบ production (เซิร์ฟเวอร์เดียว)

```bash
cd frontend && npm run build      # สร้าง frontend/dist
cd ../backend && go run .         # เสิร์ฟทั้ง API และหน้าเว็บที่ http://localhost:8080
```

## API

| Method | Path | คำอธิบาย |
|---|---|---|
| GET | `/api/anime?season=FALL&year=2026` | อนิเมะในซีซั่นนั้น |
| GET | `/api/anime?q=frieren` | ค้นหาทุกซีซั่น (ใส่ `season`+`year` ด้วยเพื่อค้นในซีซั่นเดียว) |
| | พารามิเตอร์เสริม: `genre`, `format` (TV, MOVIE, ONA, …), `sort` (POPULARITY_DESC, SCORE_DESC, TRENDING_DESC, FAVOURITES_DESC, START_DATE, TITLE_ROMAJI), `page` | |
| GET | `/api/anime/:id` | รายละเอียด (เรื่องย่อ, ตัวละคร, ภาคที่เกี่ยวข้อง, ลิงก์สตรีมมิ่ง) |
| GET | `/api/genres` | รายชื่อแนว |
| GET | `/api/health` | health check |

## Environment variables (backend)

| ตัวแปร | ค่าเริ่มต้น |
|---|---|
| `PORT` | `8080` |
| `STATIC_DIR` | `../frontend/dist` |
| `CORS_ORIGINS` | `http://localhost:5173` |

## หมายเหตุ

- ซีซั่นนับตามรอบออกอากาศ: Winter = ม.ค.–มี.ค., Spring = เม.ย.–มิ.ย., Summer = ก.ค.–ก.ย., Fall = ต.ค.–ธ.ค.
- AniList จำกัด ~90 requests/นาที — backend cache ผลลัพธ์ไว้ 30 นาที และตอบ 503 พร้อม `Retry-After` ถ้าโดนจำกัด
- `pageInfo.total` ของ AniList ไม่แม่นยำ จึงใช้ `hasNextPage` สำหรับการโหลดเพิ่ม
- กรองเนื้อหา 18+ ออก (`isAdult: false`)
