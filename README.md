# EcoPulse

**Small Actions. Massive Impact.**

EcoPulse is a full-stack, responsive sustainability awareness, UN SDG education, AI-assisted habit-tracking, and community-impact platform built with React, TypeScript, Tailwind CSS, Express, Prisma, PostgreSQL, Recharts, Leaflet, and Google Gemini.

## Quick Start (Local Development)

1. Install Node.js 20 or later.
2. Install dependencies:
   ```sh
   npm install
   ```
3. Copy `.env.example` to `.env` and configure your credentials:
   - `DATABASE_URL`: PostgreSQL connection string
   - `GEMINI_API_KEY`: Google Gemini API key (stays on the backend only)
   - `JWT_SECRET`: Long random secret for signing JWTs
   - `CLIENT_ORIGIN`: Frontend origin (default `http://localhost:5173`)
   - `PORT`: Backend port (default `4000`)
4. Run database migrations and seed all 17 UN SDGs, published environmental factors, badges, challenges, and clearly marked sample demo data:
   ```sh
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
5. Start both the backend API and Vite dev server:
   ```sh
   npm run server:dev
   npm run dev
   ```

> **Note:** If PostgreSQL is not yet running, you can still browse **EcoPulse Discover** (Landing page, About, How It Works, all 17 UN SDGs, SDG Quiz, Ripple Simulator) and click **Preview Interactive Demo Mode** on the Login page to explore the dashboard.

## Scripts

- `npm run dev` — Start Vite frontend dev server (with `/api` proxy to port 4000)
- `npm run build` — Build production frontend bundle to `dist/`
- `npm run server` — Start Express API server (`server/src/server.ts`)
- `npm run server:dev` — Start Express API server with watch mode
- `npm test` — Run Vitest unit & integration tests (`tests/`)
- `npm run db:generate` — Generate Prisma Client
- `npm run db:migrate` — Apply Prisma migrations
- `npm run db:seed` — Seed SDGs, factors, badges, challenges, and demo records

## Environmental Impact Methodology

Gemini parses natural-language activity descriptions into structured JSON, but **never** invents final environmental savings. All CO₂e, water, waste, and energy estimates are calculated on the backend (`server/src/services/impactEngine.ts`) using conservative, versioned, published conversion factors (UK DESNZ/DEFRA, US EPA WaterSense/WARM, UNEP, IEA, Poore & Nemecek). Activities without a matching verified factor are marked as estimate unavailable.

## Deployment

- **Frontend:** Run `npm run build` and deploy `dist/` to Cloudflare Pages or any static host with SPA fallback (`/* -> /index.html`). Set `VITE_API_URL` if the API is hosted on a separate domain.
- **Backend:** Deploy the Node/Express server (`npm run server`) with a managed PostgreSQL database and set `DATABASE_URL`, `GEMINI_API_KEY`, `JWT_SECRET`, `CLIENT_ORIGIN`, and `PORT`.
