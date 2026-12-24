<div align="center">

# 🌸 AnimeSeason

**รวมอนิเมะทุกเรื่องในแต่ละซีซั่น เรียงตามความนิยม ค้นหาได้ทันที**

*Browse every anime of every season — ranked by popularity, searchable, no API key required.*

![Go](https://img.shields.io/badge/Go-1.25+-00ADD8?logo=go&logoColor=white)
![Fiber](https://img.shields.io/badge/Fiber-v2-00ACD7?logo=go&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![AniList](https://img.shields.io/badge/data-AniList-02A9FF?logo=anilist&logoColor=white)

<img src="docs/screenshots/season.png" alt="หน้ารวมอนิเมะ Fall 2026 เรียงตามความนิยม" width="900" />

</div>

---

## ✨ ฟีเจอร์

| | |
|---|---|
| 📅 **เลือกซีซั่น** | สลับ Winter / Spring / Summer / Fall ได้ทันที กด ‹ › เพื่อเลื่อนซีซั่น ย้อนดูได้ถึงปี 1960 |
| 🏆 **จัดอันดับความนิยม** | แสดงทุกเรื่องในซีซั่นพร้อมอันดับ #1, #2… เลื่อนลงแล้วโหลดเพิ่มเอง |
| 🔍 **ค้นหา** | ค้นได้ทั้งชื่ออังกฤษ โรมาจิ และญี่ปุ่น ค้นในซีซั่นเดียว หรือค้นทุกซีซั่นก็ได้ |
| 🎛️ **ตัวกรองและการเรียง** | กรองตามแนวและรูปแบบ (TV, Movie, ONA…) เรียงตามความนิยม คะแนน กำลังมาแรง วันฉาย หรือชื่อ |
| ⏰ **ตอนถัดไป** | การ์ดบอกว่าตอนถัดไปจะฉายในอีกกี่วันกี่ชั่วโมง |
| 📖 **หน้ารายละเอียด** | มีเรื่องย่อ ตัวละคร แท็ก (ซ่อนสปอยล์ได้) ภาคที่เกี่ยวข้อง ตัวอย่าง และลิงก์เว็บสตรีมมิ่ง |
| 🔗 **แชร์ลิงก์ได้** | ตัวกรองและเรื่องที่เปิดอยู่เก็บไว้ใน URL ส่งลิงก์ให้เพื่อนแล้วเห็นหน้าเดียวกัน |
| ⚡ **โหลดเร็ว** | backend cache ผลลัพธ์ 30 นาที ไม่ต้องยิง AniList ซ้ำ |

## 📸 ภาพหน้าจอ

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/search.png" alt="ค้นหา one piece ในทุกซีซั่น" /></td>
    <td width="50%"><img src="docs/screenshots/detail.png" alt="หน้ารายละเอียด Frieren" /></td>
  </tr>
  <tr>
    <td align="center"><b>ค้นหาข้ามซีซั่น</b></td>
    <td align="center"><b>หน้ารายละเอียด</b></td>
  </tr>
</table>

## 🚀 เริ่มใช้งาน

**ต้องมี:** [Go](https://go.dev/dl/) 1.25 ขึ้นไป และ [Node.js](https://nodejs.org/) 20 ขึ้นไป

```bash
git clone https://github.com/Squid3rd/AnimeSearchV1.git
cd AnimeSearchV1
```

### โหมดพัฒนา (hot reload)

เปิดสอง terminal

```bash
# terminal 1 — API ที่ http://localhost:8080
cd backend
go run .
```

```bash
# terminal 2 — เว็บที่ http://localhost:5173
cd frontend
npm install
npm run dev
```

Vite จะส่งต่อ request ที่ขึ้นต้นด้วย `/api` ไปที่ backend ให้เอง

### โหมด production (เซิร์ฟเวอร์เดียว)

```bash
cd frontend && npm install && npm run build   # สร้าง frontend/dist
cd ../backend && go build -o animeapi . && ./animeapi
```

เปิด http://localhost:8080 ได้เลย Go จะเสิร์ฟทั้ง API และหน้าเว็บ

## 🏗️ สถาปัตยกรรม

```mermaid
flowchart LR
    U[🧑 เบราว์เซอร์<br/>React + Tailwind] -->|/api/*| B[Go Fiber]
    B --> C{cache<br/>30 นาที}
    C -->|HIT| B
    C -->|MISS| A[(AniList<br/>GraphQL API)]
    A --> C
```

**ไม่มี database** ข้อมูลทั้งหมดดึงสดจาก AniList ส่วน backend ทำหน้าที่สามอย่าง

1. **ตรวจ input** ทุกพารามิเตอร์ต้องอยู่ใน whitelist ก่อนส่งต่อ
2. **Cache** เก็บผลในหน่วยความจำ ลดจำนวนครั้งที่เรียก AniList (จำกัดราว 90 ครั้ง/นาที)
3. **ปรับรูปข้อมูล** เช่น แปลงเรื่องย่อจาก HTML เป็นข้อความธรรมดา และตัดแนว 18+ ออก

```
AnimeSearchV1/
├── backend/
│   ├── main.go                 # Fiber server, middleware, serve static
│   └── internal/
│       ├── anilist/            # GraphQL client + queries
│       ├── api/                # HTTP handlers + validation
│       └── cache/              # in-memory TTL cache
├── frontend/
│   └── src/
│       ├── App.tsx             # หน้าหลัก: ซีซั่น, ค้นหา, ตัวกรอง, infinite scroll
│       ├── components/         # AnimeCard, AnimeModal
│       └── lib/                # api client, hooks, types, formatters
└── docs/screenshots/
```

## 📡 API

| Method | Endpoint | คำอธิบาย |
|---|---|---|
| `GET` | `/api/anime` | รายการอนิเมะตามซีซั่นหรือคำค้น |
| `GET` | `/api/anime/:id` | รายละเอียดหนึ่งเรื่อง |
| `GET` | `/api/genres` | รายชื่อแนวทั้งหมด |
| `GET` | `/api/health` | health check |

<details>
<summary><b>พารามิเตอร์ของ <code>/api/anime</code></b></summary>

| พารามิเตอร์ | ค่าที่รับ | หมายเหตุ |
|---|---|---|
| `season` | `WINTER` `SPRING` `SUMMER` `FALL` | ต้องใส่คู่กับ `year` |
| `year` | `1940` ถึงปีปัจจุบัน + 2 | |
| `q` | ข้อความ ไม่เกิน 100 ตัวอักษร | ถ้าไม่ใส่ season จะค้นทุกซีซั่น |
| `genre` | เช่น `Action`, `Romance` | ดูทั้งหมดจาก `/api/genres` |
| `format` | `TV` `TV_SHORT` `MOVIE` `SPECIAL` `OVA` `ONA` `MUSIC` | |
| `sort` | `POPULARITY_DESC` (ค่าเริ่มต้น) `SCORE_DESC` `TRENDING_DESC` `FAVOURITES_DESC` `START_DATE` `START_DATE_DESC` `TITLE_ROMAJI` | ตอนค้นหาโดยไม่ระบุ sort จะเรียงตามความตรงกับคำค้น |
| `page` | `1`–`500` | หน้าละ 30 เรื่อง |

ต้องมีอย่างน้อย `season`+`year` หรือ `q` อย่างใดอย่างหนึ่ง

</details>

<details>
<summary><b>ตัวอย่าง</b></summary>

```bash
# อนิเมะ Fall 2026 เรียงตามความนิยม
curl "http://localhost:8080/api/anime?season=FALL&year=2026"

# ค้นหาทุกซีซั่น
curl "http://localhost:8080/api/anime?q=frieren"

# ภาพยนตร์แนว Romance ใน Spring 2025 เรียงตามคะแนน
curl "http://localhost:8080/api/anime?season=SPRING&year=2025&format=MOVIE&genre=Romance&sort=SCORE_DESC"
```

```jsonc
{
  "pageInfo": { "currentPage": 1, "hasNextPage": true, "perPage": 30 },
  "media": [
    {
      "id": 154587,
      "title": { "romaji": "Sousou no Frieren", "english": "Frieren: Beyond Journey's End" },
      "averageScore": 90,
      "popularity": 510300,
      "genres": ["Adventure", "Drama", "Fantasy"]
      // ...
    }
  ]
}
```

Error ทุกตัวตอบเป็น `{ "error": "ข้อความ" }` ได้แก่ `400` input ไม่ถูกต้อง, `502` AniList ตอบผิดพลาด, `503` โดน rate limit (มี header `Retry-After` บอกเวลาให้รอ)

</details>

## ⚙️ ตั้งค่า

ตั้งผ่าน environment variable ของ backend

| ตัวแปร | ค่าเริ่มต้น | คำอธิบาย |
|---|---|---|
| `PORT` | `8080` | พอร์ตของ server |
| `STATIC_DIR` | `../frontend/dist` | โฟลเดอร์หน้าเว็บที่ build แล้ว ถ้าไม่มีโฟลเดอร์นี้จะเปิดแค่ API |
| `CORS_ORIGINS` | `http://localhost:5173` | origin ที่อนุญาตให้เรียก API คั่นด้วย `,` |

## 📝 หมายเหตุ

- **นับซีซั่นตามรอบออกอากาศ** Winter = ม.ค.–มี.ค., Spring = เม.ย.–มิ.ย., Summer = ก.ค.–ก.ย., Fall = ต.ค.–ธ.ค.
- **ไม่แสดงจำนวนเรื่องทั้งหมด** เพราะ `pageInfo.total` ที่ AniList ส่งมาในหน้าแรกไม่แม่นยำ จึงใช้ `hasNextPage` ตัดสินว่าจะโหลดหน้าถัดไปหรือไม่
- **ไม่มีเนื้อหา 18+** ทุก query ส่ง `isAdult: false`
- **Cache อยู่ในหน่วยความจำ** รีสตาร์ท server แล้วจะหายหมด

## 🗺️ แผนต่อไป

- [ ] Watchlist เก็บเรื่องที่อยากดู
- [ ] ตารางฉายรายวัน
- [ ] ตัวเลือกซ่อนภาคต่อ ให้เหลือแต่เรื่องใหม่
- [ ] ชื่อและเรื่องย่อภาษาไทย
- [ ] Dockerfile สำหรับ deploy

## 🙏 ขอบคุณ

ข้อมูลอนิเมะทั้งหมดจาก **[AniList](https://anilist.co)** ผ่าน [AniList GraphQL API](https://docs.anilist.co/) โปรเจกต์นี้ไม่มีส่วนเกี่ยวข้องกับ AniList ภาพปกและภาพตัวละครเป็นลิขสิทธิ์ของเจ้าของผลงาน
