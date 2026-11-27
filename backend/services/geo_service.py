class GeoService:
    @staticmethod
    async def get_geo(lat: float, lon: float, type: str):
        try:
            # Future API hook goes here if needed.
            # Using requested enriched mock
            return {
                "latitude": lat,
                "longitude": lon,
                "region": "Andhra Pradesh",
                "soil_type": "Loamy",
                "places": []
            }
        except Exception:
            return {
                "latitude": lat,
                "longitude": lon,
                "region": "Unknown",
                "soil_type": "Unknown",
                "places": []
            }
