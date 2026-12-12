# MarketLens — Competitor & Market Research Intelligence Platform

Built for **BASIXERA TECH** (Online Internship – Project Assignment 01).

MarketLens centralizes competitor tracking, public website metadata extraction, side-by-side service/technology comparisons, research notes, market gap opportunities, live analytics dashboards, and PDF/CSV report generation.

---

## Architecture & Tech Stack

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + Recharts (`client/`)
- **Backend API:** Node.js + Express.js + TypeScript + Zod + PDFKit (`server/`)
- **Database & ORM:** Prisma ORM (`server/prisma/schema.prisma` for zero-config local SQLite dev, plus `server/prisma/schema.postgresql.prisma` + `docker-compose.yml` for PostgreSQL / Render deployment)
- **Website Metadata Extractor:** Python + BeautifulSoup + Requests (`extractor/extract.py`) with strict URL validation, SSRF protection, timeouts, and safe error handling (never bypasses logins or paywalls)

---

## Key Features Implemented

1. **Executive Dashboard (`/`)** — Live KPI counts, Industry Distribution chart, Service Coverage chart, recent research findings, and top opportunities calculated dynamically from stored database records.
2. **Competitor Profiles (`/competitors`, `/competitors/:id`)** — Searchable & filterable directory (by name, industry, service, technology, location), Table/Grid views, clearly badged **Sample** records, and detailed company dossiers.
3. **Public Website Metadata Extraction** — Built into the Add/Edit Competitor modal; calls Python + BeautifulSoup to retrieve `<title>` and `<meta name="description">` safely, handling invalid, offline, or restricted URLs gracefully.
4. **Service & Technology Comparison Matrix (`/compare`)** — Compare 2–5 competitors side by side across profile metadata, service offerings, technology areas, and latest research observations, with a "Highlight differences only" toggle.
5. **Research Workspace (`/research`)** — Chronological log of findings, observations, source URLs, dates, and category tags with multi-criteria filters (competitor, industry, service, tech trend, date range).
6. **Opportunity Register (`/opportunities`)** — Track identified market gaps, potential BASIXERA TECH services, priority/status, and linked research evidence.
7. **Industry & Trend Categories (`/categories`)** — Manage Industries, Service Categories, and Technology Trends with live usage counts.
8. **Reports & Export Studio (`/reports`)** — Select specific competitors, research findings, and opportunities, preview the editorial layout in real time, and export as **PDF** or **CSV**.

---

## Local Setup & Usage

### Prerequisites
- Node.js 20+ and npm
- Python 3.10+

### 1. Install Dependencies
```bash
# Root, backend, and frontend
npm install
npm --prefix server install
npm --prefix client install

# Python extractor virtual environment
cd extractor
python3 -m venv .venv
.venv/bin/pip install beautifulsoup4 requests
cd ..
```

### 2. Initialize Database & Seed Sample Data
```bash
npm --prefix server run db:generate
npm run db:push
npm run db:seed
```
> Sample records created by the seed script are marked `isSample: true` and clearly display a **Sample** badge across the UI.

### 3. Run Development Servers
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000`

---

## Switching to PostgreSQL (Production / Render)

1. Start PostgreSQL locally via `docker compose up -d` (or provision a Render PostgreSQL instance).
2. Copy `server/prisma/schema.postgresql.prisma` to `server/prisma/schema.prisma`.
3. Update `server/.env` with your PostgreSQL `DATABASE_URL`:
   ```env
   DATABASE_URL="postgresql://marketlens:marketlens_dev_password@localhost:5432/marketlens?schema=public"
   ```
4. Run `npm --prefix server run db:generate && npm run db:push && npm run db:seed`.
5. Build for production:
   ```bash
   npm run build
   npm start
   ```
