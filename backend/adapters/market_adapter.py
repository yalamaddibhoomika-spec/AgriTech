def normalize_market_data(raw_data: list) -> list:
    """
    Normalize AGMARKNET responses safely.
    """
    try:
        if not isinstance(raw_data, list) or not raw_data:
            return []

        normalized = []

        for item in raw_data:
            if not isinstance(item, dict):
                continue

            normalized.append({
                "crop": item.get("commodity") or item.get("Commodity") or "Unknown",
                "market": item.get("market") or item.get("Market") or "Unknown",
                "min_price": float(item.get("min_price") or item.get("Min Price") or 0),
                "max_price": float(item.get("max_price") or item.get("Max Price") or 0),
                "modal_price": float(item.get("modal_price") or item.get("Modal Price") or 0),
                "date": item.get("arrival_date") or item.get("Arrival_Date") or ""
            })

        return normalized

    except Exception:
        return []