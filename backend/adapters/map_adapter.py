def normalize_map_data(raw_data: dict) -> dict:
    try:
        places = raw_data.get("results", [])
        normalized = []
        for place in places:
            normalized.append({
                "name": place.get("name", "Unknown Place"),
                "distance": place.get("distance", "Unknown"),
                "lat": place.get("location", {}).get("lat", 0.0),
                "lon": place.get("location", {}).get("lng", 0.0),
                "type": place.get("category", "amenity")
            })
        return {"places": normalized}
    except Exception:
        return {"places": []}
