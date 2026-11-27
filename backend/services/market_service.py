from __future__ import annotations

import os
import re
from threading import Lock
from difflib import SequenceMatcher
from typing import Any

import requests

from core.config import settings
from services.market_local_engine import (
    build_empty_market_response,
    build_local_market_response,
    build_market_response_from_agmarknet,
    should_use_local_market_engine,
)


MARKET_API_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
REQUEST_TIMEOUT_SECONDS = 10
DEFAULT_LIMIT = 200

_cache: dict[tuple[str, str, str, str, str], dict[str, Any]] = {}
_cache_lock = Lock()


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
}


def _coerce_text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip().lower()


def _strip_brackets(text: str) -> str:
    cleaned = re.sub(r"[\(\)\[\]\{\}]", " ", text)
    cleaned = re.sub(r"[^a-z0-9\s]+", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned


def _compact_text(text: str) -> str:
    return _strip_brackets(_coerce_text(text))


def _canonical_crop(crop: Any) -> str:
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
    canonical = _canonical_crop(normalized)
    if canonical and canonical in _CROP_ALIAS_MAP:
        aliases.update(_CROP_ALIAS_MAP[canonical])
        aliases.add(canonical)

    return {alias for alias in aliases if alias}


def _is_close_match(left: str, right: str) -> bool:
    if not left or not right:
        return False

    if left == right:
        return True

    if left in right or right in left:
        return True

    return SequenceMatcher(None, left, right).ratio() >= 0.82


def normalize(text: Any) -> str:
    return _coerce_text(text)


def clean_crop_name(crop: str) -> str:
    return _compact_text(crop)


def normalize_crop(crop: str) -> str:
    return _canonical_crop(crop)


def _match_location_score(record_state: str, record_district: str, state: str, district: str) -> tuple[int, bool, bool]:
    state_norm = _compact_text(state)
    district_norm = _compact_text(district)
    record_state_norm = _compact_text(record_state)
    record_district_norm = _compact_text(record_district)

    district_match = bool(
        district_norm
        and record_district_norm
        and _is_close_match(record_district_norm, district_norm)
    )
    state_match = bool(
        state_norm
        and record_state_norm
        and _is_close_match(record_state_norm, state_norm)
    )

    if district_match:
        tier = 0
    elif state_match:
        tier = 1
    else:
        tier = 2

    return tier, state_match, district_match


def _extract_market_price(record: dict[str, Any]) -> float:
    for key in ("modal_price", "min_price", "max_price", "price"):
        if key in record:
            value = _to_float(record.get(key))
            if value > 0:
                return value
    return 0.0


def _commodity_matches(query_crop: str, candidate_commodity: str) -> tuple[bool, str]:
    query_clean = clean_crop_name(query_crop)
    candidate_clean = clean_crop_name(candidate_commodity)
    query_aliases = _crop_aliases(query_clean)
    candidate_aliases = _crop_aliases(candidate_clean)

    if not query_clean or not candidate_clean:
        return False, "empty"

    if query_clean == candidate_clean:
        return True, "exact"

    if query_aliases.intersection(candidate_aliases):
        return True, "alias"

    if any(alias in candidate_clean for alias in query_aliases):
        return True, "partial"

    if any(alias in query_clean for alias in candidate_aliases):
        return True, "partial"

    if _is_close_match(query_clean, candidate_clean):
        return True, "fuzzy"

    return False, "none"


def match_market_data(
    data: list[dict[str, Any]],
    state: str,
    district: str,
    crop: str,
) -> tuple[list[dict[str, Any]] | None, str]:
    normalized_query = clean_crop_name(crop)
    canonical_query = normalize_crop(normalized_query)
    query_aliases = _crop_aliases(normalized_query)
    candidate_logs: list[dict[str, Any]] = []
    scored_matches: list[tuple[tuple[int, float, str], dict[str, Any], str, bool, bool]] = []

    print("MARKET_MATCH_SEARCH:", {
        "searched_crop": crop,
        "normalized_crop": normalized_query,
        "canonical_crop": canonical_query,
        "state": state,
        "district": district,
    })

    for item in data:
        if not isinstance(item, dict):
            continue

        commodity_raw = item.get("commodity")
        commodity_clean = clean_crop_name(commodity_raw)
        if not commodity_clean:
            continue

        is_match, match_reason = _commodity_matches(canonical_query or normalized_query, commodity_clean)
        if not is_match and query_aliases:
            candidate_aliases = _crop_aliases(commodity_clean)
            if query_aliases.intersection(candidate_aliases):
                is_match = True
                match_reason = "alias"

        if not is_match:
            continue

        record_state = normalize(item.get("state"))
        record_district = normalize(item.get("district"))
        tier, state_match, district_match = _match_location_score(record_state, record_district, state, district)
        price = _extract_market_price(item)

        candidate_logs.append({
            "commodity": commodity_clean,
            "state": record_state,
            "district": record_district,
            "price": price,
            "match_reason": match_reason,
            "state_match": state_match,
            "district_match": district_match,
            "tier": tier,
        })

        scored_matches.append(((tier, -price, commodity_clean), item, match_reason, state_match, district_match))

    if not scored_matches:
        sample_commodities = []
        for record in data[:20]:
            if isinstance(record, dict):
                commodity = clean_crop_name(record.get("commodity"))
                if commodity:
                    sample_commodities.append(commodity)

        print("MARKET_MATCH_SAMPLE_COMMODITIES:", sample_commodities)
        print("MARKET_MATCHED_COMMODITIES: []")
        print("MARKET_MATCH_STATE_MATCHES: []")
        print("MARKET_MATCH_DISTRICT_MATCHES: []")
        return None, "none"

    scored_matches.sort(key=lambda entry: entry[0])
    top_matches = scored_matches[:5]

    matched_commodities = [entry[1].get("commodity") for entry in top_matches if entry[1].get("commodity")]
    state_matches = [entry[1].get("district") or entry[1].get("state") for entry in top_matches if entry[3]]
    district_matches = [entry[1].get("district") or entry[1].get("state") for entry in top_matches if entry[4]]

    print("MARKET_MATCH_SAMPLE_COMMODITIES:", [log["commodity"] for log in candidate_logs[:10]])
    print("MARKET_MATCHED_COMMODITIES:", matched_commodities)
    print("MARKET_MATCH_STATE_MATCHES:", state_matches)
    print("MARKET_MATCH_DISTRICT_MATCHES:", district_matches)

    best_tier = top_matches[0][0][0]
    if best_tier == 0:
        match_type = "district_matches"
    elif best_tier == 1:
        match_type = "state_matches"
    else:
        match_type = "fallback_matches"

    return [entry[1] for entry in top_matches], match_type


def _to_float(value: Any) -> float:
    try:
        if value in (None, ""):
            return 0.0
        return float(value)
    except (TypeError, ValueError):
        return 0.0


def _build_error(message: str) -> dict[str, Any]:
    return {
        "markets": [],
    }


def fetch_market_price(
    crop: str,
    state: str,
    district: str = "",
    commodity: str = "",
    land_size: Any = 1.0,
    strict: bool = False,
) -> dict[str, Any]:
    crop_value = (commodity or crop).strip()
    state_value = state.strip()
    district_value = district.strip()
    land_size_value = land_size

    if not crop_value or not state_value:
        return build_empty_market_response(
            crop_value or crop,
            state_value or state,
            district_value,
            land_size_value,
            source="validation_error",
        )

    cache_mode = "local" if should_use_local_market_engine() else "agmarknet"
    cache_key = (
        cache_mode,
        normalize(crop_value),
        normalize(state_value),
        normalize(district_value),
        f"{float(land_size_value or 0):.4f}",
    )

    with _cache_lock:
        cached_response = _cache.get(cache_key)
    if cached_response is not None:
        return cached_response

    if should_use_local_market_engine():
        local_response = build_local_market_response(crop_value, state_value, district_value, land_size_value)
        with _cache_lock:
            _cache[cache_key] = local_response
        return local_response

    api_key = (
        os.getenv("API_KEY")
        or getattr(settings, "API_KEY", "")
        or os.getenv("DATA_GOV_IN_API_KEY")
    ).strip()

    if not api_key:
        return _build_error("No market data available for this crop")

    params = {
        "api-key": api_key,
        "format": "json",
        "limit": DEFAULT_LIMIT,
    }

    print("MARKET_PRICE_REQUEST_PARAMS:", {"crop": crop_value, "state": state_value, **params})

    try:
        response = requests.get(MARKET_API_URL, params=params, timeout=REQUEST_TIMEOUT_SECONDS)
        response.raise_for_status()
        payload = response.json()
    except requests.exceptions.Timeout:
        fallback_response = build_empty_market_response(
            crop_value,
            state_value,
            district_value,
            land_size_value,
            source="agmarknet_timeout",
        )
        with _cache_lock:
            _cache[cache_key] = fallback_response
        return fallback_response
    except requests.exceptions.RequestException as exc:
        print(f"Market API request failed: {exc}")
        fallback_response = build_empty_market_response(
            crop_value,
            state_value,
            district_value,
            land_size_value,
            source="agmarknet_error",
        )
        with _cache_lock:
            _cache[cache_key] = fallback_response
        return fallback_response
    except ValueError:
        fallback_response = build_empty_market_response(
            crop_value,
            state_value,
            district_value,
            land_size_value,
            source="agmarknet_parse_error",
        )
        with _cache_lock:
            _cache[cache_key] = fallback_response
        return fallback_response

    records = payload.get("records") if isinstance(payload, dict) else None
    if not isinstance(records, list) or not records:
        fallback_response = build_empty_market_response(
            crop_value,
            state_value,
            district_value,
            land_size_value,
            source="agmarknet_empty_records",
        )
        with _cache_lock:
            _cache[cache_key] = fallback_response
        return fallback_response

    print("MARKET_PRICE_RECORD_COUNT:", len(records))

    sample_commodities = []
    for record in records[:20]:
        if isinstance(record, dict):
            commodity = clean_crop_name(record.get("commodity"))
            if commodity:
                sample_commodities.append(commodity)

    print("MARKET_MATCH_SAMPLE_COMMODITIES:", sample_commodities)
    print("MARKET_MATCH_SEARCH_CONTEXT:", {
        "searched_crop": crop_value,
        "normalized_crop": clean_crop_name(crop_value),
        "canonical_crop": normalize_crop(crop_value),
        "state": state_value,
        "district": district_value,
    })

    normalized_records = [record for record in records if isinstance(record, dict)]
    markets, match_type = match_market_data(
        normalized_records,
        state_value,
        district_value,
        crop_value,
    )
    print("MARKET_PRICE_MATCH_TYPE:", match_type)
    
    if not markets:
        print(
            "MARKET_MATCH_FAILURE:",
            {
                "searched_crop": crop_value,
                "normalized_crop": clean_crop_name(crop_value),
                "canonical_crop": normalize_crop(crop_value),
                "state": state_value,
                "district": district_value,
            },
        )
        fallback_response = build_empty_market_response(
            crop_value,
            state_value,
            district_value,
            land_size_value,
            source="agmarknet_no_matches",
        )
        with _cache_lock:
            _cache[cache_key] = fallback_response
        return fallback_response

    selected_markets = [
        {
            "state": m.get("state"),
            "district": m.get("district"),
            "market": m.get("market"),
            "price": _extract_market_price(m),
        }
        for m in markets
    ]

    print("MARKET_MATCH_FINAL_SELECTED_MARKETS:", selected_markets)

    result = build_market_response_from_agmarknet(
        crop_value,
        state_value,
        district_value,
        land_size_value,
        selected_markets,
        match_type,
    )

    with _cache_lock:
        _cache[cache_key] = result

    return result


class MarketService:
    @staticmethod
    def get_prices(crop: str, state: str, district: str = "", land_size: Any = 1.0):
        market_response = fetch_market_price(crop, state, district=district, land_size=land_size)
        markets = market_response.get("markets", [])
        if not markets:
            return []
        return markets
