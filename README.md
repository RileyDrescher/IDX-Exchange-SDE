# IDX Exchange – Property Browser

A full-stack real estate site for browsing about 55,000 California listings. Users can filter by city, ZIP, price, beds and baths, sort results, page through them, open a detail page with a photo gallery, map and open houses, and save favorites.

![Listings page](docs/screenshot.png)

---

## Contents

1. [Tech stack](#tech-stack)
2. [Local setup](#local-setup-from-a-fresh-machine)
3. [Running tests and lint](#running-tests-and-lint)
4. [Architecture](#architecture)
5. [API reference](#api-reference)
6. [Database schema](#database-schema)
7. [Git workflow](#git-workflow)
8. [Known issues and future improvements](#known-issues-and-future-improvements)

---

## Tech stack

| Layer | Technology | Version |
|---|---|---|
| Frontend | React | 19.3 |
| | React Router | 6.30 |
| | Create React App (react-scripts) | 5.0.1 |
| | PropTypes | 15.8 |
| Backend | Node.js | 18 or newer |
| | Express | 5.2 |
| | mysql2 (promise pool) | 3.24 |
| | dotenv / cors | 18.0 / 2.8 |
| Database | MySQL in Docker | 8.x |
| Testing | Jest + React Testing Library (frontend) | 27 / 16.3 |
| | Jest + Supertest (backend) | 29.7 / 7.3 |
| Tooling | ESLint (CRA config), nodemon | — / 3.1 |

---

## Local setup from a fresh machine

### 1. Install the tools

- **Node.js 18+** (LTS) from https://nodejs.org. Check with `node -v`.
- **Docker Desktop** from https://www.docker.com/products/docker-desktop. Start it and wait until it says "running".
- **Git** from https://git-scm.com.

### 2. Clone the repository

```bash
git clone https://github.com/RileyDrescher/IDX-Exchange-SDE.git
cd IDX-Exchange-SDE
```

### 3. Get the database dumps

The data is not in the repository (the dumps are about 800 MB). Get these files from the internship shared drive and put them in a folder outside the repo, for example `~/idx-data/`:

- `rets_property.sql` (listings, ~660 MB)
- `rets_openhouse.sql` (open houses, ~27 MB)

### 4. Start MySQL and load the data

Pick a password and use it everywhere `change-me` appears below.

```bash
# Create and start the database container
docker run --name idx-mysql -e MYSQL_ROOT_PASSWORD=change-me -e MYSQL_DATABASE=rets -p 3306:3306 -d mysql:8

# Wait ~20 seconds for MySQL to start, then copy the dumps in and import them
docker cp ~/idx-data/rets_property.sql idx-mysql:/tmp/
docker cp ~/idx-data/rets_openhouse.sql idx-mysql:/tmp/
docker exec idx-mysql sh -c "mysql -uroot -pchange-me rets < /tmp/rets_property.sql"
docker exec idx-mysql sh -c "mysql -uroot -pchange-me rets < /tmp/rets_openhouse.sql"
```

The property import takes a few minutes. Then add the performance indexes (see [docs/week9-performance.md](docs/week9-performance.md) for why):

```bash
docker exec -i idx-mysql mysql -uroot -pchange-me rets -e "
CREATE INDEX idx_contract_date    ON rets_property (ListingContractDate);
CREATE INDEX idx_sqft             ON rets_property (LM_Int2_3);
CREATE INDEX idx_beds_baths_price ON rets_property (L_Keyword2, LM_Dec_3, L_SystemPrice);
CREATE INDEX idx_city_price       ON rets_property (L_City, L_SystemPrice);"
```

Check it worked: `docker exec idx-mysql mysql -uroot -pchange-me rets -e "SELECT COUNT(*) FROM rets_property;"` should print about 55,000.

> Later, after a restart, you only need `docker start idx-mysql`.

### 5. Configure and start the backend

```bash
cd backend
cp .env.example .env        # Windows PowerShell: copy .env.example .env
```

Edit `backend/.env` and set `DB_PASSWORD` to the password from step 4. Then:

```bash
npm install
npm run dev
```

You should see `Server running on port 5000`. Open http://localhost:5000/api/health and check it says `"database": "connected"`.

### 6. Configure and start the frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env.development.local    # Windows: copy .env.example .env.development.local
npm install
npm start
```

The site opens at http://localhost:3000. The Google Maps key in `.env.development.local` is optional; without it the detail page shows "Map unavailable".

### Troubleshooting

| Problem | Fix |
|---|---|
| Listings page says "Couldn't load properties" | The backend isn't running, or isn't on port 5000. Check the backend terminal. |
| `/api/health` says `disconnected` | Docker isn't running, the container is stopped (`docker start idx-mysql`), or `DB_PASSWORD` in `backend/.env` is wrong. |
| `port 3306 is already allocated` | Another MySQL is running on your machine. Stop it, or use `-p 3307:3306` and set `DB_PORT=3307`. |
| Sorting by date or square feet takes seconds | The indexes from step 4 are missing. |

---

## Running tests and lint

| Folder | Command | What it does |
|---|---|---|
| `backend/` | `npm test` | Jest + Supertest. The database is mocked, so Docker isn't needed. |
| `backend/` | `npm run test:coverage` | Same, with a coverage report. Fails if `routes/` is under 70%. |
| `frontend/` | `npm test` | Jest + React Testing Library in watch mode. |
| `frontend/` | `npm run test:coverage` | One run with coverage. Fails if `components/` is under 70%. |
| `frontend/` | `npm run lint` | ESLint; fails on any error **or** warning. |

Current coverage: `backend/routes/properties.js` 100%; `frontend/src/components/` 99% (PropertyFilters, Pagination and PropertyCard at 100%).

---

## Architecture

```
 Browser ──► React app (:3000) ──/api/* proxy──► Express API (:5000) ──► MySQL (:3306, Docker)
               │                                   │
               └─ favorites in localStorage        └─ request logger: method, URL, status, ms
```

- In development, `frontend/src/setupProxy.js` forwards every `/api/*` request to port 5000, so the frontend calls relative URLs and there are no CORS issues.
- The backend uses parameterized queries for every value and a whitelist for sortable column names.
- Favorites are stored in the browser (`localStorage`), not the database, because there are no user accounts yet.

### Folder structure

```
backend/
  server.js              Express app: middleware, request logger, routes, health check
  db.js                  MySQL connection pool (settings from .env)
  routes/properties.js   /api/properties list, detail and open houses
  tests/                 Route, sorting and logger tests (database mocked)

frontend/src/
  index.js               Entry point
  App.js                 Router, header, error boundary, routes
  App.css / index.css    Design tokens and all styles
  api/client.js          fetch wrappers for every endpoint
  components/            Reusable UI (cards, filters, pagination, gallery, map, ...)
  hooks/useFavorites.js  Favorites shared across components, saved in localStorage
  pages/                 One component per route: Listings, PropertyDetail, Favorites
  utils/                 Pure helpers: formatting, photo parsing, PropTypes shapes

docs/                    Performance notes and the README screenshot
.github/                 Pull request template
```

Tests sit next to the file they test, e.g. `PropertyCard.test.js` beside `PropertyCard.js`.

### Frontend routes

| Path | Page |
|---|---|
| `/` | Listings: filters, sort, results grid, pagination |
| `/property/:id` | Property details, gallery, map, open houses |
| `/favorites` | Saved properties |

---

## API reference

Base URL: `http://localhost:5000`. All responses are JSON. Errors always look like `{ "error": "message" }`.

### `GET /api/health`

Checks that the API can reach the database.

```bash
curl http://localhost:5000/api/health
```

**200**
```json
{ "status": "ok", "database": "connected" }
```
**500** when MySQL is unreachable: `{ "status": "error", "database": "disconnected" }`

---

### `GET /api/properties`

Lists properties with optional filters, sorting and pagination.

| Query param | Type | Default | Notes |
|---|---|---|---|
| `limit` | integer 1–100 | 20 | Rows per page |
| `offset` | integer ≥ 0 | 0 | Rows to skip (page 2 = offset 20) |
| `city` | string | — | Exact match, surrounding spaces ignored |
| `zipcode` | string | — | Exact match |
| `minPrice` | number ≥ 0 | — | `L_SystemPrice >= minPrice` |
| `maxPrice` | number ≥ 0 | — | `L_SystemPrice <= maxPrice` |
| `beds` | integer ≥ 0 | — | Exact number of bedrooms |
| `baths` | number ≥ 0 | — | Exact number of bathrooms |
| `sortBy` | `L_SystemPrice`, `ListingContractDate`, `LM_Int2_3`, `L_Keyword2` | `id` | Price, date listed, square feet, bedrooms |
| `sortOrder` | `asc` or `desc` | `asc` | Only used with `sortBy` |

Listings with a missing value in the sort column always come last.

```bash
curl "http://localhost:5000/api/properties?sortBy=L_SystemPrice&sortOrder=asc&limit=1"
```

**200** (each result is a full `rets_property` row; most of its 120+ fields are trimmed here)
```json
{
  "total": 55212,
  "limit": 1,
  "offset": 0,
  "results": [
    {
      "id": 10630,
      "L_ListingID": "1108680934",
      "L_DisplayId": "1108680934",
      "L_Address": "5017 Lawai Road Alley",
      "L_City": "Other",
      "L_State": "CA",
      "L_Zip": "96756",
      "L_Type_": "Timeshare",
      "L_SystemPrice": 100,
      "L_Keyword2": 1,
      "LM_Dec_3": "1.0",
      "LM_Int2_3": 500,
      "ListingContractDate": "2025-03-08T05:00:00.000Z",
      "L_Status": "Active"
    }
  ]
}
```

With filters, e.g. `?city=Irvine` returns `"total": 723`.

**400** for any invalid parameter, for example `?limit=500`:
```json
{ "error": "limit must be an integer between 1 and 100" }
```
Other 400 messages: `offset must be a non-negative integer`, `minPrice must be a non-negative number`, `maxPrice must be a non-negative number`, `beds must be a non-negative integer`, `baths must be a non-negative integer`, `sortBy must be one of: L_SystemPrice, ListingContractDate, LM_Int2_3, L_Keyword2`, `sortOrder must be 'asc' or 'desc'`.

**500** `{ "error": "Failed to fetch properties" }`

---

### `GET /api/properties/:id`

Returns one property by its `id`.

```bash
curl http://localhost:5000/api/properties/53
```

**200** — a full `rets_property` row (trimmed here):
```json
{
  "id": 53,
  "L_Address": "1461 Laurel Way",
  "L_City": "Beverly Hills",
  "L_State": "CA",
  "L_Zip": "90210",
  "L_SystemPrice": 3950000,
  "L_Keyword2": 4,
  "LM_Dec_3": "5.0",
  "LM_Int2_3": 3677,
  "L_Photos": "[\"https://...\", \"https://...\"]"
}
```

**400** `{ "error": "Property ID must be a valid positive integer" }` — for `abc`, `0`, `-1`, `1.5`, `07`, or anything above 2147483647.
**404** `{ "error": "Property with ID 999999 was not found" }`
**500** `{ "error": "Failed to fetch property" }`

---

### `GET /api/properties/:id/openhouses`

Returns the property's open houses, soonest first. Returns `[]` when there are none.

```bash
curl http://localhost:5000/api/properties/53/openhouses
```

**200** (shape of the response; values are illustrative)
```json
[
  {
    "id": 9021,
    "L_ListingID": "SR26098765",
    "OpenHouseDate": "2026-12-05T05:00:00.000Z",
    "OH_StartTime": "13:00:00",
    "OH_EndTime": "16:00:00",
    "all_data": "{\"OpenHouseRemarks\":\"Bring ID\", ...}"
  }
]
```

**400** invalid id (same rules as above) · **404** unknown property · **500** `{ "error": "Failed to fetch open houses" }`

---

## Database schema

Database `rets`, two tables used by the app.

### `rets_property` — one row per listing (~55,000 rows, 120+ columns)

| Column | Type | Meaning |
|---|---|---|
| `id` | INT, primary key | Internal id used in URLs |
| `L_ListingID` | VARCHAR | MLS listing id — links to `rets_openhouse` |
| `L_DisplayId` | VARCHAR | MLS number shown to users |
| `L_Address`, `L_City`, `L_State`, `L_Zip` | VARCHAR | Location |
| `L_SystemPrice` | INT | Price in dollars |
| `L_Keyword2` | INT | Bedrooms |
| `LM_Dec_3` | DECIMAL(4,1) | Bathrooms (arrives as a string, e.g. `"2.5"`) |
| `LM_Int2_3` | INT | Finished square feet |
| `ListingContractDate` | DATE | Date listed |
| `L_Type_`, `L_Status` | VARCHAR | Property type, listing status |
| `LMD_MP_Latitude`, `LMD_MP_Longitude` | DECIMAL | Map coordinates |
| `L_Photos` | TEXT | JSON array of photo URLs |
| `L_Remarks` | TEXT | Description (full-text indexed) |

Indexes: primary key `id`; `L_ListingID`, `L_City`, `L_Zip`, `L_DisplayId`, `L_Type_`; full-text on `L_Remarks`; plus the four indexes from setup step 4.

### `rets_openhouse` — one row per open-house event (~13,000 rows)

| Column | Type | Meaning |
|---|---|---|
| `id` | INT, primary key | |
| `L_ListingID` | VARCHAR | MLS listing id of the property |
| `OpenHouseDate` | DATE | Day of the open house |
| `OH_StartTime`, `OH_EndTime` | TIME | Start and end time |
| `all_data` | LONGTEXT | Raw MLS JSON (remarks are read from here) |

### Relationship

`rets_property.L_ListingID` 1 ── * `rets_openhouse.L_ListingID`

A property has zero or more open houses. There is no foreign key in the dump, so the API looks up the property's `L_ListingID` first and then queries `rets_openhouse` with it.

---

## Git workflow

- `main` — stable code, only updated through a pull request from `develop`.
- `develop` — integration branch; feature branches start here and merge back here.
- Branch names: `feat/...`, `fix/...`, `refactor/...`, `test/...`, `docs/...`, `chore/...`
- Commit messages: `type(scope): short description`, e.g. `fix(pagination): reset to page 1 when filters change`.
- Every pull request uses [.github/pull_request_template.md](.github/pull_request_template.md).

---

## Known issues and future improvements

### Known issues

- **Beds/baths filters are exact matches.** "3 beds" returns exactly 3. An "at least" option would need a different index, because a range on beds stops MySQL from using the composite index for baths and price.
- **Some listings have `0` square feet** instead of an empty value, so "Square Feet: Smallest" starts with zeros. This is a data quality issue in the MLS feed.
- **Indexes live outside the code.** The performance indexes are created by hand (setup step 4) and aren't in the SQL dumps, so a fresh database without them is slow to sort.
- **City search needs the exact city name.** Capitalization doesn't matter ("irvine" works), but "Irvine CA" or a typo returns nothing.
- **Favorites are per browser.** They're stored in `localStorage`, so they don't follow a user to another device and are lost if browser data is cleared.
- **`http-proxy-middleware` is not listed** in `frontend/package.json`; `setupProxy.js` works only because Create React App installs it indirectly.
- **The gallery's main image opens the lightbox on click only**, not with the keyboard.
- **Create React App is deprecated.** It still works, but it no longer gets updates.

### Future improvements

- User accounts, with favorites saved in a `favorites` table
- "At least" matching for beds and baths, plus property type and status filters
- Fuzzy city search with autocomplete
- Store filters, sort and page in the URL so results can be shared and the back button works
- A database migration script that creates the indexes automatically
- Migrate from Create React App to Vite
- Deploy with Docker Compose (database, API and frontend together)
