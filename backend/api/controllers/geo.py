from fastapi import APIRouter
from services.geo_service import GeoService

router = APIRouter()

@router.get("/nearby")
async def get_geo(lat: float, lon: float, type: str = "agriculture"):
    return await GeoService.get_geo(lat, lon, type)
