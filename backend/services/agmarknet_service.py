import json
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from typing import Any, Callable

from backend.config import Config
from backend.models.market_model import (
    get_agmarknet_catalog,
    get_latest_sync_status,
    has_fresh_agmarknet_cache,
    normalize_iso_date,
    query_agmarknet_records,
    record_agmarknet_sync_status,
    upsert_agmarknet_cache_records,
)

# Fixed official Open Government Data India host (prevents arbitrary URL fetching)
AGMARKNET_HOST = "api.data.gov.in"

# Optional search-convenience aliases for common local crop names.
# This NEVER restricts supported commodities — any arbitrary commodity name is queried directly.
COMMODITY_SEARCH_ALIASES: dict[str, list[str]] = {
    "paddy": ["Paddy(Dhan)(Common)", "Paddy(Dhan)(Basmati)", "Rice", "Paddy"],
    "red onion": ["Onion", "Red Onion"],
    "onion": ["Onion"],
    "groundnut": ["Groundnut", "Groundnut (Split)"],
    "chilli": ["Chilli Red", "Dry Chillies", "Green Chilli"],
}


def map_crop_to_agmarknet_commodity(crop_name: str) -> str:
    cleaned = crop_name.strip()
    candidates = COMMODITY_SEARCH_ALIASES.get(cleaned.lower())
    return candidates[0] if candidates else cleaned


def get_commodity_search_candidates(crop_name: str) -> list[str]:
    cleaned = crop_name.strip()
    if not cleaned:
        return []
    aliases = COMMODITY_SEARCH_ALIASES.get(cleaned.lower(), [])
    ordered = aliases + [cleaned]
    deduped: list[str] = []
    for item in ordered:
        if item and item not in deduped:
            deduped.append(item)
    return deduped


def _format_agmarknet_date_ddmmyyyy(date_str: str | None) -> str | None:
    iso = normalize_iso_date(date_str)
    if not iso:
        return None
    return datetime.strptime(iso, "%Y-%m-%d").strftime("%d/%m/%Y")


