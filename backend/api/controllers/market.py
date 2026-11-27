from fastapi import APIRouter
from services.market_service import fetch_market_price

router = APIRouter()

@router.get("/prices")
def get_prices(crop: str, state: str):
    return fetch_market_price(crop, state)
