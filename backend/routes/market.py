from typing import Any

from fastapi import APIRouter, Body, HTTPException

from services.market_service import fetch_market_price


router = APIRouter()


@router.get("/market-price")
def get_market_price(
    crop: str = "",
    state: str = "",
    district: str = "",
    commodity: str = "",
    strict: bool = False,
    land_size: float = 1.0,
):
    selected_crop = (commodity or crop).strip()
    if not selected_crop:
        raise HTTPException(status_code=422, detail="commodity is required")
    if not state.strip():
        raise HTTPException(status_code=422, detail="state is required")
    return fetch_market_price(
        selected_crop,
        state,
        district=district,
        commodity=commodity,
        strict=strict,
        land_size=land_size,
    )


@router.post("/market-price")
def post_market_price(payload: dict[str, Any] = Body(...)):
    state = str(payload.get("state", "")).strip()
    district = str(payload.get("district", "")).strip()
    commodity = str(payload.get("commodity", "")).strip()
    land_size = payload.get("land_size", 1.0)
    if not commodity:
        raise HTTPException(status_code=422, detail="commodity is required")
    if not state:
        raise HTTPException(status_code=422, detail="state is required")
    return fetch_market_price(
        commodity,
        state,
        district=district,
        commodity=commodity,
        land_size=land_size,
    )


@router.get("/prices")
def get_prices(crop: str, state: str, district: str = "", commodity: str = ""):
    selected_crop = (commodity or crop).strip()
    if not selected_crop:
        raise HTTPException(status_code=422, detail="commodity is required")
    if not state.strip():
        raise HTTPException(status_code=422, detail="state is required")
    return fetch_market_price(selected_crop, state, district=district, commodity=commodity)