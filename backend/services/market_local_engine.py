from __future__ import annotations

import json
import math
import os
import random
from datetime import date
from difflib import SequenceMatcher
from pathlib import Path
from typing import Any

import pandas as pd

from core.config import settings


DATA_DIR = Path(__file__).resolve().parent.parent / "data"
LOCAL_PRICE_FILE = DATA_DIR / "crop_prices.json"
LOCAL_STATE_MARKETS_FILE = DATA_DIR / "state_markets.json"
LOCAL_DATASET_FILE = DATA_DIR / "final_dataset_with_crops.csv"
INPUT_COST = 25000.0
DEFAULT_LAND_SIZE = 1.0
DEFAULT_YIELD_Q_PER_ACRE = 6.0

_local_price_map: dict[str, float] | None = None
_local_yield_map: dict[str, float] | None = None
_local_state_crop_map: dict[str, list[dict[str, Any]]] | None = None
_local_state_market_directory: dict[str, list[str]] | None = None
_local_dataset: pd.DataFrame | None = None

_CROP_ALIAS_MAP: dict[str, set[str]] = {
    "rice": {"rice", "paddy", "paddy dhan", "paddy common", "paddy dhan common", "rice basmati", "basmati rice"},
    "gram": {"gram", "chickpea", "chana", "bengal gram", "kabuli chana", "desi chana"},
    "groundnut": {"groundnut", "peanut", "mungfali"},
    "maize": {"maize", "corn", "makka"},
    "soybean": {"soybean", "soya bean", "soyabean"},
    "mustard": {"mustard", "rapeseed", "sarson"},
    "wheat": {"wheat", "gehu", "gehun"},
    "cotton": {"cotton", "kapas"},
    "tomato": {"tomato", "tamatar"},
    "onion": {"onion", "pyaz", "pyaaz"},
    "potato": {"potato", "aloo"},
    "moong bean": {"moong bean", "mung bean", "green gram", "moong"},
    "arhar": {"arhar", "tur", "pigeon pea"},
    "tur": {"tur", "arhar", "pigeon pea"},
}

_RELATED_CROP_MAP: dict[str, list[str]] = {
    "gram": ["Chickpea", "Moong Bean", "Arhar", "Tur", "Wheat"],
    "chickpea": ["Chickpea", "Moong Bean", "Arhar", "Tur", "Wheat"],
    "rice": ["Rice", "Wheat", "Maize", "Basmati Rice"],
    "wheat": ["Wheat", "Rice", "Maize", "Barley"],
    "maize": ["Maize", "Rice", "Wheat", "Soybean"],
    "cotton": ["Cotton", "Groundnut", "Soybean", "Mustard"],
    "groundnut": ["Groundnut", "Soybean", "Mustard", "Cotton"],
    "mustard": ["Mustard", "Wheat", "Gram", "Chickpea"],
    "soybean": ["Soybean", "Maize", "Wheat", "Mustard"],
    "tomato": ["Tomato", "Onion", "Potato"],
    "onion": ["Onion", "Tomato", "Potato"],
    "potato": ["Potato", "Onion", "Tomato"],
}

_STATE_MARKET_TEMPLATES: dict[str, list[str]] = {
    "punjab": ["{district} Mandi", "Khanna Mandi", "Jagraon Mandi", "Samrala Mandi", "Doraha Market Yard"],
    "haryana": ["{district} Mandi", "Karnal Grain Market", "Ambala City Mandi", "Kurukshetra APMC", "Panipat Market Yard"],
    "uttar pradesh": ["{district} Mandi", "Meerut Grain Market", "Kanpur APMC", "Lucknow Mandi", "Agra Market Yard"],
    "karnataka": ["{district} APMC", "Mysuru Market Yard", "Dharwad Mandi", "Hubballi APMC", "Bengaluru City Market"],
    "tamil nadu": ["{district} Mandi", "Erode Market Yard", "Coimbatore APMC", "Madurai Grain Market", "Salem Mandi"],
    "maharashtra": ["{district} Market Yard", "Pune APMC", "Nashik Mandi", "Nagpur Grain Market", "Kolhapur Market Yard"],
}

_DEFAULT_PRICE_MAP: dict[str, float] = {
    "gram": 5400.0,
    "chickpea": 5400.0,
    "moong bean": 6200.0,
    "arhar": 7100.0,
    "tur": 7100.0,
    "rice": 3200.0,
    "wheat": 2800.0,
    "maize": 2200.0,
    "cotton": 6800.0,
    "groundnut": 5900.0,
    "mustard": 5300.0,
    "soybean": 5100.0,
    "tomato": 4600.0,
    "onion": 3900.0,
    "potato": 2500.0,
    "bajra": 2400.0,
    "barley": 2500.0,
    "sugarcane": 3800.0,
    "sunflower": 5600.0,
    "ragi": 3100.0,
}

