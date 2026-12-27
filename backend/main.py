import asyncio
import os
from datetime import date

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Path
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

TMDB_API_KEY = os.getenv("TMDB_API_KEY")
TMDB_BASE_URL = "https://api.themoviedb.org/3"
TMDB_TIMEOUT = 30.0
TMDB_CONCURRENCY = 8

app = FastAPI(title="Movies TMDB Proxy")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten to frontend domain in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _tmdb_headers() -> dict[str, str]:
    if not TMDB_API_KEY:
        raise HTTPException(status_code=500, detail="TMDB_API_KEY not configured")
    return {
        "accept": "application/json",
        "Authorization": f"Bearer {TMDB_API_KEY}",
    }


async def _tmdb_json(client: httpx.AsyncClient, path: str, params: dict | None = None):
    response = await client.get(
        f"{TMDB_BASE_URL}{path}",
        params=params,
        headers=_tmdb_headers(),
    )
    if response.status_code != 200:
        raise HTTPException(status_code=response.status_code, detail="TMDB API error")
    return response.json()


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/api/search/movie")
async def search_movie(query: str):
    async with httpx.AsyncClient(timeout=TMDB_TIMEOUT) as client:
        return await _tmdb_json(
            client,
            "/search/movie",
            params={"query": query, "include_adult": "true"},
        )


@app.get("/api/search/tv")
async def search_tv(query: str):
    async with httpx.AsyncClient(timeout=TMDB_TIMEOUT) as client:
        return await _tmdb_json(client, "/search/tv", params={"query": query})


@app.get("/api/movie/{movie_id}/credits")
async def get_credits(movie_id: str):
    async with httpx.AsyncClient(timeout=TMDB_TIMEOUT) as client:
        return await _tmdb_json(client, f"/movie/{movie_id}/credits")


@app.get("/api/tv/{tv_id}/aggregate_credits")
async def tv_aggregate_credits(tv_id: str = Path(...)):
    async with httpx.AsyncClient(timeout=TMDB_TIMEOUT) as client:
        return await _tmdb_json(client, f"/tv/{tv_id}/aggregate_credits")


def _age_at(birthday: str | None, on: str | None) -> int | None:
    if not birthday or not on:
        return None
    try:
        born = date.fromisoformat(birthday)
        when = date.fromisoformat(on)
    except ValueError:
        return None
    age = when.year - born.year - ((when.month, when.day) < (born.month, born.day))
    return max(age, 0)


async def _fetch_people(person_ids: list[int]) -> dict[int, dict]:
    async with httpx.AsyncClient(timeout=TMDB_TIMEOUT) as client:
        semaphore = asyncio.Semaphore(TMDB_CONCURRENCY)

        async def _one(person_id: int):
            async with semaphore:
                data = await _tmdb_json(client, f"/person/{person_id}")
            return person_id, {
                "id": data.get("id"),
                "name": data.get("name"),
                "birthday": data.get("birthday"),
                "profile_path": data.get("profile_path"),
            }

        results = await asyncio.gather(*[_one(pid) for pid in person_ids])
    return dict(results)


def _unique_person_ids(credits: dict) -> list[int]:
    seen: set[int] = set()
    ids: list[int] = []
    for member in (*credits.get("cast", []), *credits.get("crew", [])):
        person_id = member.get("id")
        if person_id is not None and person_id not in seen:
            seen.add(person_id)
            ids.append(person_id)
    return ids


def _build_ages_response(
    title_source: dict,
    credits: dict,
    on_date: str | None,
    people: dict[int, dict],
):
    cast = []
    for member in credits.get("cast", []):
        person = people.get(member.get("id"))
        if person is None:
            continue
        cast.append(
            {
                "id": person["id"],
                "name": person["name"],
                "character": member.get("character"),
                "birthday": person["birthday"],
                "age": _age_at(person["birthday"], on_date),
                "profile_path": person.get("profile_path") or member.get("profile_path"),
                "order": member.get("order", 0),
            }
        )
    cast.sort(key=lambda member: member["order"])

    crew = []
    for member in credits.get("crew", []):
        person = people.get(member.get("id"))
        if person is None:
            continue
        crew.append(
            {
                "id": person["id"],
                "name": person["name"],
                "job": member.get("job"),
                "department": member.get("department"),
                "birthday": person["birthday"],
                "age": _age_at(person["birthday"], on_date),
                "profile_path": person.get("profile_path") or member.get("profile_path"),
            }
        )

    return {
        "id": title_source.get("id"),
        "title": title_source.get("title") or title_source.get("name"),
        "release_date": title_source.get("release_date"),
        "first_air_date": title_source.get("first_air_date"),
        "cast": cast,
        "crew": crew,
    }


@app.get("/api/movie/{movie_id}/ages")
async def movie_ages(movie_id: str = Path(...)):
    async with httpx.AsyncClient(timeout=TMDB_TIMEOUT) as client:
        movie, credits = await asyncio.gather(
            _tmdb_json(client, f"/movie/{movie_id}"),
            _tmdb_json(client, f"/movie/{movie_id}/credits"),
        )
    people = await _fetch_people(_unique_person_ids(credits))
    return _build_ages_response(movie, credits, movie.get("release_date"), people)


@app.get("/api/tv/{tv_id}/ages")
async def tv_ages(tv_id: str = Path(...)):
    async with httpx.AsyncClient(timeout=TMDB_TIMEOUT) as client:
        show, credits = await asyncio.gather(
            _tmdb_json(client, f"/tv/{tv_id}"),
            _tmdb_json(client, f"/tv/{tv_id}/aggregate_credits"),
        )
    people = await _fetch_people(_unique_person_ids(credits))
    return _build_ages_response(show, credits, show.get("first_air_date"), people)