def parse_agmarknet_records(raw_records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Normalize official AGMARKNET quintal prices into ISO-dated LIVE records."""
    normalized: list[dict[str, Any]] = []
    for rec in raw_records:
        try:
            modal_quintal = float(rec.get("modal_price") or 0)
            min_quintal = float(rec.get("min_price") or modal_quintal)
            max_quintal = float(rec.get("max_price") or modal_quintal)
        except (TypeError, ValueError):
            continue

        if modal_quintal <= 0:
            continue

        market_name = str(rec.get("market") or "").strip()
        district = str(rec.get("district") or "").strip()
        state = str(rec.get("state") or "").strip()
        commodity = str(rec.get("commodity") or "").strip()
        arrival_iso = normalize_iso_date(rec.get("arrival_date"))

        if not market_name or not commodity or not arrival_iso:
            continue

        normalized.append(
            {
                "marketName": market_name,
                "district": district,
                "state": state,
                "commodity": commodity,
                "variety": str(rec.get("variety") or "").strip(),
                "grade": str(rec.get("grade") or "").strip(),
                "arrivalDate": arrival_iso,
                "modalPricePerQuintalInr": round(modal_quintal, 2),
                "modalPricePerKgInr": round(modal_quintal / 100.0, 2),
                "minPricePerQuintalInr": round(min_quintal, 2),
                "maxPricePerQuintalInr": round(max_quintal, 2),
                "recordType": "LIVE",
                "recordStatus": "LIVE",
                "isSampleData": False,
                "dataSource": "AGMARKNET (data.gov.in)",
            }
        )
    return normalized


def _default_http_get_json(url: str, timeout: float = 6.0) -> dict[str, Any]:
    req = urllib.request.Request(
        url,
        headers={"Accept": "application/json", "User-Agent": "VilaiPath-Backend/2.0"},
        method="GET",
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def _build_agmarknet_url(
    *,
    api_key: str,
    limit: int,
    offset: int,
    commodity: str | None = None,
    variety: str | None = None,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
    arrival_date_ddmmyyyy: str | None = None,
) -> str:
    params: dict[str, Any] = {
        "api-key": api_key,
        "format": "json",
        "limit": limit,
        "offset": offset,
    }
    if commodity and commodity.strip():
        params["filters[commodity]"] = commodity.strip()
    if variety and variety.strip():
        params["filters[variety]"] = variety.strip()
    if state and state.strip():
        params["filters[state]"] = state.strip()
    if district and district.strip():
        params["filters[district]"] = district.strip()
    if market and market.strip():
        params["filters[market]"] = market.strip()
    if arrival_date_ddmmyyyy:
        params["filters[arrival_date]"] = arrival_date_ddmmyyyy

    query = urllib.parse.urlencode(params)
    resource_id = urllib.parse.quote(Config.AGMARKNET_RESOURCE_ID, safe="")
    return f"https://{AGMARKNET_HOST}/resource/{resource_id}?{query}"


def _filter_records_by_date_range(
    records: list[dict[str, Any]],
    date_from: str | None,
    date_to: str | None,
) -> list[dict[str, Any]]:
    iso_from = normalize_iso_date(date_from)
    iso_to = normalize_iso_date(date_to)
    if not iso_from and not iso_to:
        return records
    filtered: list[dict[str, Any]] = []
    for r in records:
        arr = normalize_iso_date(r.get("arrivalDate"))
        if not arr:
            continue
        if iso_from and arr < iso_from:
            continue
        if iso_to and arr > iso_to:
            continue
        filtered.append(r)
    return filtered


def fetch_agmarknet_prices(
    *,
    crop_name: str = "",
    commodity: str | None = None,
    variety: str | None = None,
    state: str | None = "Tamil Nadu",
    district: str | None = None,
    market: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    limit: int = 50,
    offset: int = 0,
    fetch_all: bool = False,
    max_pages: int | None = None,
    use_cache: bool = True,
    latest_per_market_variety: bool = False,
    http_getter: Callable[[str], dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """
    Retrieve official AGMARKNET records with pagination, multi-filter support,
    historical MySQL persistence, and honest live/unavailable reporting.
    """
    target_term = (commodity or crop_name or "").strip()
    target_state = (state or "").strip()
    safe_limit = max(1, min(int(limit), 100))
    safe_offset = max(0, int(offset))
    pages_cap = max(1, min(int(max_pages or Config.AGMARKNET_MAX_PAGES), 20))

    iso_from = normalize_iso_date(date_from)
    iso_to = normalize_iso_date(date_to)
    exact_ddmmyyyy = (
        _format_agmarknet_date_ddmmyyyy(iso_from)
        if iso_from and iso_to and iso_from == iso_to
        else None
    )

    api_key = Config.DATA_GOV_API_KEY
    last_sync = get_latest_sync_status(commodity=target_term or None, state=target_state or None)

    # 1. Check preserved historical/cached DB rows if TTL is still fresh
    if use_cache and has_fresh_agmarknet_cache(
        commodity=target_term or None,
        crop_name=target_term or None,
        state=target_state or None,
        max_age_seconds=Config.AGMARKNET_CACHE_TTL_SECONDS,
    ):
        db_res = query_agmarknet_records(
            commodity=target_term or None,
            crop_name=target_term or None,
            variety=variety,
            state=target_state or None,
            district=district,
            market=market,
            date_from=iso_from,
            date_to=iso_to,
            limit=safe_limit,
            offset=safe_offset,
            latest_per_market_variety=latest_per_market_variety,
        )
        if db_res["records"] or not api_key:
            return {
                "available": len(db_res["records"]) > 0,
                "isLiveData": len(db_res["records"]) > 0,
                "fromCache": True,
                "source": "AGMARKNET (data.gov.in)" if db_res["records"] else "UNAVAILABLE",
                "reason": None
                if db_res["records"]
                else "No official AGMARKNET records matched the requested filters.",
                "records": db_res["records"],
                "pagination": {
                    "limit": safe_limit,
                    "offset": safe_offset,
                    "total": db_res["total"],
                    "returned": len(db_res["records"]),
                    "hasMore": safe_offset + len(db_res["records"]) < db_res["total"],
                },
                "lastSync": last_sync,
            }

    # 2. If API key is absent, check if historical official records exist in DB (only for historical lookups)
    if not api_key:
        stored_history = query_agmarknet_records(
            commodity=target_term or None,
            crop_name=target_term or None,
            variety=variety,
            state=target_state or None,
            district=district,
            market=market,
            date_from=iso_from,
            date_to=iso_to,
            limit=safe_limit,
            offset=safe_offset,
            latest_per_market_variety=latest_per_market_variety,
        )
        if stored_history["records"]:
            return {
                "available": True,
                "isLiveData": True,
                "fromCache": True,
                "source": "AGMARKNET (data.gov.in)",
                "reason": "Serving previously stored official AGMARKNET records (DATA_GOV_API_KEY not configured for live refresh).",
                "records": stored_history["records"],
                "pagination": {
                    "limit": safe_limit,
                    "offset": safe_offset,
                    "total": stored_history["total"],
                    "returned": len(stored_history["records"]),
                    "hasMore": safe_offset + len(stored_history["records"]) < stored_history["total"],
                },
                "lastSync": last_sync,
            }

        return {
            "available": False,
            "isLiveData": False,
            "fromCache": False,
            "source": "UNAVAILABLE",
            "reason": "DATA_GOV_API_KEY is not configured in server environment.",
            "records": [],
            "pagination": {
                "limit": safe_limit,
                "offset": safe_offset,
                "total": 0,
                "returned": 0,
                "hasMore": False,
            },
            "lastSync": last_sync,
        }

    # 3. Fetch live paginated records from official data.gov.in AGMARKNET API
    fetcher = http_getter or _default_http_get_json
    candidates = get_commodity_search_candidates(target_term) if target_term else [""]
    collected_records: list[dict[str, Any]] = []
    api_total = 0
    matched_commodity = target_term
    last_error: str | None = None

    for candidate_comm in candidates:
        page_offset = safe_offset
        candidate_collected: list[dict[str, Any]] = []
        candidate_total = 0
        pages_fetched = 0

        try:
            while pages_fetched < (pages_cap if fetch_all else 1):
                url = _build_agmarknet_url(
                    api_key=api_key,
                    limit=safe_limit,
                    offset=page_offset,
                    commodity=candidate_comm or None,
                    variety=variety,
                    state=target_state or None,
                    district=district,
                    market=market,
                    arrival_date_ddmmyyyy=exact_ddmmyyyy,
                )
                body = fetcher(url)
                if not isinstance(body, dict) or not isinstance(body.get("records"), list):
                    last_error = "Unexpected response format from AGMARKNET API."
                    break

                raw_batch = body["records"]
                candidate_total = int(body.get("total") or len(raw_batch))
                parsed_batch = parse_agmarknet_records(raw_batch)
                candidate_collected.extend(parsed_batch)
                pages_fetched += 1

                if not fetch_all or len(raw_batch) < safe_limit or (page_offset + len(raw_batch)) >= candidate_total:
                    break
                page_offset += len(raw_batch)
        except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError, ValueError) as exc:
            last_error = f"AGMARKNET API error: {exc}"
            continue

        if candidate_collected:
            collected_records = candidate_collected
            api_total = candidate_total
            matched_commodity = candidate_comm
            last_error = None
            break

    # Persist all fetched official records without overwriting previous dates or distinct varieties
    stored_count = 0
    if collected_records:
        try:
            stored_count = upsert_agmarknet_cache_records(
                crop_name=target_term or matched_commodity,
                records=collected_records,
            )
            record_agmarknet_sync_status(
                scope_key=f"{matched_commodity or 'ALL'}::{target_state or 'ALL'}",
                commodity=matched_commodity or "ALL",
                state=target_state or "ALL",
                records_fetched=len(collected_records),
                records_stored=stored_count,
                status="OK",
            )
        except Exception:
            pass
    else:
        try:
            record_agmarknet_sync_status(
                scope_key=f"{target_term or 'ALL'}::{target_state or 'ALL'}",
                commodity=target_term or "ALL",
                state=target_state or "ALL",
                records_fetched=0,
                records_stored=0,
                status="ERROR" if last_error else "EMPTY",
                error_message=last_error or "No live AGMARKNET records returned.",
            )
        except Exception:
            pass

    filtered_live = _filter_records_by_date_range(collected_records, iso_from, iso_to)
    refreshed_sync = get_latest_sync_status(commodity=matched_commodity or None, state=target_state or None)

    if filtered_live:
        return {
            "available": True,
            "isLiveData": True,
            "fromCache": False,
            "source": "AGMARKNET (data.gov.in)",
            "reason": None,
            "records": filtered_live,
            "pagination": {
                "limit": safe_limit,
                "offset": safe_offset,
                "total": max(api_total, len(filtered_live)),
                "returned": len(filtered_live),
                "hasMore": (safe_offset + len(collected_records)) < api_total,
            },
            "lastSync": refreshed_sync,
        }

    # On API error or empty live window, check if preserved historical DB rows satisfy query
    fallback_db = query_agmarknet_records(
        commodity=target_term or None,
        crop_name=target_term or None,
        variety=variety,
        state=target_state or None,
        district=district,
        market=market,
        date_from=iso_from,
        date_to=iso_to,
        limit=safe_limit,
        offset=safe_offset,
        latest_per_market_variety=latest_per_market_variety,
    )
    if fallback_db["records"]:
        return {
            "available": True,
            "isLiveData": True,
            "fromCache": True,
            "source": "AGMARKNET (data.gov.in)",
            "reason": last_error or "Serving preserved historical AGMARKNET records from database.",
            "records": fallback_db["records"],
            "pagination": {
                "limit": safe_limit,
                "offset": safe_offset,
                "total": fallback_db["total"],
                "returned": len(fallback_db["records"]),
                "hasMore": (safe_offset + len(fallback_db["records"])) < fallback_db["total"],
            },
            "lastSync": refreshed_sync,
        }

    scope_desc = f"{target_term or 'selected criteria'} in {target_state or 'India'}"
    return {
        "available": False,
        "isLiveData": False,
        "fromCache": False,
        "source": "UNAVAILABLE",
        "reason": last_error or f"No official AGMARKNET records available for {scope_desc}.",
        "records": [],
        "pagination": {
            "limit": safe_limit,
            "offset": safe_offset,
            "total": 0,
            "returned": 0,
            "hasMore": False,
        },
        "lastSync": refreshed_sync,
    }


def sync_agmarknet_catalog(
    *,
    state: str = "Tamil Nadu",
    commodity: str = "",
    max_pages: int = 3,
    page_size: int = 100,
    http_getter: Callable[[str], dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Synchronize paginated official AGMARKNET records to discover commodities & markets dynamically."""
    res = fetch_agmarknet_prices(
        crop_name=commodity,
        commodity=commodity or None,
        state=state,
        limit=page_size,
        offset=0,
        fetch_all=True,
        max_pages=max_pages,
        use_cache=False,
        http_getter=http_getter,
    )
    catalog = get_agmarknet_catalog()
    return {
        "synced": bool(res.get("isLiveData")),
        "source": res.get("source"),
        "reason": res.get("reason"),
        "fetchedRecords": len(res.get("records") or []),
        "catalog": catalog,
    }