_DEFAULT_YIELD_FALLBACK: dict[str, float] = {
    "gram": 8.0,
    "chickpea": 8.0,
    "moong bean": 8.0,
    "arhar": 7.0,
    "tur": 7.0,
    "rice": 8.0,
    "wheat": 9.0,
    "maize": 8.0,
    "cotton": 8.0,
    "groundnut": 6.0,
    "mustard": 6.0,
    "soybean": 7.0,
    "tomato": 12.0,
    "onion": 10.0,
    "potato": 16.0,
    "bajra": 7.0,
    "barley": 7.0,
    "sugarcane": 20.0,
    "sunflower": 6.0,
    "ragi": 8.0,
}


def should_use_local_market_engine() -> bool:
    env_value = os.getenv("USE_LOCAL_MARKET_ENGINE")
    if env_value is not None:
        return str(env_value).strip().lower() in {"1", "true", "yes", "on"}
    return bool(getattr(settings, "USE_LOCAL_MARKET_ENGINE", False))


def normalize(text: Any) -> str:
    if text is None:
        return ""
    return str(text).strip().lower()


def _coerce_text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip().lower()


def _strip_brackets(text: str) -> str:
    cleaned = "".join(" " if char in "()[]{}" else char for char in text)
    cleaned = "".join(char if char.isalnum() or char.isspace() else " " for char in cleaned)
    return " ".join(cleaned.split()).strip()


def _compact_text(text: str) -> str:
    return _strip_brackets(_coerce_text(text))


def normalize_crop(crop: Any) -> str:
    normalized = _compact_text(crop)
    if not normalized:
        return ""

    for canonical, aliases in _CROP_ALIAS_MAP.items():
        if normalized == canonical:
            return canonical
        if normalized in aliases:
            return canonical
        if any(alias in normalized or normalized in alias for alias in aliases):
            return canonical

    return normalized


def _crop_aliases(crop: Any) -> set[str]:
    normalized = _compact_text(crop)
    if not normalized:
        return set()

    aliases = {normalized}
    canonical = normalize_crop(normalized)
    if canonical and canonical in _CROP_ALIAS_MAP:
        aliases.update(_CROP_ALIAS_MAP[canonical])
        aliases.add(canonical)

    return {alias for alias in aliases if alias}


def clean_crop_name(crop: Any) -> str:
    return _compact_text(crop)


def _safe_number(value: Any, default: float = 0.0) -> float:
    try:
        number = float(value)
        if math.isnan(number) or math.isinf(number):
            return default
        return number
    except (TypeError, ValueError):
        return default


def _normalize_land_size(value: Any) -> float:
    land_size = _safe_number(value, DEFAULT_LAND_SIZE)
    if land_size <= 0:
        return DEFAULT_LAND_SIZE
    return land_size


def _canonical_price_key(crop: Any) -> str:
    normalized = clean_crop_name(crop)
    canonical = normalize_crop(normalized)
    return canonical or normalized


def _dataset_crop_key(value: Any) -> str:
    normalized = clean_crop_name(value)
    return normalize_crop(normalized) or normalized


def _load_price_map() -> dict[str, float]:
    global _local_price_map
    if _local_price_map is not None:
        return _local_price_map

    price_map = dict(_DEFAULT_PRICE_MAP)
    if LOCAL_PRICE_FILE.exists():
        try:
            with LOCAL_PRICE_FILE.open("r", encoding="utf-8") as handle:
                file_prices = json.load(handle)
            if isinstance(file_prices, dict):
                for key, value in file_prices.items():
                    price = _safe_number(value, 0.0)
                    if price > 0:
                        price_map[_canonical_price_key(key)] = price
        except Exception as exc:
            print(f"LOCAL_PRICE_FILE_LOAD_FAILED: {exc}")

    _local_price_map = {key: float(value) for key, value in price_map.items()}
    return _local_price_map


def _load_dataset() -> pd.DataFrame:
    global _local_dataset
    if _local_dataset is not None:
        return _local_dataset

    if LOCAL_DATASET_FILE.exists():
        try:
            dataset = pd.read_csv(LOCAL_DATASET_FILE)
            dataset.columns = [str(column).strip() for column in dataset.columns]
            _local_dataset = dataset
            return _local_dataset
        except Exception as exc:
            print(f"LOCAL_DATASET_LOAD_FAILED: {exc}")

    _local_dataset = pd.DataFrame()
    return _local_dataset


def _load_state_market_directory() -> dict[str, list[str]]:
    global _local_state_market_directory
    if _local_state_market_directory is not None:
        return _local_state_market_directory

    directory: dict[str, list[str]] = {}
    if LOCAL_STATE_MARKETS_FILE.exists():
        try:
            with LOCAL_STATE_MARKETS_FILE.open("r", encoding="utf-8") as handle:
                payload = json.load(handle)
            if isinstance(payload, dict):
                for state_name, markets in payload.items():
                    if isinstance(markets, list):
                        cleaned_markets = []
                        for market in markets:
                            if isinstance(market, str):
                                market_name = market.strip()
                                if market_name and market_name not in cleaned_markets:
                                    cleaned_markets.append(market_name)
                        directory[normalize(state_name)] = cleaned_markets
        except Exception as exc:
            print(f"LOCAL_STATE_MARKETS_LOAD_FAILED: {exc}")

    if not directory:
        directory = {normalize(state): list(markets) for state, markets in _STATE_MARKET_TEMPLATES.items()}

    _local_state_market_directory = directory
    return _local_state_market_directory


