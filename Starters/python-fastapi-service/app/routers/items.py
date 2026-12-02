"""Example resource. Replace the in-memory dict with the SQLAlchemy repository from the
FastAPI walkthrough note; keep the owner filter on every query."""

import secrets
from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Header, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from app.config import Settings, get_settings

router = APIRouter(prefix="/v1/items", tags=["items"])


class ItemIn(BaseModel):
    model_config = ConfigDict(extra="forbid")  # unknown fields are a 422, not silently stored

    name: str = Field(min_length=1, max_length=120)
    quantity: int = Field(default=1, ge=0, le=10_000)


class ItemOut(BaseModel):
    id: UUID
    name: str
    quantity: int
    created_at: datetime


_items: dict[str, dict[UUID, ItemOut]] = {}


def require_caller(
    settings: Annotated[Settings, Depends(get_settings)],
    x_api_key: Annotated[str, Header()] = "",
    x_user_id: Annotated[str, Header(max_length=64)] = "",
) -> str:
    expected = settings.api_key.get_secret_value()
    if not x_api_key or not secrets.compare_digest(x_api_key, expected):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Missing or invalid API key")
    if not x_user_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "X-User-Id header required")
    return x_user_id


Caller = Annotated[str, Depends(require_caller)]


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_item(body: ItemIn, owner: Caller) -> ItemOut:
    item = ItemOut(id=uuid4(), created_at=datetime.now(UTC), **body.model_dump())
    _items.setdefault(owner, {})[item.id] = item
    return item


@router.get("")
async def list_items(owner: Caller) -> list[ItemOut]:
    return sorted(_items.get(owner, {}).values(), key=lambda i: i.created_at)


@router.get("/{item_id}")
async def get_item(item_id: UUID, owner: Caller) -> ItemOut:
    item = _items.get(owner, {}).get(item_id)
    if item is None:  # another owner's id is a 404, never a 403 (do not confirm it exists)
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Item not found")
    return item
