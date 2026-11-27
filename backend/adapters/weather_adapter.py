def normalize_weather_data(raw_data: dict) -> dict:
    # Normalizes OpenWeather format or mock format to standard frontend requirements.
    try:
        return {
            "temperature": raw_data.get("main", {}).get("temp", 0),
            "humidity": raw_data.get("main", {}).get("humidity", 0),
            "conditions": raw_data.get("weather", [{}])[0].get("description", "Unknown"),
            "rainfall_probability": raw_data.get("pop", 0) * 100 if "pop" in raw_data else 0,
        }
    except Exception as e:
        return {
            "temperature": 25,
            "humidity": 60,
            "conditions": "Clear",
            "rainfall_probability": 0,
            "error": "Failed to parse weather data"
        }
