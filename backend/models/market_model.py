from datetime import datetime, timezone
from typing import Any

from backend.config import Config
from backend.database.db import get_db


def list_markets() -> list[dict[str, Any]]:
    with get_db() as db:
        return db.fetch_all("SELECT * FROM markets ORDER BY market_name ASC")


def list_market_prices(crop_name: str | None = None) -> list[dict[str, Any]]:
    with get_db() as db:
        if crop_name:
            rows = db.fetch_all(
                """
                SELECT m.market_id, m.market_name, m.district, m.market_type,
                       m.operating_hours, m.payment_cycle, m.base_loading_fee_inr,
                       p.crop_name, p.sample_price_per_kg_inr, p.is_sample_data,
                       d.demand_level, d.active_sample_buyers, d.buyer_notes
                FROM markets m
                JOIN market_crop_prices p ON m.market_id = p.market_id
                LEFT JOIN buyer_demand d
                  ON m.market_id = d.market_id AND p.crop_name = d.crop_name
                WHERE LOWER(p.crop_name) = LOWER(%s)
                ORDER BY p.sample_price_per_kg_inr DESC
                """,
                (crop_name.strip(),),
            )
        else:
            rows = db.fetch_all(
                """
                SELECT m.market_id, m.market_name, m.district, m.market_type,
                       m.operating_hours, m.payment_cycle, m.base_loading_fee_inr,
                       p.crop_name, p.sample_price_per_kg_inr, p.is_sample_data,
                       d.demand_level, d.active_sample_buyers, d.buyer_notes
                FROM markets m
                JOIN market_crop_prices p ON m.market_id = p.market_id
                LEFT JOIN buyer_demand d
                  ON m.market_id = d.market_id AND p.crop_name = d.crop_name
                ORDER BY p.crop_name ASC, p.sample_price_per_kg_inr DESC
                """
            )
        return rows


def upsert_sample_market_price(
    *,
    market_id: str,
    crop_name: str,
    sample_price_per_kg_inr: float,
) -> dict[str, Any]:
    with get_db() as db:
        existing = db.fetch_one(
            "SELECT price_id FROM market_crop_prices WHERE market_id = %s AND crop_name = %s",
            (market_id, crop_name),
        )
        if existing:
            db.execute(
                """
                UPDATE market_crop_prices
                SET sample_price_per_kg_inr = %s, is_sample_data = 1
                WHERE market_id = %s AND crop_name = %s
                """,
                (sample_price_per_kg_inr, market_id, crop_name),
            )
        else:
            db.execute(
                """
                INSERT INTO market_crop_prices
                (market_id, crop_name, sample_price_per_kg_inr, is_sample_data)
                VALUES (%s, %s, %s, 1)
                """,
                (market_id, crop_name, sample_price_per_kg_inr),
            )
        row = db.fetch_one(
            "SELECT * FROM market_crop_prices WHERE market_id = %s AND crop_name = %s",
            (market_id, crop_name),
        )
        assert row is not None
        return row


def list_buyer_demand(crop_name: str | None = None) -> list[dict[str, Any]]:
    with get_db() as db:
        if crop_name:
            return db.fetch_all(
                """
                SELECT d.demand_id, d.market_id, m.market_name, m.district, m.market_type,
                       d.crop_name, d.demand_level, d.active_sample_buyers, d.buyer_notes, d.is_sample_data
                FROM buyer_demand d
                JOIN markets m ON d.market_id = m.market_id
                WHERE LOWER(d.crop_name) = LOWER(%s)
                ORDER BY d.active_sample_buyers DESC
                """,
                (crop_name.strip(),),
            )
        return db.fetch_all(
            """
            SELECT d.demand_id, d.market_id, m.market_name, m.district, m.market_type,
                   d.crop_name, d.demand_level, d.active_sample_buyers, d.buyer_notes, d.is_sample_data
            FROM buyer_demand d
            JOIN markets m ON d.market_id = m.market_id
            ORDER BY d.crop_name ASC, d.active_sample_buyers DESC
            """
        )


