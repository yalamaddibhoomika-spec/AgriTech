def normalize_geo_data(raw_data: dict) -> dict:
    """
    Normalize Geolocation / mapcn.dev response safely.
    """
    try:
        if not isinstance(raw_data, dict):
            return {
                "latitude": 0.0,
                "longitude": 0.0,
                "region": "Unknown",
                "soil_type": "Loamy"
            }

        # Handle nested structures (common in APIs)
        data = raw_data.get("results", [{}])[0] if "results" in raw_data else raw_data

        return {
            "latitude": float(data.get("lat", 0.0) or 0.0),
            "longitude": float(data.get("lon", 0.0) or 0.0),
            "region": data.get("region") or data.get("state") or "Unknown",
            "soil_type": data.get("soil_type") or "Loamy"
        }

    except Exception:
        return {
            "latitude": 0.0,
            "longitude": 0.0,
            "region": "Unknown",
            "soil_type": "Loamy"
        }