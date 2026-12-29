from unittest.mock import AsyncMock, MagicMock, patch

from fastapi.testclient import TestClient

import main
from main import app

main.TMDB_API_KEY = "test-key"

client = TestClient(app)


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def _make_response(json_data, status_code=200):
    response = MagicMock()
    response.status_code = status_code
    response.json.return_value = json_data
    return response


def _fake_client(responses):
    fake_client = MagicMock()
    fake_client.__aenter__ = AsyncMock(return_value=fake_client)
    fake_client.__aexit__ = AsyncMock(return_value=False)
    fake_client.get = AsyncMock(side_effect=responses)
    return fake_client


@patch("main.httpx.AsyncClient")
def test_search_tv(mock_client_class):
    mock_client = _fake_client(
        [_make_response({"page": 1, "results": [], "total_pages": 1, "total_results": 0})]
    )
    mock_client_class.return_value = mock_client

    response = client.get("/api/search/tv?query=seinfeld")
    assert response.status_code == 200
    assert response.json() == {"page": 1, "results": [], "total_pages": 1, "total_results": 0}
    _, kwargs = mock_client.get.call_args
    assert kwargs["params"] == {"query": "seinfeld"}


@patch("main.httpx.AsyncClient")
def test_movie_ages(mock_client_class):
    movie = {"id": 550, "title": "Fight Club", "release_date": "1999-10-15"}
    credits = {
        "id": 550,
        "cast": [
            {"id": 1, "name": "Narrator", "character": "The Narrator", "order": 0},
            {"id": 2, "name": "Other", "character": "Other", "order": 1},
        ],
        "crew": [{"id": 3, "name": "Director", "job": "Director", "department": "Directing"}],
    }
    person_narrator = {"id": 1, "name": "Narrator", "birthday": "1969-02-11", "profile_path": None}
    person_other = {"id": 2, "name": "Other", "birthday": None, "profile_path": None}
    person_director = {"id": 3, "name": "Director", "birthday": "1960-01-01", "profile_path": None}

    mock_client = _fake_client(
        [
            _make_response(movie),
            _make_response(credits),
            _make_response(person_narrator),
            _make_response(person_other),
            _make_response(person_director),
        ]
    )
    mock_client_class.return_value = mock_client

    response = client.get("/api/movie/550/ages")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == 550
    assert data["title"] == "Fight Club"
    assert data["release_date"] == "1999-10-15"
    assert data["first_air_date"] is None

    cast = {member["name"]: member for member in data["cast"]}
    assert cast["Narrator"]["character"] == "The Narrator"
    assert cast["Narrator"]["birthday"] == "1969-02-11"
    assert cast["Narrator"]["age"] == 30
    assert cast["Other"]["age"] is None  # no birthday
    assert [member["name"] for member in data["cast"]] == [
        "Narrator",
        "Other",
    ]  # cast order preserved

    crew = {member["name"]: member for member in data["crew"]}
    assert crew["Director"]["job"] == "Director"
    assert crew["Director"]["department"] == "Directing"
    assert crew["Director"]["age"] == 39

    # one request per TMDB call: movie, credits, then one per person
    assert mock_client.get.call_count == 5


@patch("main.httpx.AsyncClient")
def test_tv_ages(mock_client_class):
    show = {"id": 456, "name": "Seinfeld", "first_air_date": "1989-07-05"}
    credits = {
        "id": 456,
        "cast": [{"id": 9, "name": "Jerry", "character": "Jerry Seinfeld"}],
        "crew": [],
    }
    person_jerry = {"id": 9, "name": "Jerry", "birthday": "1954-04-29", "profile_path": None}

    mock_client = _fake_client(
        [_make_response(show), _make_response(credits), _make_response(person_jerry)]
    )
    mock_client_class.return_value = mock_client

    response = client.get("/api/tv/456/ages")
    assert response.status_code == 200
    data = response.json()
    assert data["title"] == "Seinfeld"
    assert data["first_air_date"] == "1989-07-05"
    assert data["release_date"] is None
    assert data["cast"][0]["age"] == 35


@patch("main.httpx.AsyncClient")
def test_tv_aggregate_credits(mock_client_class):
    credits = {"id": 456, "cast": [], "crew": []}
    mock_client = _fake_client([_make_response(credits)])
    mock_client_class.return_value = mock_client

    response = client.get("/api/tv/456/aggregate_credits")
    assert response.status_code == 200
    assert response.json() == credits


@patch("main.httpx.AsyncClient")
def test_movie_ages_tmdb_error(mock_client_class):
    mock_client = _fake_client([_make_response({"detail": "Not found"}, status_code=404)])
    mock_client_class.return_value = mock_client

    response = client.get("/api/movie/550/ages")
    assert response.status_code == 404