def upsert_buyer_demand(
    *,
    market_id: str,
    crop_name: str,
    demand_level: str,
    active_sample_buyers: int,
    buyer_notes: str,
) -> dict[str, Any]:
    with get_db() as db:
        existing = db.fetch_one(
            "SELECT demand_id FROM buyer_demand WHERE market_id = %s AND crop_name = %s",
            (market_id, crop_name),
        )
        if existing:
            db.execute(
                """
                UPDATE buyer_demand
                SET demand_level = %s, active_sample_buyers = %s, buyer_notes = %s, is_sample_data = 1
                WHERE market_id = %s AND crop_name = %s
                """,
                (demand_level, active_sample_buyers, buyer_notes, market_id, crop_name),
            )
        else:
            db.execute(
                """
                INSERT INTO buyer_demand
                (market_id, crop_name, demand_level, active_sample_buyers, buyer_notes, is_sample_data)
                VALUES (%s, %s, %s, %s, %s, 1)
                """,
                (market_id, crop_name, demand_level, active_sample_buyers, buyer_notes),
            )
        row = db.fetch_one(
            "SELECT * FROM buyer_demand WHERE market_id = %s AND crop_name = %s",
            (market_id, crop_name),
        )
        assert row is not None
        return row


def get_market_distances_map(origin_location: str) -> dict[str, int]:
    with get_db() as db:
        rows = db.fetch_all(
            "SELECT market_id, distance_km FROM market_distances WHERE LOWER(origin_location) = LOWER(%s)",
            (origin_location.strip(),),
        )
        return {str(r["market_id"]): int(r["distance_km"]) for r in rows}


def get_transport_configs() -> dict[str, dict[str, Any]]:
    with get_db() as db:
        rows = db.fetch_all("SELECT * FROM transport_rate_configs")
        return {
            str(r["vehicle_type"]): {
                "vehicleType": r["vehicle_type"],
                "label": r["label"],
                "ratePerKmInr": float(r["rate_per_km_inr"]),
                "maxCapacityKg": int(r["max_capacity_kg"]),
                "description": r["description"],
            }
            for r in rows
        }


def list_facilitator_logs(limit: int = 25) -> list[dict[str, Any]]:
    safe_limit = max(1, min(int(limit), 100))
    with get_db() as db:
        rows = db.fetch_all(
            "SELECT * FROM facilitator_logs ORDER BY log_id DESC LIMIT %s",
            (safe_limit,),
        )
        return [
            {
                "id": f"fac-{r['log_id']}",
                "farmerName": r["farmer_name"],
                "village": r["village"],
                "cropName": r["crop_name"],
                "quantityKg": float(r["quantity_kg"]),
                "recommendedMarket": r["recommended_market"],
                "estimatedNetInr": float(r["estimated_net_inr"]),
                "assistedAt": str(r["assisted_at"]),
            }
            for r in rows
        ]