def _load_yield_map() -> dict[str, float]:
    global _local_yield_map
    if _local_yield_map is not None:
        return _local_yield_map

    dataset = _load_dataset()
    yield_map: dict[str, float] = {}

    if not dataset.empty and "Crop" in dataset.columns and "Yield (kg/ha)" in dataset.columns:
        working = dataset[["Crop", "Yield (kg/ha)"]].copy()
        working["_crop_key"] = working["Crop"].apply(_dataset_crop_key)
        working["_yield_q_per_acre"] = working["Yield (kg/ha)"].apply(lambda value: _safe_number(value, 0.0) / 247.105)
        grouped = working.groupby("_crop_key", dropna=True)["_yield_q_per_acre"].mean()
        for crop_key, yield_value in grouped.items():
            rounded_yield = round(_safe_number(yield_value, _DEFAULT_YIELD_FALLBACK.get(crop_key, DEFAULT_YIELD_Q_PER_ACRE)))
            yield_map[crop_key] = float(max(1.0, rounded_yield))

    for crop_key, fallback_yield in _DEFAULT_YIELD_FALLBACK.items():
        yield_map.setdefault(crop_key, float(fallback_yield))

    _local_yield_map = yield_map
    return _local_yield_map


def _load_state_crop_map() -> dict[str, list[dict[str, Any]]]:
    global _local_state_crop_map
    if _local_state_crop_map is not None:
        return _local_state_crop_map

    dataset = _load_dataset()
    state_crop_map: dict[str, list[dict[str, Any]]] = {}

    if not dataset.empty and {"State", "Crop"}.issubset(dataset.columns):
        working = dataset.copy()
        working["_state_key"] = working["State"].astype(str).str.strip().str.lower()
        working["_crop_key"] = working["Crop"].apply(_dataset_crop_key)
        if "Yield (kg/ha)" in working.columns:
            working["_yield_q_per_acre"] = working["Yield (kg/ha)"].apply(lambda value: _safe_number(value, 0.0) / 247.105)
        else:
            working["_yield_q_per_acre"] = DEFAULT_YIELD_Q_PER_ACRE

        grouped = (
            working.groupby(["_state_key", "_crop_key"], dropna=True)
            .agg(
                count=("_crop_key", "size"),
                avg_yield=("_yield_q_per_acre", "mean"),
            )
            .reset_index()
        )

        for _, row in grouped.iterrows():
            state_key = str(row["_state_key"]).strip()
            if not state_key:
                continue
            state_crop_map.setdefault(state_key, []).append(
                {
                    "crop": str(row["_crop_key"]),
                    "count": int(row["count"]),
                    "avg_yield": float(round(_safe_number(row["avg_yield"], DEFAULT_YIELD_Q_PER_ACRE), 2)),
                }
            )

        for entries in state_crop_map.values():
            entries.sort(key=lambda item: (-item["count"], item["crop"]))

    _local_state_crop_map = state_crop_map
    return _local_state_crop_map


def _profitability_estimate(crop: str, state: str, district: str) -> float:
    crop_key = _canonical_price_key(crop)
    yield_per_acre = _lookup_yield_per_acre(crop_key)
    price_per_quintal = _lookup_local_price(crop_key)
    revenue = yield_per_acre * price_per_quintal
    transport_cost = revenue * 0.05
    labor_reserve = revenue * 0.08
    risk_buffer = revenue * 0.10
    estimated_profit = max(0.0, revenue - INPUT_COST - transport_cost - labor_reserve - risk_buffer)
    return estimated_profit


def _lookup_local_price(crop: Any) -> float:
    price_map = _load_price_map()
    crop_key = _canonical_price_key(crop)
    if crop_key in price_map:
        return float(price_map[crop_key])

    aliases = _crop_aliases(crop)
    for alias in aliases:
        alias_key = _canonical_price_key(alias)
        if alias_key in price_map:
            return float(price_map[alias_key])

    return float(price_map.get(crop_key, _DEFAULT_PRICE_MAP.get(crop_key, 0.0)))


def _lookup_yield_per_acre(crop: Any) -> float:
    yield_map = _load_yield_map()
    crop_key = _canonical_price_key(crop)
    if crop_key in yield_map:
        return float(max(1.0, yield_map[crop_key]))

    aliases = _crop_aliases(crop)
    for alias in aliases:
        alias_key = _canonical_price_key(alias)
        if alias_key in yield_map:
            return float(max(1.0, yield_map[alias_key]))

    fallback = _DEFAULT_YIELD_FALLBACK.get(crop_key, DEFAULT_YIELD_Q_PER_ACRE)
    return float(max(1.0, fallback))


