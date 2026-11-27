from pathlib import Path
import os
from dotenv import load_dotenv
import httpx

load_dotenv(dotenv_path=Path(__file__).resolve().parent.parent / ".env")

WEATHER_CODE_MAP = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing Rime Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Dense Drizzle",
    61: "Slight Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    71: "Slight Snow",
    73: "Moderate Snow",
    75: "Heavy Snow",
    80: "Slight Rain Showers",
    81: "Moderate Rain Showers",
    82: "Violent Rain Showers",
    95: "Thunderstorm",
    96: "Thunderstorm with Slight Hail",
    99: "Thunderstorm with Heavy Hail",
}

class WeatherService:
    @staticmethod
    async def get_current_weather(lat: float, lon: float):
        # 1. Try OpenWeatherMap API if API key is provided
        api_key = os.getenv("OPENWEATHER_API_KEY")
        if api_key:
            try:
                url = "https://api.openweathermap.org/data/2.5/weather"
                params = {"lat": lat, "lon": lon, "appid": api_key, "units": "metric"}
                async with httpx.AsyncClient(timeout=5) as client:
                    res = await client.get(url, params=params)
                    data = res.json()
                if res.status_code == 200 and "main" in data:
                    return {
                        "temperature": data.get("main", {}).get("temp"),
                        "humidity": data.get("main", {}).get("humidity"),
                        "conditions": data.get("weather", [{}])[0].get("description", "Unknown").title(),
                        "wind_speed": data.get("wind", {}).get("speed"),
                        "rain_probability": data.get("clouds", {}).get("all", 0),
                        "source": "OpenWeatherMap",
                        "fallback": False
                    }
            except Exception as owm_err:
                print("⚠️ OpenWeatherMap error, switching to Open-Meteo:", owm_err)

        # 2. Open-Meteo Free Live Weather API (No API key needed)
        try:
            open_meteo_url = "https://api.open-meteo.com/v1/forecast"
            params = {
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m",
            }
            async with httpx.AsyncClient(timeout=5) as client:
                res = await client.get(open_meteo_url, params=params)
                data = res.json()

            if res.status_code == 200 and "current" in data:
                cur = data["current"]
                w_code = cur.get("weather_code", 0)
                condition_text = WEATHER_CODE_MAP.get(w_code, "Partly Cloudy")
                return {
                    "temperature": round(cur.get("temperature_2m", 27.0), 1),
                    "humidity": round(cur.get("relative_humidity_2m", 60.0), 1),
                    "conditions": condition_text,
                    "wind_speed": round(cur.get("wind_speed_10m", 3.0), 1),
                    "rain_probability": 80 if w_code in [61, 63, 65, 80, 81, 82, 95] else 15,
                    "source": "Open-Meteo Live",
                    "fallback": False
                }
        except Exception as om_err:
            print("🔥 Open-Meteo error:", om_err)

        # 3. Last fallback
        return {
            "temperature": 27.0,
            "humidity": 60.0,
            "conditions": "Weather Service Offline",
            "wind_speed": 3.0,
            "rain_probability": 20,
            "fallback": True
        }

    @staticmethod
    async def get_forecast(lat: float, lon: float):
        # 1. Try OpenWeatherMap API if API key is provided
        api_key = os.getenv("OPENWEATHER_API_KEY")
        if api_key:
            try:
                url = "https://api.openweathermap.org/data/2.5/forecast"
                params = {"lat": lat, "lon": lon, "appid": api_key, "units": "metric"}
                async with httpx.AsyncClient(timeout=5) as client:
                    res = await client.get(url, params=params)
                    data = res.json()
                if res.status_code == 200 and "list" in data:
                    return {"list": data.get("list", []), "city": data.get("city", {}), "source": "OpenWeatherMap"}
            except Exception as owm_err:
                print("⚠️ OpenWeatherMap forecast error, switching to Open-Meteo:", owm_err)

        # 2. Open-Meteo Free Forecast API
        try:
            open_meteo_url = "https://api.open-meteo.com/v1/forecast"
            params = {
                "latitude": lat,
                "longitude": lon,
                "hourly": "temperature_2m,relative_humidity_2m,weather_code",
                "forecast_days": 5
            }
            async with httpx.AsyncClient(timeout=5) as client:
                res = await client.get(open_meteo_url, params=params)
                data = res.json()

            if res.status_code == 200 and "hourly" in data:
                hourly = data["hourly"]
                times = hourly.get("time", [])
                temps = hourly.get("temperature_2m", [])
                hums = hourly.get("relative_humidity_2m", [])
                codes = hourly.get("weather_code", [])

                forecast_list = []
                for i in range(0, min(len(times), 40), 3):  # every 3 hours
                    forecast_list.append({
                        "dt_txt": times[i].replace("T", " "),
                        "main": {"temp": temps[i], "humidity": hums[i]},
                        "weather": [{"description": WEATHER_CODE_MAP.get(codes[i], "Clear")}]
                    })

                return {"list": forecast_list, "city": {"name": "Local Region"}, "source": "Open-Meteo Live"}
        except Exception as om_err:
            print("🔥 Open-Meteo forecast error:", om_err)

        return {"list": [], "fallback": True}