def create_facilitator_log(
    *,
    farmer_name: str,
    village: str,
    crop_name: str,
    quantity_kg: float,
    recommended_market: str,
    estimated_net_inr: float,
) -> dict[str, Any]:
    with get_db() as db:
        log_id = db.insert(
            """
            INSERT INTO facilitator_logs
            (farmer_name, village, crop_name, quantity_kg, recommended_market, estimated_net_inr)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (
                farmer_name,
                village,
                crop_name,
                quantity_kg,
                recommended_market,
                estimated_net_inr,
            ),
        )
        row = db.fetch_one(
            "SELECT * FROM facilitator_logs WHERE log_id = %s", (log_id,)
        )
        assert row is not None
        return {
            "id": f"fac-{row['log_id']}",
            "farmerName": row["farmer_name"],
            "village": row["village"],
            "cropName": row["crop_name"],
            "quantityKg": float(row["quantity_kg"]),
            "recommendedMarket": row["recommended_market"],
            "estimatedNetInr": float(row["estimated_net_inr"]),
            "assistedAt": str(row["assisted_at"]),
        }


def _parse_utc_timestamp(value: Any) -> datetime | None:
    if isinstance(value, datetime):
        return value if value.tzinfo else value.replace(tzinfo=timezone.utc)
    text = str(value or "").strip()
    if not text:
        return None
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%dT%H:%M:%S"):
        try:
            return datetime.strptime(text[:19], fmt).replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def normalize_iso_date(value: Any) -> str | None:
    """Normalize DD/MM/YYYY, DD-MM-YYYY, or YYYY-MM-DD strings into YYYY-MM-DD."""
    if value is None:
        return None
    if hasattr(value, "strftime"):
        return value.strftime("%Y-%m-%d")
    text = str(value).strip()
    if not text:
        return None
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(text[:10], fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def _serialize_agmarknet_row(r: dict[str, Any]) -> dict[str, Any]:
    fetched_dt = _parse_utc_timestamp(r.get("fetched_at"))
    arrival_iso = normalize_iso_date(r.get("arrival_date")) or str(r.get("arrival_date") or "")
    return {
        "cacheId": int(r["cache_id"]) if r.get("cache_id") is not None else None,
        "marketName": str(r["market_name"]),
        "district": str(r["district"]),
        "state": str(r["state"]),
        "cropName": str(r["crop_name"]),
        "commodity": str(r["commodity"]),
        "variety": str(r.get("variety") or ""),
        "grade": str(r.get("grade") or ""),
        "arrivalDate": arrival_iso,
        "minPricePerQuintalInr": float(r["min_price_quintal_inr"]),
        "maxPricePerQuintalInr": float(r["max_price_quintal_inr"]),
        "modalPricePerQuintalInr": float(r["modal_price_quintal_inr"]),
        "modalPricePerKgInr": float(r["modal_price_per_kg_inr"]),
        "recordType": "LIVE",
        "recordStatus": str(r.get("record_status") or "LIVE"),
        "isSampleData": False,
        "dataSource": str(r.get("source_name") or "AGMARKNET (data.gov.in)"),
        "lastFetchedAt": fetched_dt.strftime("%Y-%m-%d %H:%M:%S UTC") if fetched_dt else "",
        "fetchedAt": fetched_dt.strftime("%Y-%m-%d %H:%M:%S UTC") if fetched_dt else "",
    }


def _build_agmarknet_where_clauses(
    *,
    commodity: str | None = None,
    crop_name: str | None = None,
    variety: str | None = None,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
) -> tuple[str, list[Any]]:
    clauses = ["is_sample_data = 0"]
    params: list[Any] = []

    target_comm = (commodity or "").strip()
    target_crop = (crop_name or "").strip()
    if target_comm and target_crop and target_comm.lower() != target_crop.lower():
        clauses.append("(LOWER(commodity) LIKE LOWER(%s) OR LOWER(crop_name) LIKE LOWER(%s))")
        params.extend([f"%{target_comm}%", f"%{target_crop}%"])
    elif target_comm or target_crop:
        term = target_comm or target_crop
        clauses.append("(LOWER(commodity) LIKE LOWER(%s) OR LOWER(crop_name) LIKE LOWER(%s))")
        params.extend([f"%{term}%", f"%{term}%"])

    if variety and variety.strip():
        clauses.append("LOWER(variety) LIKE LOWER(%s)")
        params.append(f"%{variety.strip()}%")
    if state and state.strip():
        clauses.append("LOWER(state) = LOWER(%s)")
        params.append(state.strip())
    if district and district.strip():
        clauses.append("LOWER(district) LIKE LOWER(%s)")
        params.append(f"%{district.strip()}%")
    if market and market.strip():
        clauses.append("LOWER(market_name) LIKE LOWER(%s)")
        params.append(f"%{market.strip()}%")

    iso_from = normalize_iso_date(date_from)
    iso_to = normalize_iso_date(date_to)
    if iso_from:
        clauses.append("arrival_date >= %s")
        params.append(iso_from)
    if iso_to:
        clauses.append("arrival_date <= %s")
        params.append(iso_to)

    return " AND ".join(clauses), params


def has_fresh_agmarknet_cache(
    *,
    commodity: str | None = None,
    crop_name: str | None = None,
    state: str | None = None,
    max_age_seconds: int = 21600,
) -> bool:
    """Check whether fresh AGMARKNET sync exists within TTL without deleting historical rows."""
    if max_age_seconds <= 0:
        return False
    where_sql, params = _build_agmarknet_where_clauses(
        commodity=commodity, crop_name=crop_name, state=state
    )
    with get_db() as db:
        row = db.fetch_one(
            f"SELECT MAX(fetched_at) AS latest_fetched FROM agmarknet_price_cache WHERE {where_sql}",
            tuple(params),
        )
    if not row or not row.get("latest_fetched"):
        return False
    fetched_dt = _parse_utc_timestamp(row["latest_fetched"])
    if not fetched_dt:
        return False
    age = (datetime.now(timezone.utc) - fetched_dt).total_seconds()
    return age <= max_age_seconds


def query_agmarknet_records(
    *,
    commodity: str | None = None,
    crop_name: str | None = None,
    variety: str | None = None,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    limit: int = 50,
    offset: int = 0,
    latest_per_market_variety: bool = False,
) -> dict[str, Any]:
    """
    Query stored official AGMARKNET records with pagination and date filtering.
    Historical rows are NEVER deleted after cache TTL expiry.
    """
    safe_limit = max(1, min(int(limit), 250))
    safe_offset = max(0, int(offset))
    where_sql, params = _build_agmarknet_where_clauses(
        commodity=commodity,
        crop_name=crop_name,
        variety=variety,
        state=state,
        district=district,
        market=market,
        date_from=date_from,
        date_to=date_to,
    )

    with get_db() as db:
        if latest_per_market_variety:
            all_rows = db.fetch_all(
                f"""
                SELECT * FROM agmarknet_price_cache
                WHERE {where_sql}
                ORDER BY arrival_date DESC, modal_price_quintal_inr DESC
                """,
                tuple(params),
            )
            seen_keys: set[tuple[str, str, str, str, str]] = set()
            deduped: list[dict[str, Any]] = []
            for r in all_rows:
                key = (
                    str(r["state"]).lower(),
                    str(r["district"]).lower(),
                    str(r["market_name"]).lower(),
                    str(r["commodity"]).lower(),
                    str(r.get("variety") or "").lower(),
                )
                if key not in seen_keys:
                    seen_keys.add(key)
                    deduped.append(r)
            total = len(deduped)
            sliced = deduped[safe_offset : safe_offset + safe_limit]
            return {
                "records": [_serialize_agmarknet_row(r) for r in sliced],
                "total": total,
                "limit": safe_limit,
                "offset": safe_offset,
            }

        count_row = db.fetch_one(
            f"SELECT COUNT(*) AS total FROM agmarknet_price_cache WHERE {where_sql}",
            tuple(params),
        )
        total = int(count_row["total"]) if count_row else 0
        rows = db.fetch_all(
            f"""
            SELECT * FROM agmarknet_price_cache
            WHERE {where_sql}
            ORDER BY arrival_date DESC, modal_price_quintal_inr DESC, market_name ASC
            LIMIT %s OFFSET %s
            """,
            tuple(params + [safe_limit, safe_offset]),
        )
    return {
        "records": [_serialize_agmarknet_row(r) for r in rows],
        "total": total,
        "limit": safe_limit,
        "offset": safe_offset,
    }


def get_cached_agmarknet_prices(
    *,
    crop_name: str,
    state: str = "Tamil Nadu",
    max_age_seconds: int = 21600,
    limit: int = 20,
    variety: str | None = None,
    district: str | None = None,
    market: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    offset: int = 0,
    ignore_ttl: bool = False,
) -> list[dict[str, Any]]:
    """Return official AGMARKNET records (all retained history if ignore_ttl=True or within TTL)."""
    if not ignore_ttl and not has_fresh_agmarknet_cache(
        crop_name=crop_name, state=state, max_age_seconds=max_age_seconds
    ):
        return []
    result = query_agmarknet_records(
        crop_name=crop_name,
        commodity=crop_name,
        variety=variety,
        state=state,
        district=district,
        market=market,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
    )
    return result["records"]


def upsert_agmarknet_cache_records(
    *,
    crop_name: str = "",
    records: list[dict[str, Any]],
) -> int:
    """
    Persist official AGMARKNET records in agmarknet_price_cache with is_sample_data = FALSE.
    Unique key includes (state, district, market_name, commodity, variety, arrival_date),
    preserving historical dates AND distinct varieties.
    """
    if not records:
        return 0

    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    stored = 0
    with get_db() as db:
        for rec in records:
            market_name = str(rec.get("marketName") or "").strip()
            district = str(rec.get("district") or "").strip()
            state = str(rec.get("state") or "Tamil Nadu").strip() or "Tamil Nadu"
            commodity = str(rec.get("commodity") or crop_name).strip()
            resolved_crop = str(crop_name or commodity).strip() or commodity
            variety = str(rec.get("variety") or "").strip()
            grade = str(rec.get("grade") or "").strip()
            arrival_iso = normalize_iso_date(rec.get("arrivalDate"))
            source_name = str(rec.get("dataSource") or "AGMARKNET (data.gov.in)").strip()
            min_q = float(rec.get("minPricePerQuintalInr") or 0)
            max_q = float(rec.get("maxPricePerQuintalInr") or 0)
            modal_q = float(rec.get("modalPricePerQuintalInr") or 0)
            modal_kg = float(rec.get("modalPricePerKgInr") or 0)

            if not market_name or not commodity or not arrival_iso or modal_q <= 0 or modal_kg <= 0:
                continue

            existing = db.fetch_one(
                """
                SELECT cache_id, crop_name FROM agmarknet_price_cache
                WHERE state = %s
                  AND district = %s
                  AND market_name = %s
                  AND commodity = %s
                  AND variety = %s
                  AND arrival_date = %s
                """,
                (state, district, market_name, commodity, variety, arrival_iso),
            )
            if existing:
                db.execute(
                    """
                    UPDATE agmarknet_price_cache
                    SET crop_name = %s,
                        grade = %s,
                        min_price_quintal_inr = %s,
                        max_price_quintal_inr = %s,
                        modal_price_quintal_inr = %s,
                        modal_price_per_kg_inr = %s,
                        source_name = %s,
                        record_status = 'LIVE',
                        is_sample_data = 0,
                        fetched_at = %s
                    WHERE cache_id = %s
                    """,
                    (
                        resolved_crop,
                        grade,
                        min_q,
                        max_q,
                        modal_q,
                        modal_kg,
                        source_name,
                        now_str,
                        int(existing["cache_id"]),
                    ),
                )
            else:
                db.execute(
                    """
                    INSERT INTO agmarknet_price_cache
                    (market_name, district, state, crop_name, commodity, variety, grade,
                     min_price_quintal_inr, max_price_quintal_inr,
                     modal_price_quintal_inr, modal_price_per_kg_inr,
                     arrival_date, source_name, record_status, is_sample_data, fetched_at, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'LIVE', 0, %s, %s)
                    """,
                    (
                        market_name,
                        district,
                        state,
                        resolved_crop,
                        commodity,
                        variety,
                        grade,
                        min_q,
                        max_q,
                        modal_q,
                        modal_kg,
                        arrival_iso,
                        source_name,
                        now_str,
                        now_str,
                    ),
                )
            stored += 1
    return stored


def record_agmarknet_sync_status(
    *,
    scope_key: str,
    commodity: str,
    state: str,
    records_fetched: int,
    records_stored: int,
    status: str,
    error_message: str = "",
) -> None:
    now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    with get_db() as db:
        existing = db.fetch_one(
            "SELECT sync_id FROM agmarknet_sync_status WHERE scope_key = %s",
            (scope_key[:160],),
        )
        if existing:
            db.execute(
                """
                UPDATE agmarknet_sync_status
                SET commodity = %s,
                    state = %s,
                    last_synced_at = %s,
                    records_fetched = %s,
                    records_stored = %s,
                    status = %s,
                    error_message = %s
                WHERE sync_id = %s
                """,
                (
                    commodity[:120],
                    state[:80],
                    now_str,
                    int(records_fetched),
                    int(records_stored),
                    status[:40],
                    error_message[:255],
                    int(existing["sync_id"]),
                ),
            )
        else:
            db.execute(
                """
                INSERT INTO agmarknet_sync_status
                (scope_key, commodity, state, last_synced_at, records_fetched, records_stored, status, error_message)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """,
                (
                    scope_key[:160],
                    commodity[:120],
                    state[:80],
                    now_str,
                    int(records_fetched),
                    int(records_stored),
                    status[:40],
                    error_message[:255],
                ),
            )


def get_latest_sync_status(
    *,
    commodity: str | None = None,
    state: str | None = None,
) -> dict[str, Any] | None:
    with get_db() as db:
        if commodity and state:
            row = db.fetch_one(
                """
                SELECT * FROM agmarknet_sync_status
                WHERE LOWER(commodity) = LOWER(%s) AND LOWER(state) = LOWER(%s)
                ORDER BY last_synced_at DESC LIMIT 1
                """,
                (commodity.strip(), state.strip()),
            )
            if row:
                return _serialize_sync_row(row)
        row = db.fetch_one(
            "SELECT * FROM agmarknet_sync_status ORDER BY last_synced_at DESC LIMIT 1"
        )
        return _serialize_sync_row(row) if row else None


def _serialize_sync_row(row: dict[str, Any]) -> dict[str, Any]:
    dt = _parse_utc_timestamp(row.get("last_synced_at"))
    return {
        "scopeKey": row["scope_key"],
        "commodity": row["commodity"],
        "state": row["state"],
        "lastSyncedAt": dt.strftime("%Y-%m-%d %H:%M:%S UTC") if dt else str(row.get("last_synced_at") or ""),
        "recordsFetched": int(row.get("records_fetched") or 0),
        "recordsStored": int(row.get("records_stored") or 0),
        "status": str(row.get("status") or ""),
        "errorMessage": str(row.get("error_message") or ""),
    }


def get_agmarknet_history(
    *,
    commodity: str | None = None,
    crop_name: str | None = None,
    variety: str | None = None,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    limit: int = 100,
    offset: int = 0,
) -> dict[str, Any]:
    """Return preserved historical daily AGMARKNET prices and daily trend aggregation."""
    where_sql, params = _build_agmarknet_where_clauses(
        commodity=commodity,
        crop_name=crop_name,
        variety=variety,
        state=state,
        district=district,
        market=market,
        date_from=date_from,
        date_to=date_to,
    )
    safe_limit = max(1, min(int(limit), 250))
    safe_offset = max(0, int(offset))

    with get_db() as db:
        count_row = db.fetch_one(
            f"SELECT COUNT(*) AS total FROM agmarknet_price_cache WHERE {where_sql}",
            tuple(params),
        )
        total = int(count_row["total"]) if count_row else 0

        rows = db.fetch_all(
            f"""
            SELECT * FROM agmarknet_price_cache
            WHERE {where_sql}
            ORDER BY arrival_date DESC, modal_price_quintal_inr DESC
            LIMIT %s OFFSET %s
            """,
            tuple(params + [safe_limit, safe_offset]),
        )

        daily_rows = db.fetch_all(
            f"""
            SELECT arrival_date,
                   AVG(modal_price_per_kg_inr) AS avg_modal_kg,
                   MIN(modal_price_per_kg_inr) AS min_modal_kg,
                   MAX(modal_price_per_kg_inr) AS max_modal_kg,
                   AVG(modal_price_quintal_inr) AS avg_modal_quintal,
                   COUNT(*) AS entry_count,
                   COUNT(DISTINCT market_name) AS market_count
            FROM agmarknet_price_cache
            WHERE {where_sql}
            GROUP BY arrival_date
            ORDER BY arrival_date ASC
            """,
            tuple(params),
        )

    series = [
        {
            "date": normalize_iso_date(d["arrival_date"]) or str(d["arrival_date"]),
            "avgModalPricePerKgInr": round(float(d["avg_modal_kg"]), 2),
            "minModalPricePerKgInr": round(float(d["min_modal_kg"]), 2),
            "maxModalPricePerKgInr": round(float(d["max_modal_kg"]), 2),
            "avgModalPricePerQuintalInr": round(float(d["avg_modal_quintal"]), 2),
            "entryCount": int(d["entry_count"]),
            "marketCount": int(d["market_count"]),
        }
        for d in daily_rows
    ]

    trend_summary: dict[str, Any] = {
        "daysAvailable": len(series),
        "latestDate": series[-1]["date"] if series else None,
        "latestAvgPerKg": series[-1]["avgModalPricePerKgInr"] if series else None,
        "previousAvgPerKg": series[-2]["avgModalPricePerKgInr"] if len(series) >= 2 else None,
        "changePct": None,
    }
    if len(series) >= 2 and series[-2]["avgModalPricePerKgInr"] > 0:
        prev = series[-2]["avgModalPricePerKgInr"]
        curr = series[-1]["avgModalPricePerKgInr"]
        trend_summary["changePct"] = round(((curr - prev) / prev) * 100.0, 2)

    return {
        "total": total,
        "limit": safe_limit,
        "offset": safe_offset,
        "records": [_serialize_agmarknet_row(r) for r in rows],
        "dailySeries": series,
        "trendSummary": trend_summary,
    }


def get_agmarknet_catalog() -> dict[str, Any]:
    """Return dynamically discovered commodities, varieties, states, districts, and markets."""
    with get_db() as db:
        rows = db.fetch_all(
            """
            SELECT DISTINCT commodity, variety, state, district, market_name, arrival_date
            FROM agmarknet_price_cache
            WHERE is_sample_data = 0
            ORDER BY commodity ASC, state ASC, district ASC, market_name ASC
            """
        )

    commodities_set: set[str] = set()
    states_set: set[str] = set()
    varieties_by_commodity: dict[str, set[str]] = {}
    districts_by_state: dict[str, set[str]] = {}
    markets_map: dict[tuple[str, str, str], dict[str, str]] = {}
    latest_date: str | None = None

    for r in rows:
        comm = str(r["commodity"]).strip()
        var = str(r.get("variety") or "").strip()
        st = str(r["state"]).strip()
        dist = str(r["district"]).strip()
        mkt = str(r["market_name"]).strip()
        arr = normalize_iso_date(r.get("arrival_date"))
        if arr and (latest_date is None or arr > latest_date):
            latest_date = arr

        if comm:
            commodities_set.add(comm)
            vset = varieties_by_commodity.setdefault(comm, set())
            if var:
                vset.add(var)
        if st:
            states_set.add(st)
            dset = districts_by_state.setdefault(st, set())
            if dist:
                dset.add(dist)
        if mkt:
            markets_map[(st, dist, mkt)] = {
                "marketName": mkt,
                "district": dist,
                "state": st,
            }

    last_sync = get_latest_sync_status()
    return {
        "commodities": sorted(commodities_set),
        "varietiesByCommodity": {k: sorted(v) for k, v in sorted(varieties_by_commodity.items())},
        "states": sorted(states_set),
        "districtsByState": {k: sorted(v) for k, v in sorted(districts_by_state.items())},
        "markets": sorted(markets_map.values(), key=lambda x: (x["state"], x["district"], x["marketName"])),
        "totalStoredRecords": len(rows),
        "latestArrivalDate": latest_date,
        "lastSync": last_sync,
        "configStatus": Config.get_safe_status(),
    }
