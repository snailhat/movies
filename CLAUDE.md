# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this project is

`movies` is a collection of tools for answering questions about movies and TV shows (snailhat org, production), currently migrating from Streamlit to a React frontend + Python backend proxy.

**During migration (parallel run):**
- **Old app**: Streamlit multi-page app at movies.snailhat.com, deployed on Fly.io as `movie-app-amber-glitter-2593` (region `lhr`). Python 3.11, uv, ruff.
- **New app**: React frontend (TypeScript + bun + Vite + MUI) at movies.snailhat.com (GitHub Pages, DNS cutover pending) + Python FastAPI backend proxy at api.movies.snailhat.com (Fly.io), holding `TMDB_API_KEY` server-side.

**License**: GPL-3.0.

## Commands

All run from the repo root:

| Task | Command |
|------|---------|
| Lint (all) | `make lint` |
| Lint backend | `make lint-backend` |
| Lint frontend | `make lint-frontend` |
| Run backend dev | `make dev-backend` (uv run uvicorn main:app --reload, in `backend/`) |
| Run frontend dev | `make dev-frontend` (bun run dev, in `frontend/`) |
| Run all dev | `make dev` (runs both backends concurrently) |
| Build frontend | `make build-frontend` (bun run build, in `frontend/`) |
| Deploy backend | `make deploy-backend` (fly deploy, in `backend/`) |
| Install backend deps | `uv add <pkg>` / `uv lock` in `backend/` |
| Install frontend deps | `bun add <pkg>` / `bun install --frozen-lockfile` in `frontend/` |
| Run backend tests | `uv run pytest` in `backend/` |
| Run frontend tests | `bun run test` in `frontend/` |

Backend tests: `uv run pytest` (in `backend/`).
Frontend tests: `bun run test` (in `frontend/`).
To run a single backend test: `uv run pytest test_main.py::test_health`.
To run a single frontend test: `bun run test src/App.test.tsx`.

CI on push runs lint + test for both frontend and backend. A deploy job runs on main after checks pass.

## Architecture

**New stack (in progress):**
- `backend/main.py` — FastAPI app. Endpoints: `/health`, `/api/search/movie`, `/api/movie/{id}/credits`. Proxies TMDB API with `TMDB_API_KEY` from env (Fly secrets). CORS enabled.
- `backend/pyproject.toml` + `backend/uv.lock` — fastapi, httpx, python-dotenv, uvicorn; dev: pytest, ruff.
- `backend/Dockerfile` — multistage: uv venv → slim python:3.11-slim, non-root user (`appuser`), port 8080.
- `backend/fly.toml` — Fly.io app `movies-backend`, region `lhr`, port 8080.
- `backend/test_main.py` — pytest tests.

- `frontend/` — React 19 + TypeScript + Vite + MUI + Emotion + react-router-dom.
  - `frontend/src/main.tsx` — entry, renders `App` inside `BrowserRouter`.
  - `frontend/src/App.tsx` — routes: `/` → Home, `/age` → Age, `/compare` → Compare.
  - `frontend/src/pages/Home.tsx` — home page.
  - `frontend/src/pages/Age.tsx` — "How old were they?" (stub).
  - `frontend/src/pages/Compare.tsx` — compares cast/crew of two movies via backend API.
  - `frontend/src/services/api.ts` — API client calling `/api/*` endpoints.
  - `frontend/src/theme.ts` — MUI dark theme.
  - `frontend/src/vite-env.d.ts` — Vite env type declarations.
  - `frontend/src/App.test.tsx` + `setupTests.ts` — vitest + testing-library tests.
  - `frontend/public/manifest.json` — PWA manifest (192+512px icons, standalone display).
  - `frontend/package.json` + `bun.lock` — deps managed by bun.
  - `frontend/vite.config.ts` — dev server on port 3000, proxies `/api` to `http://localhost:8080`.
  - `frontend/biome.json` — formatter + linter (single toolchain).
  - `frontend/tsconfig.json` — strict TypeScript.

**Old stack (still running during migration):**
- `Home.py` — Streamlit entry point.
- `pages/Age.py`, `pages/Compare.py` — Streamlit pages.
- `pyproject.toml` + `uv.lock` — streamlit, pandas, requests, python-dotenv; dev: ruff.
- `Dockerfile` — Streamlit Dockerfile (unchanged).
- `fly.toml` — Streamlit Fly.io config (unchanged, port 8501).
- `.github/workflows/main.yml` — CI (being extended for new stack).

**DNS:**
- `movies.snailhat.com` → currently Streamlit; will switch to React frontend (GitHub Pages) when ready.
- `api.movies.snailhat.com` → FastAPI backend proxy on Fly.io.

## Conventions

- All migration work happens on branch `feat/migrate-react-backend-proxy` off `main`.
- PR targeting `main` with green checks before merging (per workspace git workflow).
- Keep changes to this repo only — no shared code, configs, or dependencies with sibling repos under `~/Documents/code/repos/`.
- Frontend: TypeScript strict, biome for format+lint, vitest for tests.
- Backend: Python 3.11, ruff for lint, pytest for tests.
- `TMDB_API_KEY` must never be committed — set via `fly secrets set` for backend; `.env` (gitignored) for local backend dev.
