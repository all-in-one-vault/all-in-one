from collections.abc import AsyncIterator

import httpx
import pytest

from app.config import get_settings
from app.main import create_app

KEY = "test-key-not-secret"


@pytest.fixture
async def client(monkeypatch: pytest.MonkeyPatch) -> AsyncIterator[httpx.AsyncClient]:
    monkeypatch.setenv("APP_API_KEY", KEY)
    get_settings.cache_clear()
    app = create_app()
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as c:
        yield c
    get_settings.cache_clear()


def auth(user: str) -> dict[str, str]:
    return {"x-api-key": KEY, "x-user-id": user}


async def test_health(client: httpx.AsyncClient) -> None:
    r = await client.get("/healthz")
    assert r.status_code == 200
    assert r.headers["x-request-id"]


async def test_rejects_missing_key_with_problem_json(client: httpx.AsyncClient) -> None:
    r = await client.get("/v1/items", headers={"x-user-id": "u1"})
    assert r.status_code == 401
    assert r.headers["content-type"].startswith("application/problem+json")
    assert r.json()["title"] == "Missing or invalid API key"


async def test_create_and_owner_isolation(client: httpx.AsyncClient) -> None:
    r = await client.post("/v1/items", json={"name": "Sword", "quantity": 2}, headers=auth("u1"))
    assert r.status_code == 201
    item_id = r.json()["id"]
    assert (await client.get(f"/v1/items/{item_id}", headers=auth("u1"))).status_code == 200
    assert (await client.get(f"/v1/items/{item_id}", headers=auth("u2"))).status_code == 404
    assert (await client.get("/v1/items", headers=auth("u2"))).json() == []


async def test_unknown_fields_are_rejected(client: httpx.AsyncClient) -> None:
    r = await client.post("/v1/items", json={"name": "x", "is_admin": True}, headers=auth("u1"))
    assert r.status_code == 422
    assert r.json()["errors"][0]["type"] == "extra_forbidden"
