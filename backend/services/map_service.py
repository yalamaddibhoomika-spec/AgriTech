import httpx
from adapters.map_adapter import normalize_map_data

class MapService:
    @staticmethod
    async def get_nearby(lat: float, lon: float, feature_type: str = "agriculture") -> dict:
        # mapcn.dev or equivalent REST endpoint
        url = f"https://api.mapcn.dev/v1/places/nearby?lat={lat}&lon={lon}&type={feature_type}"
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(url)
                response.raise_for_status()
                return normalize_map_data(response.json())
        except Exception:
            return normalize_map_data({}) # returns safe empty array format
