from fastapi import APIRouter, HTTPException
from services.weather_service import WeatherService

router = APIRouter()

@router.get("")
async def current_weather(lat: float, lon: float):
    if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
        raise HTTPException(status_code=422, detail="lat and lon must be valid coordinates")
    return await WeatherService.get_current_weather(lat, lon)

@router.get("/forecast")
async def forecast(lat: float, lon: float):
    if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
        raise HTTPException(status_code=422, detail="lat and lon must be valid coordinates")
    return await WeatherService.get_forecast(lat, lon)