def _local_market_names(state: str, district: str) -> list[str]:
    state_key = normalize(state)
    available_markets = _load_state_market_directory().get(state_key, [])

    if not available_markets:
        fallback_templates = _STATE_MARKET_TEMPLATES.get(state_key, [])
        district_label = str(district).strip() or state.title()
        available_markets = [template.format(district=district_label) for template in fallback_templates]

    if not available_markets:
        district_label = str(district).strip() or state.title()
        return [
            f"{district_label} Mandi",
            f"{state.title()} Market Yard",
            f"{district_label} APMC",
            f"{state.title()} Grain Market",
            f"{district_label} Produce Market",
        ]

    unique_markets = []
    for market_name in available_markets:
        if market_name not in unique_markets:
            unique_markets.append(market_name)

    seed_source = f"{state_key}|{district}|{state}"
    rng = random.Random(seed_source)
    target_count = min(len(unique_markets), max(4, min(6, len(unique_markets))))
    if len(unique_markets) <= target_count:
        selected = unique_markets
    else:
        selected = rng.sample(unique_markets, target_count)

    return selected


def _market_district_from_name(market_name: str, state: str, district: str) -> str:
    cleaned_name = str(market_name).strip()
    first_token = cleaned_name.split()[0] if cleaned_name else ""
    if first_token and first_token.lower() not in {"grain", "market", "mandi", "yard", "apmc", "hub", "center"}:
        return first_token
    return str(district).strip() or state.title()


def _related_crops_for(crop: str) -> list[str]:
    crop_key = _canonical_price_key(crop)
    related = _RELATED_CROP_MAP.get(crop_key)
    if related:
        return related

    if crop_key in {"gram", "chickpea", "moong bean", "arhar", "tur"}:
        return ["Chickpea", "Moong Bean", "Arhar", "Tur", "Wheat"]
    if crop_key in {"rice", "paddy"}:
        return ["Rice", "Wheat", "Maize"]
    if crop_key in {"wheat", "barley"}:
        return ["Wheat", "Rice", "Maize"]

    return [crop.title(), "Wheat", "Rice"]


def _regional_trends(crop: str, state: str, district: str, display_crop: str | None = None) -> list[dict[str, Any]]:
    state_key = normalize(state)
    state_entries = _load_state_crop_map().get(state_key, [])
    candidate_scores: dict[str, dict[str, Any]] = {}
    primary_key = _canonical_price_key(crop)
    district_key = normalize(district)
    primary_display = (display_crop or crop or primary_key).strip() or primary_key.title()

    preferred_crops = [crop.title()]
    for related_crop in _related_crops_for(crop):
        if related_crop not in preferred_crops:
            preferred_crops.append(related_crop)

    for index, preferred_crop in enumerate(preferred_crops):
        crop_key = _canonical_price_key(preferred_crop)
        state_entry = next((entry for entry in state_entries if entry["crop"] == crop_key), None)
        base_score = 85.0 if crop_key == primary_key else max(58.0, 80.0 - index * 4.5)
        if state_entry:
            base_score += min(8.0, float(state_entry["count"]) * 0.8)
            base_score += min(4.0, float(state_entry["avg_yield"]) / 8.0)
        if crop_key == primary_key:
            base_score += 4.0
        if district_key and district_key[:3] in crop_key:
            base_score += 2.0

        if crop_key == primary_key:
            score = max(20.0, min(85.0, base_score))
        else:
            score = max(20.0, min(84.0, base_score))
        candidate_scores[crop_key] = {
            "crop": primary_display if crop_key == primary_key else preferred_crop,
            "trend": "rising" if crop_key == primary_key else "stable",
            "percentage": round(score, 2),
            "value": round(score, 2),
            "state": state.title(),
            "district": district or state.title(),
            "source": "local_dataset",
            "relation": "primary" if crop_key == primary_key else "related_crop",
        }

    sorted_candidates = sorted(
        candidate_scores.values(),
        key=lambda item: (-float(item["percentage"]), item["crop"]),
    )

    if len(sorted_candidates) < 5:
        for state_entry in state_entries:
            crop_key = state_entry["crop"]
            if crop_key in candidate_scores:
                continue
            score = max(20.0, min(85.0, 42.0 + min(16.0, float(state_entry["count"]) * 1.8) + min(10.0, float(state_entry["avg_yield"]) / 5.5)))
            candidate_scores[crop_key] = {
                "crop": crop_key.title(),
                "trend": "steady",
                "percentage": round(score, 2),
                "value": round(score, 2),
                "state": state.title(),
                "district": district or state.title(),
                "source": "local_dataset",
                "relation": "state_stat",
            }
            sorted_candidates = sorted(
                candidate_scores.values(),
                key=lambda item: (-float(item["percentage"]), item["crop"]),
            )
            if len(sorted_candidates) >= 5:
                break

    if len(sorted_candidates) < 5:
        fallback_crops = _related_crops_for(crop)
        fallback_values = [78.0, 70.0, 62.0, 55.0, 48.0]
        for fallback_crop, fallback_value in zip(fallback_crops, fallback_values, strict=False):
            crop_key = _canonical_price_key(fallback_crop)
            if crop_key in candidate_scores:
                continue
            candidate_scores[crop_key] = {
                "crop": fallback_crop,
                "trend": "stable",
                "percentage": fallback_value,
                "value": fallback_value,
                "state": state.title(),
                "district": district or state.title(),
                "source": "local_dataset",
                "relation": "fallback",
            }
            sorted_candidates = sorted(
                candidate_scores.values(),
                key=lambda item: (-float(item["percentage"]), item["crop"]),
            )
            if len(sorted_candidates) >= 5:
                break

    regional_trends = sorted_candidates[:5]
    print("REGIONAL TRENDS:", regional_trends)
    return regional_trends


