import os

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

TMDB_API_KEY = os.getenv("TMDB_API_KEY")
TMDB_BASE_URL = "https://api.themoviedb.org/3"

app = FastAPI(title="Movies TMDB Proxy")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten to frontend domain in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/api/search/movie")
async def search_movie(query: str):
    if not TMDB_API_KEY:
        raise HTTPException(status_code=500, detail="TMDB_API_KEY not configured")
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{TMDB_BASE_URL}/search/movie",
            params={"query": query, "include_adult": "true"},
            headers={
                "accept": "application/json",
                "Authorization": f"Bearer {TMDB_API_KEY}",
            },
        )
    if response.status_code != 200:
        raise HTTPException(status_code=response.status_code, detail="TMDB API error")
    return response.json()


@app.get("/api/movie/{movie_id}/credits")
async def get_credits(movie_id: str):
    if not TMDB_API_KEY:
        raise HTTPException(status_code=500, detail="TMDB_API_KEY not configured")
    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{TMDB_BASE_URL}/movie/{movie_id}/credits",
            headers={
                "accept": "application/json",
                "Authorization": f"Bearer {TMDB_API_KEY}",
            },
        )
    if response.status_code != 200:
        raise HTTPException(status_code=response.status_code, detail="TMDB API error")
    return response.json()