def _sanitize_market_list(markets: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    if not isinstance(markets, list):
        return []

    sanitized: list[dict[str, Any]] = []
    for market in markets:
        if not isinstance(market, dict):
            continue
        sanitized.append(
            {
                "state": market.get("state"),
                "district": market.get("district"),
                "market": market.get("market"),
                "price": _safe_number(market.get("price"), 0.0),
                "arrival_date": market.get("arrival_date"),
                "source": market.get("source", "agmarknet"),
                "match_type": market.get("match_type", "exact"),
                "commodity": market.get("commodity"),
            }
        )
    return sanitized


def _build_full_market_response(
    *,
    crop: str,
    state: str,
    district: str,
    land_size: Any,
    markets: list[dict[str, Any]] | None,
    regional_trends: list[dict[str, Any]] | None,
    source: str,
    match_type: str,
) -> dict[str, Any]:
    normalized_land_size = _normalize_land_size(land_size)
    sanitized_markets = _sanitize_market_list(markets)
    best_price = _safe_number(sanitized_markets[0].get("price") if sanitized_markets else 0.0, 0.0)
    yield_per_acre = _lookup_yield_per_acre(crop)
    revenue = yield_per_acre * normalized_land_size * best_price
    profit = revenue - INPUT_COST
    margin = (profit / revenue * 100.0) if revenue > 0 else 0.0

    revenue = round(revenue, 2)
    profit = round(profit, 2)
    margin = round(margin, 2) if revenue > 0 else 0.0

    return {
        "success": bool(sanitized_markets),
        "markets": sanitized_markets,
        "regional_trends": regional_trends or _regional_trends(crop, state, district, display_crop=crop),
        "price_per_quintal": round(best_price, 2),
        "yield_per_acre": round(yield_per_acre, 2),
        "land_size": round(normalized_land_size, 2),
        "revenue": revenue,
        "profit": profit,
        "margin": margin,
        "source": source,
        "match_type": match_type,
    }


def _simulate_local_markets(crop: str, state: str, district: str, price_per_quintal: float) -> list[dict[str, Any]]:
    market_names = _local_market_names(state, district)
    today = date.today().isoformat()
    variations = [0.0, -0.028, -0.017, 0.021, 0.034, -0.055]
    match_types = ["simulated_nearby", "regional_estimate", "regional_estimate", "regional_estimate", "regional_estimate", "regional_estimate"]

    markets: list[dict[str, Any]] = []
    for index, market_name in enumerate(market_names):
        variation = variations[index] if index < len(variations) else 0.0
        market_seed = f"{state}|{district}|{crop}|{market_name}|{index}"
        rng = random.Random(market_seed)
        if index == 0:
            price_multiplier = 1.0
        else:
            price_multiplier = 1 + rng.uniform(-0.08, -0.03) if index % 2 == 0 else 1 + rng.uniform(0.03, 0.08)
        adjusted_price = max(1.0, round(price_per_quintal * price_multiplier))
        markets.append(
            {
                "market": market_name,
                "district": _market_district_from_name(market_name, state, district),
                "state": state.title(),
                "price": float(adjusted_price),
                "arrival_date": today,
                "source": "local_dataset",
                "match_type": match_types[index] if index < len(match_types) else "regional_estimate",
                "commodity": crop,
            }
        )

    markets.sort(key=lambda item: item["price"], reverse=True)
    return markets


def build_local_market_response(crop: str, state: str, district: str, land_size: Any) -> dict[str, Any]:
    canonical_crop = normalize_crop(crop) or clean_crop_name(crop) or str(crop).strip()
    base_price = _lookup_local_price(canonical_crop)
    markets = _simulate_local_markets(canonical_crop.title(), state, district, base_price)
    trends = _regional_trends(canonical_crop.title(), state, district, display_crop=str(crop).strip() or canonical_crop.title())
    return _build_full_market_response(
        crop=canonical_crop,
        state=state,
        district=district,
        land_size=land_size,
        markets=markets,
        regional_trends=trends,
        source="local_dataset",
        match_type="simulated_nearby",
    )


def build_empty_market_response(crop: str, state: str, district: str, land_size: Any, source: str, match_type: str = "none") -> dict[str, Any]:
    return _build_full_market_response(
        crop=crop,
        state=state,
        district=district,
        land_size=land_size,
        markets=[],
        regional_trends=[],
        source=source,
        match_type=match_type,
    )


def build_market_response_from_agmarknet(
    crop: str,
    state: str,
    district: str,
    land_size: Any,
    markets: list[dict[str, Any]],
    match_type: str,
) -> dict[str, Any]:
    return _build_full_market_response(
        crop=crop,
        state=state,
        district=district,
        land_size=land_size,
        markets=markets,
        regional_trends=_regional_trends(crop, state, district, display_crop=crop),
        source="agmarknet",
        match_type=match_type,
    )


LOCAL_ECONOMICS_FILE = DATA_DIR / "crop_economics.json"
LOCAL_REGIONAL_TRENDS_FILE = DATA_DIR / "regional_trends.json"
LOCAL_MARKET_ARRIVAL_DATE = "2026-05-24"

_deterministic_economics: dict[str, dict[str, dict[str, Any]]] | None = None
_deterministic_state_markets: dict[str, dict[str, list[dict[str, Any]]]] | None = None
_deterministic_regional_trends: dict[str, list[dict[str, Any]]] | None = None

_DETERMINISTIC_CROP_ALIASES: dict[str, set[str]] = {
    "wheat": {"wheat", "gehu", "gehun"},
    "rice": {"rice", "paddy", "paddy dhan", "basmati rice", "rice basmati"},
    "pearl millet": {"pearl millet", "bajra"},
    "chickpea": {"chickpea", "gram", "chana", "bengal gram", "kabuli chana", "desi chana"},
    "cotton": {"cotton", "kapas"},
    "moong bean": {"moong bean", "moong", "mung bean", "green gram"},
    "mustard": {"mustard", "sarson", "rapeseed"},
    "groundnut": {"groundnut", "peanut", "mungfali"},
    "soybean": {"soybean", "soya bean", "soyabean"},
    "maize": {"maize", "corn", "makka"},
    "arhar": {"arhar", "tur", "pigeon pea"},
    "jute": {"jute"},
    "potato": {"potato", "aloo"},
    "sugarcane": {"sugarcane"},
    "chillies": {"chillies", "chilli", "chili", "red chilli", "red chillies"},
    "bajra": {"bajra", "pearl millet"},
}


def _compact_label(value: Any) -> str:
    if value is None:
        return ""
    return " ".join(str(value).strip().split())


def _title_label(value: Any) -> str:
    compacted = _compact_label(value)
    if not compacted:
        return ""
    return " ".join(part.capitalize() for part in compacted.split())


def _load_json_payload(file_path: Path) -> dict[str, Any]:
    if not file_path.exists():
        return {}
    try:
        with file_path.open("r", encoding="utf-8") as handle:
            payload = json.load(handle)
        return payload if isinstance(payload, dict) else {}
    except Exception as exc:
        print(f"LOCAL_JSON_LOAD_FAILED:{file_path.name}:{exc}")
        return {}


def _canonical_crop_label(crop: Any) -> str:
    normalized = normalize(crop)
    for canonical, aliases in _DETERMINISTIC_CROP_ALIASES.items():
        if normalized == canonical or normalized in aliases:
            return _title_label(canonical)
    return _title_label(crop)


def _normalize_state_label(state: Any) -> str:
    return _title_label(state)


def _load_deterministic_economics() -> dict[str, dict[str, dict[str, Any]]]:
    global _deterministic_economics
    if _deterministic_economics is not None:
        return _deterministic_economics

    payload = _load_json_payload(LOCAL_ECONOMICS_FILE)
    normalized: dict[str, dict[str, dict[str, Any]]] = {}
    for state_name, crops in payload.items():
        if not isinstance(crops, dict):
            continue
        state_key = _normalize_state_label(state_name)
        normalized[state_key] = {}
        for crop_name, entry in crops.items():
            if isinstance(entry, dict):
                normalized[state_key][_canonical_crop_label(crop_name)] = {
                    "district": _title_label(entry.get("district")),
                    "yield_per_acre": _safe_number(entry.get("yield_per_acre"), DEFAULT_YIELD_Q_PER_ACRE),
                    "price_per_quintal": _safe_number(entry.get("price_per_quintal"), 0.0),
                    "input_cost": _safe_number(entry.get("input_cost"), INPUT_COST),
                    "expected_profit_per_acre": _safe_number(entry.get("expected_profit_per_acre"), 0.0),
                    "margin": _safe_number(entry.get("margin"), 0.0),
                    "risk": str(entry.get("risk") or "").strip(),
                }

    _deterministic_economics = normalized
    return _deterministic_economics


def _load_deterministic_state_markets() -> dict[str, dict[str, list[dict[str, Any]]]]:
    global _deterministic_state_markets
    if _deterministic_state_markets is not None:
        return _deterministic_state_markets

    payload = _load_json_payload(LOCAL_STATE_MARKETS_FILE)
    normalized: dict[str, dict[str, list[dict[str, Any]]]] = {}
    for state_name, crops in payload.items():
        if not isinstance(crops, dict):
            continue
        state_key = _normalize_state_label(state_name)
        normalized[state_key] = {}
        for crop_name, markets in crops.items():
            if not isinstance(markets, list):
                continue
            crop_key = _canonical_crop_label(crop_name)
            sanitized_markets: list[dict[str, Any]] = []
            for market in markets:
                if not isinstance(market, dict):
                    continue
                sanitized_markets.append(
                    {
                        "market": _title_label(market.get("market")),
                        "district": _title_label(market.get("district")),
                        "price": _safe_number(market.get("price"), 0.0),
                    }
                )
            sanitized_markets.sort(key=lambda item: item["price"], reverse=True)
            normalized[state_key][crop_key] = sanitized_markets

    _deterministic_state_markets = normalized
    return _deterministic_state_markets


def _load_deterministic_regional_trends() -> dict[str, list[dict[str, Any]]]:
    global _deterministic_regional_trends
    if _deterministic_regional_trends is not None:
        return _deterministic_regional_trends

    payload = _load_json_payload(LOCAL_REGIONAL_TRENDS_FILE)
    normalized: dict[str, list[dict[str, Any]]] = {}
    for state_name, trend_items in payload.items():
        if not isinstance(trend_items, list):
            continue
        state_key = _normalize_state_label(state_name)
        state_trends: list[dict[str, Any]] = []
        for index, item in enumerate(trend_items):
            if not isinstance(item, dict):
                continue
            percentage = round(_safe_number(item.get("percentage"), 0.0), 2)
            state_trends.append(
                {
                    "crop": _canonical_crop_label(item.get("crop")),
                    "trend": "rising" if index == 0 else "stable",
                    "percentage": percentage,
                    "value": percentage,
                    "state": state_key,
                    "district": state_key,
                    "source": "local_dataset",
                    "relation": "primary" if index == 0 else "state_trend",
                }
            )
        normalized[state_key] = state_trends[:5]

    _deterministic_regional_trends = normalized
    return _deterministic_regional_trends


def _resolve_deterministic_selection(crop: str, state: str) -> tuple[str, str, dict[str, Any], list[dict[str, Any]], list[dict[str, Any]]]:
    normalized_state = _normalize_state_label(state)
    normalized_crop = _canonical_crop_label(crop)

    economics = _load_deterministic_economics()
    state_markets = _load_deterministic_state_markets()
    regional_trends = _load_deterministic_regional_trends()

    if normalized_state in economics and normalized_crop in economics[normalized_state]:
        selected_state = normalized_state
        selected_crop = normalized_crop
    else:
        selected_state = normalized_state if normalized_state in economics else next(iter(economics), normalized_state)
        selected_crop = normalized_crop if selected_state in economics and normalized_crop in economics[selected_state] else next(iter(economics.get(selected_state, {})), normalized_crop)

    economics_entry = economics.get(selected_state, {}).get(selected_crop)
    if economics_entry is None:
        for state_name, crop_map in economics.items():
            if crop_map:
                selected_state = state_name
                selected_crop, economics_entry = next(iter(crop_map.items()))
                break

    economics_entry = economics_entry or {
        "district": _title_label(state),
        "yield_per_acre": DEFAULT_YIELD_Q_PER_ACRE,
        "price_per_quintal": 0.0,
        "input_cost": INPUT_COST,
        "expected_profit_per_acre": 0.0,
        "margin": 0.0,
        "risk": "Unknown",
    }

    markets = state_markets.get(selected_state, {}).get(selected_crop, [])
    if not markets and state_markets.get(selected_state):
        first_crop_key, markets = next(iter(state_markets[selected_state].items()))
        selected_crop = first_crop_key

    trends = regional_trends.get(selected_state, [])
    if trends:
        trends = sorted(trends, key=lambda item: (-float(item.get("percentage", 0.0)), item.get("crop", "")))
        if not any(normalize(item.get("crop")) == normalize(selected_crop) for item in trends):
            trends = [
                {
                    "crop": selected_crop,
                    "trend": "rising",
                    "percentage": 85.0,
                    "value": 85.0,
                    "state": selected_state,
                    "district": economics_entry.get("district") or _title_label(state),
                    "source": "local_dataset",
                    "relation": "primary",
                },
                *trends[:4],
            ]

    if not trends:
        trends = [
            {
                "crop": selected_crop,
                "trend": "rising",
                "percentage": 85.0,
                "value": 85.0,
                "state": selected_state,
                "district": economics_entry.get("district") or _title_label(state),
                "source": "local_dataset",
                "relation": "primary",
            }
        ]

    return selected_state, selected_crop, economics_entry, markets, trends[:5]


def _normalize_deterministic_markets(markets: list[dict[str, Any]], *, state: str, crop: str) -> list[dict[str, Any]]:
    cleaned: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    for market in markets:
        if not isinstance(market, dict):
            continue
        market_name = _title_label(market.get("market"))
        district_name = _title_label(market.get("district"))
        if not market_name:
            continue
        key = (normalize(market_name), normalize(district_name))
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(
            {
                "market": market_name,
                "district": district_name or _title_label(state),
                "state": _normalize_state_label(state),
                "price": round(_safe_number(market.get("price"), 0.0), 2),
                "arrival_date": LOCAL_MARKET_ARRIVAL_DATE,
                "source": "local_dataset",
                "match_type": "deterministic_lookup",
                "commodity": crop,
            }
        )
    cleaned.sort(key=lambda item: item["price"], reverse=True)
    return cleaned


def _regional_trends(crop: str, state: str, district: str, display_crop: str | None = None) -> list[dict[str, Any]]:
    selected_state, selected_crop, economics_entry, _, trends = _resolve_deterministic_selection(crop, state)
    requested_label = _canonical_crop_label(display_crop or crop or selected_crop)
    district_label = _title_label(district) or economics_entry.get("district") or _title_label(selected_state)

    normalized: list[dict[str, Any]] = []
    for index, trend in enumerate(trends[:5]):
        crop_label = _canonical_crop_label(trend.get("crop"))
        percentage = round(_safe_number(trend.get("percentage"), 0.0), 2)
        normalized.append(
            {
                "crop": requested_label if index == 0 or normalize(crop_label) == normalize(selected_crop) else crop_label,
                "trend": "rising" if index == 0 or normalize(crop_label) == normalize(selected_crop) else str(trend.get("trend") or "stable"),
                "percentage": percentage,
                "value": percentage,
                "state": selected_state,
                "district": district_label,
                "source": "local_dataset",
                "relation": "primary" if index == 0 or normalize(crop_label) == normalize(selected_crop) else str(trend.get("relation") or "state_trend"),
            }
        )

    if not any(normalize(item["crop"]) == normalize(requested_label) for item in normalized):
        normalized.insert(
            0,
            {
                "crop": requested_label,
                "trend": "rising",
                "percentage": 85.0,
                "value": 85.0,
                "state": selected_state,
                "district": district_label,
                "source": "local_dataset",
                "relation": "primary",
            },
        )

    unique: list[dict[str, Any]] = []
    seen_crops: set[str] = set()
    for item in normalized:
        crop_key = normalize(item.get("crop"))
        if crop_key in seen_crops:
            continue
        seen_crops.add(crop_key)
        unique.append(item)
        if len(unique) >= 5:
            break
    return unique


def _build_deterministic_market_response(
    *,
    crop: str,
    state: str,
    district: str,
    land_size: Any,
    markets: list[dict[str, Any]] | None,
    regional_trends: list[dict[str, Any]] | None,
    source: str,
    match_type: str,
) -> dict[str, Any]:
    selected_state, selected_crop, economics_entry, fallback_markets, fallback_trends = _resolve_deterministic_selection(crop, state)
    market_source = markets if markets else fallback_markets
    trend_source = regional_trends if regional_trends else fallback_trends

    normalized_markets = _normalize_deterministic_markets(market_source, state=selected_state, crop=selected_crop)
    if not normalized_markets and fallback_markets:
        normalized_markets = _normalize_deterministic_markets(fallback_markets, state=selected_state, crop=selected_crop)

    price_per_quintal = _safe_number(economics_entry.get("price_per_quintal"), 0.0)
    yield_per_acre = _safe_number(economics_entry.get("yield_per_acre"), DEFAULT_YIELD_Q_PER_ACRE)
    input_cost = _safe_number(economics_entry.get("input_cost"), INPUT_COST)
    normalized_land_size = _normalize_land_size(land_size)

    revenue = yield_per_acre * normalized_land_size * price_per_quintal
    profit = revenue - input_cost
    margin = (profit / revenue * 100.0) if revenue > 0 else 0.0

    return {
        "success": bool(normalized_markets),
        "markets": normalized_markets,
        "regional_trends": _regional_trends(selected_crop, selected_state, district, display_crop=crop) if trend_source else _regional_trends(selected_crop, selected_state, district, display_crop=crop),
        "price_per_quintal": round(price_per_quintal, 2),
        "yield_per_acre": round(yield_per_acre, 2),
        "land_size": round(normalized_land_size, 2),
        "revenue": round(revenue, 2),
        "profit": round(profit, 2),
        "margin": round(margin, 2),
        "source": source,
        "match_type": match_type,
    }


def build_local_market_response(crop: str, state: str, district: str, land_size: Any) -> dict[str, Any]:
    selected_state, selected_crop, _, markets, trends = _resolve_deterministic_selection(crop, state)
    return _build_deterministic_market_response(
        crop=selected_crop or crop,
        state=selected_state or state,
        district=district,
        land_size=land_size,
        markets=markets,
        regional_trends=trends,
        source="local_dataset",
        match_type="deterministic_lookup",
    )


def build_empty_market_response(crop: str, state: str, district: str, land_size: Any, source: str, match_type: str = "none") -> dict[str, Any]:
    selected_state, selected_crop, _, markets, trends = _resolve_deterministic_selection(crop, state)
    return _build_deterministic_market_response(
        crop=selected_crop or crop,
        state=selected_state or state,
        district=district,
        land_size=land_size,
        markets=markets,
        regional_trends=trends,
        source=source,
        match_type=match_type,
    )


def build_market_response_from_agmarknet(
    crop: str,
    state: str,
    district: str,
    land_size: Any,
    markets: list[dict[str, Any]],
    match_type: str,
) -> dict[str, Any]:
    selected_state, selected_crop, _, _, trends = _resolve_deterministic_selection(crop, state)
    return _build_deterministic_market_response(
        crop=selected_crop or crop,
        state=selected_state or state,
        district=district,
        land_size=land_size,
        markets=markets,
        regional_trends=trends,
        source="agmarknet",
        match_type=match_type,
    )
