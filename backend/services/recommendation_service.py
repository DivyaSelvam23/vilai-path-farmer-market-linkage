import re
from typing import Any

from backend.models.market_model import (
    get_market_distances_map,
    get_transport_configs,
    list_buyer_demand,
    list_market_prices,
    list_markets,
    normalize_iso_date,
)
from backend.services.agmarknet_service import fetch_agmarknet_prices
from backend.services.transport_service import calculate_transport_estimate

DEMAND_SCORE_MAP = {
    "High": 100,
    "Steady": 76,
    "Moderate": 52,
}

# Reference road distances (km) between key Tamil Nadu agricultural hubs for transport estimation
TN_DISTRICT_DISTANCES: dict[str, dict[str, int]] = {
    "thanjavur": {"thanjavur": 16, "kumbakonam": 40, "tiruchirappalli": 58, "erode": 192, "salem": 175, "coimbatore": 245, "madurai": 164, "pollachi": 260, "chennai": 340, "vellore": 290, "dindigul": 152, "tirunelveli": 310, "karur": 132, "namakkal": 150, "cuddalore": 148, "villupuram": 182},
    "kumbakonam": {"thanjavur": 40, "kumbakonam": 12, "tiruchirappalli": 92, "erode": 208, "salem": 184, "coimbatore": 258, "madurai": 196, "pollachi": 278, "chennai": 295, "vellore": 265, "dindigul": 182, "tirunelveli": 340, "karur": 165, "cuddalore": 115, "villupuram": 145},
    "tiruchirappalli": {"thanjavur": 58, "kumbakonam": 92, "tiruchirappalli": 14, "erode": 142, "salem": 136, "coimbatore": 208, "madurai": 132, "pollachi": 224, "chennai": 330, "vellore": 250, "dindigul": 98, "tirunelveli": 288, "karur": 78, "namakkal": 88, "cuddalore": 190, "villupuram": 170},
    "erode": {"thanjavur": 192, "kumbakonam": 208, "tiruchirappalli": 142, "erode": 14, "salem": 62, "coimbatore": 98, "madurai": 194, "pollachi": 112, "chennai": 400, "vellore": 270, "dindigul": 145, "tirunelveli": 330, "karur": 68, "namakkal": 56, "krishnagiri": 155},
    "salem": {"thanjavur": 175, "kumbakonam": 184, "tiruchirappalli": 136, "erode": 62, "salem": 12, "coimbatore": 158, "madurai": 226, "pollachi": 168, "chennai": 340, "vellore": 210, "dindigul": 170, "tirunelveli": 365, "karur": 102, "namakkal": 52, "krishnagiri": 112, "villupuram": 205},
    "coimbatore": {"thanjavur": 245, "kumbakonam": 258, "tiruchirappalli": 208, "erode": 98, "salem": 158, "coimbatore": 15, "madurai": 212, "pollachi": 42, "chennai": 500, "vellore": 365, "dindigul": 155, "tirunelveli": 355, "karur": 132, "namakkal": 152, "krishnagiri": 255},
    "madurai": {"thanjavur": 164, "kumbakonam": 196, "tiruchirappalli": 132, "erode": 194, "salem": 226, "coimbatore": 212, "madurai": 14, "pollachi": 175, "chennai": 462, "vellore": 382, "dindigul": 64, "tirunelveli": 162, "karur": 142, "namakkal": 176, "tuticorin": 145},
    "pollachi": {"thanjavur": 260, "kumbakonam": 278, "tiruchirappalli": 224, "erode": 112, "salem": 168, "coimbatore": 42, "madurai": 175, "pollachi": 12, "dindigul": 118, "tirunelveli": 310, "karur": 148},
}


def _format_inr(amount: float) -> str:
    rounded = int(round(amount))
    return f"₹{rounded:,}"


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.strip().lower()).strip("-")
    return slug or "market"


def _fallback_sample_price(crop_name: str, demand_level: str) -> float:
    normalized = crop_name.strip().lower()
    h = 0
    for ch in normalized:
        h = (h * 31 + ord(ch)) % 45
    factor = 4.2 if demand_level == "High" else (2.4 if demand_level == "Steady" else 0.8)
    return round(24 + h + factor, 2)


def _fallback_distance(origin_location: str, market_name: str) -> int:
    seed = sum(ord(ch) for ch in origin_location.strip())
    return 25 + ((seed + len(market_name) * 7) % 145)


def estimate_agmarknet_market_distance_km(
    origin_location: str,
    market_name: str,
    district: str,
) -> tuple[int, bool]:
    """Estimate road haulage distance in km for an AGMARKNET mandi (always clearly labelled as estimated)."""
    origin_key = origin_location.strip().lower()
    dist_key = district.strip().lower()
    market_lower = market_name.strip().lower()

    if origin_key and (origin_key == dist_key or origin_key in market_lower):
        return 16, True

    origin_row = TN_DISTRICT_DISTANCES.get(origin_key)
    if origin_row and dist_key in origin_row:
        return origin_row[dist_key], True

    if dist_key in TN_DISTRICT_DISTANCES and origin_key in TN_DISTRICT_DISTANCES[dist_key]:
        return TN_DISTRICT_DISTANCES[dist_key][origin_key], True

    return _fallback_distance(origin_location, f"{district}:{market_name}"), True


def _select_latest_market_varieties(records: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Keep the most recent arrival date record for each distinct (state, district, market, commodity, variety)."""
    sorted_rows = sorted(
        records,
        key=lambda r: (
            normalize_iso_date(r.get("arrivalDate")) or "",
            float(r.get("modalPricePerQuintalInr") or 0),
        ),
        reverse=True,
    )
    selected: list[dict[str, Any]] = []
    seen: set[tuple[str, str, str, str, str]] = set()
    for rec in sorted_rows:
        key = (
            str(rec.get("state") or "").strip().lower(),
            str(rec.get("district") or "").strip().lower(),
            str(rec.get("marketName") or "").strip().lower(),
            str(rec.get("commodity") or "").strip().lower(),
            str(rec.get("variety") or "").strip().lower(),
        )
        if key in seen:
            continue
        seen.add(key)
        selected.append(rec)
    return selected


def _build_live_agmarknet_evaluations(
    *,
    live_records: list[dict[str, Any]],
    crop_name: str,
    quantity_kg: float,
    farmer_location: str,
    vehicle_type: str,
    custom_rate_per_km: float | None,
    vehicle_configs: dict[str, dict[str, Any]],
    last_sync: dict[str, Any] | None,
    reason: str | None,
) -> dict[str, Any]:
    latest_rows = _select_latest_market_varieties(live_records)
    safe_qty_kg = max(1.0, float(quantity_kg))
    raw_list: list[dict[str, Any]] = []

    for rec in latest_rows:
        market_name = str(rec.get("marketName") or "").strip()
        district = str(rec.get("district") or "").strip()
        state = str(rec.get("state") or "").strip()
        commodity = str(rec.get("commodity") or crop_name).strip()
        variety = str(rec.get("variety") or "").strip()
        grade = str(rec.get("grade") or "").strip()
        arrival_date = normalize_iso_date(rec.get("arrivalDate")) or str(rec.get("arrivalDate") or "")
        last_fetched_at = str(rec.get("lastFetchedAt") or rec.get("fetchedAt") or "").strip()

        price_per_kg = float(rec["modalPricePerKgInr"])
        price_per_quintal = round(float(rec["modalPricePerQuintalInr"]), 2)
        min_quintal = round(float(rec.get("minPricePerQuintalInr") or price_per_quintal), 2)
        max_quintal = round(float(rec.get("maxPricePerQuintalInr") or price_per_quintal), 2)

        distance_km, dist_estimated = estimate_agmarknet_market_distance_km(
            farmer_location, market_name, district
        )
        gross_value_inr = round(price_per_kg * safe_qty_kg)
        default_loading_fee = 550.0
        logistics = calculate_transport_estimate(
            distance_km=distance_km,
            quantity_kg=safe_qty_kg,
            vehicle_type=vehicle_type,
            base_loading_fee_inr=default_loading_fee,
            custom_rate_per_km=custom_rate_per_km,
            gross_value_inr=gross_value_inr,
            vehicle_configs=vehicle_configs or None,
        )

        market_uid = (
            f"agm-{_slugify(state)}-{_slugify(district)}-{_slugify(market_name)}"
            + (f"-{_slugify(variety)}" if variety else "")
        )

        raw_list.append(
            {
                "market": {
                    "id": market_uid,
                    "name": market_name,
                    "district": district,
                    "state": state,
                    "marketType": "Regulated APMC Mandi",
                    "supportedCrops": [commodity],
                    "commodity": commodity,
                    "variety": variety,
                    "grade": grade,
                    "samplePricesPerKg": {commodity: price_per_kg},
                    "demandLevel": "Unavailable",
                    "demandVerified": False,
                    "demandStatus": "UNAVAILABLE",
                    "activeSampleBuyers": None,
                    "buyerNotes": "Official AGMARKNET dataset does not publish active buyer counts.",
                    "distanceByOriginKm": {farmer_location: distance_km},
                    "distanceEstimated": dist_estimated,
                    "baseLoadingFeeInr": default_loading_fee,
                    "operatingHours": "Check local mandi schedule",
                    "paymentCycle": "Per APMC mandi rules",
                    "recordType": "LIVE",
                    "isSampleData": False,
                    "dataSource": str(rec.get("dataSource") or "AGMARKNET (data.gov.in)"),
                    "arrivalDate": arrival_date,
                    "lastFetchedAt": last_fetched_at,
                    "minPricePerQuintalInr": min_quintal,
                    "maxPricePerQuintalInr": max_quintal,
                },
                "recordType": "LIVE",
                "isSampleData": False,
                "distanceKm": distance_km,
                "distanceEstimated": dist_estimated,
                "samplePricePerKg": price_per_kg,
                "samplePricePerQuintal": price_per_quintal,
                "minPricePerQuintalInr": min_quintal,
                "maxPricePerQuintalInr": max_quintal,
                "grossValueInr": gross_value_inr,
                "transportCostInr": logistics["transportCostInr"],
                "loadingAndTollInr": logistics["loadingAndTollInr"],
                "totalLogisticsInr": logistics["totalLogisticsInr"],
                "estimatedNetInr": logistics["estimatedNetInr"],
                "netPerKgInr": logistics["netPerKgInr"],
            }
        )

    max_net = max(max(item["estimatedNetInr"] for item in raw_list), 1)
    max_dist = max(max(item["distanceKm"] for item in raw_list), 100)
    for item in raw_list:
        net_score = (item["estimatedNetInr"] / max_net) * 82.0
        proximity_score = max(0.0, (1.0 - item["distanceKm"] / max(280.0, float(max_dist))) * 18.0)
        item["recommendationScore"] = round(net_score + proximity_score)

    raw_list.sort(
        key=lambda x: (x["estimatedNetInr"], x["recommendationScore"]),
        reverse=True,
    )

    best_net_id = max(raw_list, key=lambda x: x["estimatedNetInr"])["market"]["id"]
    closest_id = min(raw_list, key=lambda x: x["distanceKm"])["market"]["id"]
    lowest_net = min(item["estimatedNetInr"] for item in raw_list)

    for idx, item in enumerate(raw_list):
        market = item["market"]
        market_id = market["id"]
        if market_id == best_net_id or idx == 0:
            tag = "Best Net Return"
        elif market_id == closest_id:
            tag = "Closest Local Option"
        else:
            tag = "Alternative Option"

        variety_note = f" ({market['variety']})" if market.get("variety") else ""
        extra_gain = item["estimatedNetInr"] - lowest_net
        reasons = [
            f"Verified AGMARKNET modal price of ₹{item['samplePricePerKg']:.2f}/kg (₹{item['samplePricePerQuintal']:.0f}/qtl){variety_note} on {market['arrivalDate']}.",
            f"Estimated net after {_format_inr(item['totalLogisticsInr'])} haulage ({item['distanceKm']} km est.) is {_format_inr(item['estimatedNetInr'])} — actual payout depends on lot grade and local freight.",
            "Official buyer demand data is unavailable in the AGMARKNET feed; confirm active buyers locally before dispatch.",
        ]
        if extra_gain > 0:
            reasons.append(
                f"Estimated {_format_inr(extra_gain)} higher net realization than the lowest-net live market in this comparison."
            )

        if item["distanceKm"] > 120:
            tradeoff = f"Longer estimated {item['distanceKm']} km haul increases freight uncertainty and transit shrink."
        else:
            tradeoff = "Official modal price verified; transport cost and local buyer absorption remain estimates."

        item["recommendationTag"] = tag
        item["reasons"] = reasons
        item["tradeoffNote"] = tradeoff

    live_prices_kg = [item["samplePricePerKg"] for item in raw_list]
    arrival_dates = [
        str(item["market"]["arrivalDate"])
        for item in raw_list
        if item["market"].get("arrivalDate")
    ]
    fetched_times = [
        str(item["market"]["lastFetchedAt"])
        for item in raw_list
        if item["market"].get("lastFetchedAt")
    ]

    live_stats = {
        "highestPricePerKg": round(max(live_prices_kg), 2),
        "averagePricePerKg": round(sum(live_prices_kg) / len(live_prices_kg), 2),
        "lowestPricePerKg": round(min(live_prices_kg), 2),
        "marketCount": len(raw_list),
        "latestArrivalDate": max(arrival_dates) if arrival_dates else None,
        "lastFetchedAt": max(fetched_times) if fetched_times else (last_sync.get("lastSyncedAt") if last_sync else None),
    }

    return {
        "isDemoData": False,
        "dataMode": "LIVE",
        "sourceLabel": "Official AGMARKNET (data.gov.in) Live Market Prices",
        "liveStats": live_stats,
        "agmarknetStatus": {
            "isLiveData": True,
            "matchedLiveMarkets": len(raw_list),
            "reason": reason,
            "lastSyncedAt": live_stats["lastFetchedAt"],
            "latestArrivalDate": live_stats["latestArrivalDate"],
        },
        "evaluations": raw_list,
    }


def compare_and_recommend_markets(
    *,
    crop_name: str,
    quantity_kg: float,
    farmer_location: str,
    vehicle_type: str = "mini-truck",
    custom_rate_per_km: float | None = None,
    variety: str | None = None,
    state: str | None = None,
    district: str | None = None,
    market: str | None = None,
    date_from: str | None = None,
    date_to: str | None = None,
    limit: int = 50,
    offset: int = 0,
    live_only: bool = False,
    agmarknet_override: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Compare markets cleanly with strict LIVE vs. SAMPLE separation:
    - When official AGMARKNET records exist, evaluate ONLY actual AGMARKNET markets
      (never mixing sample prices or fake sample buyer demand).
    - When official AGMARKNET data is unavailable and live_only=False, fall back
      explicitly to clearly labelled SAMPLE/DEMO dataset.
    """
    vehicle_configs = get_transport_configs()

    agmarknet_result = (
        agmarknet_override
        if agmarknet_override is not None
        else fetch_agmarknet_prices(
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
            latest_per_market_variety=True,
        )
    )

    live_records = [
        r
        for r in (agmarknet_result.get("records") or [])
        if r.get("isSampleData") is False and float(r.get("modalPricePerKgInr") or 0) > 0
    ]

    if live_records:
        return _build_live_agmarknet_evaluations(
            live_records=live_records,
            crop_name=crop_name,
            quantity_kg=quantity_kg,
            farmer_location=farmer_location,
            vehicle_type=vehicle_type,
            custom_rate_per_km=custom_rate_per_km,
            vehicle_configs=vehicle_configs,
            last_sync=agmarknet_result.get("lastSync"),
            reason=agmarknet_result.get("reason"),
        )

    if live_only:
        return {
            "isDemoData": False,
            "dataMode": "UNAVAILABLE",
            "sourceLabel": "Official AGMARKNET Data Unavailable",
            "liveStats": None,
            "agmarknetStatus": {
                "isLiveData": False,
                "matchedLiveMarkets": 0,
                "reason": agmarknet_result.get("reason")
                or f"No official AGMARKNET records found for {crop_name}.",
                "lastSyncedAt": (agmarknet_result.get("lastSync") or {}).get("lastSyncedAt"),
                "latestArrivalDate": None,
            },
            "evaluations": [],
        }

    # Explicit 100% SAMPLE fallback when official AGMARKNET records are unavailable
    markets = list_markets()
    crop_prices = {
        row["market_id"]: row for row in list_market_prices(crop_name=crop_name)
    }
    demand_rows = {
        row["market_id"]: row for row in list_buyer_demand(crop_name=crop_name)
    }
    distances_map = get_market_distances_map(farmer_location)
    safe_qty_kg = max(1.0, float(quantity_kg))
    raw_list: list[dict[str, Any]] = []

    for m in markets:
        market_id = m["market_id"]
        price_row = crop_prices.get(market_id)
        demand_row = demand_rows.get(market_id)

        demand_level = (
            str(demand_row["demand_level"])
            if demand_row
            else ("High" if "Co-op" in m["market_name"] else "Steady")
        )
        active_buyers = int(demand_row["active_sample_buyers"]) if demand_row else 10
        buyer_notes = (
            str(demand_row["buyer_notes"])
            if demand_row and demand_row.get("buyer_notes")
            else "Sample buyer demand note for academic demonstration."
        )
        price_per_kg = (
            float(price_row["sample_price_per_kg_inr"])
            if price_row
            else _fallback_sample_price(crop_name, demand_level)
        )
        price_per_quintal = round(price_per_kg * 100)
        distance_km = (
            distances_map[market_id]
            if market_id in distances_map
            else _fallback_distance(farmer_location, m["market_name"])
        )

        gross_value_inr = round(price_per_kg * safe_qty_kg)
        logistics = calculate_transport_estimate(
            distance_km=distance_km,
            quantity_kg=safe_qty_kg,
            vehicle_type=vehicle_type,
            base_loading_fee_inr=float(m["base_loading_fee_inr"]),
            custom_rate_per_km=custom_rate_per_km,
            gross_value_inr=gross_value_inr,
            vehicle_configs=vehicle_configs or None,
        )

        raw_list.append(
            {
                "market": {
                    "id": market_id,
                    "name": m["market_name"],
                    "district": m["district"],
                    "state": "Tamil Nadu",
                    "marketType": m["market_type"],
                    "supportedCrops": [crop_name],
                    "samplePricesPerKg": {crop_name: price_per_kg},
                    "demandLevel": demand_level,
                    "demandVerified": False,
                    "demandStatus": "SAMPLE",
                    "activeSampleBuyers": active_buyers,
                    "buyerNotes": buyer_notes,
                    "distanceByOriginKm": {farmer_location: distance_km},
                    "distanceEstimated": market_id not in distances_map,
                    "baseLoadingFeeInr": float(m["base_loading_fee_inr"]),
                    "operatingHours": m["operating_hours"],
                    "paymentCycle": m["payment_cycle"],
                    "recordType": "SAMPLE",
                    "isSampleData": True,
                    "dataSource": "Sample / Demo Data",
                    "arrivalDate": None,
                    "lastFetchedAt": None,
                },
                "recordType": "SAMPLE",
                "isSampleData": True,
                "distanceKm": distance_km,
                "samplePricePerKg": price_per_kg,
                "samplePricePerQuintal": price_per_quintal,
                "grossValueInr": gross_value_inr,
                "transportCostInr": logistics["transportCostInr"],
                "loadingAndTollInr": logistics["loadingAndTollInr"],
                "totalLogisticsInr": logistics["totalLogisticsInr"],
                "estimatedNetInr": logistics["estimatedNetInr"],
                "netPerKgInr": logistics["netPerKgInr"],
            }
        )

    if not raw_list:
        return {
            "isDemoData": True,
            "dataMode": "SAMPLE_FALLBACK",
            "sourceLabel": "Sample / Demo Dataset (No Markets Seeded)",
            "liveStats": None,
            "agmarknetStatus": {
                "isLiveData": False,
                "matchedLiveMarkets": 0,
                "reason": agmarknet_result.get("reason"),
            },
            "evaluations": [],
        }

    max_net = max(max(item["estimatedNetInr"] for item in raw_list), 1)
    for item in raw_list:
        net_score = (item["estimatedNetInr"] / max_net) * 65.0
        demand_score = (DEMAND_SCORE_MAP.get(item["market"]["demandLevel"], 60) / 100.0) * 23.0
        proximity_score = max(0.0, (1.0 - item["distanceKm"] / 280.0) * 12.0)
        item["recommendationScore"] = round(net_score + demand_score + proximity_score)

    raw_list.sort(key=lambda x: x["recommendationScore"], reverse=True)

    best_net_id = max(raw_list, key=lambda x: x["estimatedNetInr"])["market"]["id"]
    closest_id = min(raw_list, key=lambda x: x["distanceKm"])["market"]["id"]
    highest_demand_id = max(
        raw_list, key=lambda x: int(x["market"]["activeSampleBuyers"] or 0)
    )["market"]["id"]
    lowest_net = min(item["estimatedNetInr"] for item in raw_list)

    for idx, item in enumerate(raw_list):
        market_obj = item["market"]
        market_id = market_obj["id"]
        if market_id == best_net_id or idx == 0:
            tag = "Best Net Return"
        elif market_id == closest_id:
            tag = "Closest Local Option"
        elif market_id == highest_demand_id or market_obj["demandLevel"] == "High":
            tag = "High Buyer Demand"
        else:
            tag = "Alternative Option"

        extra_gain = item["estimatedNetInr"] - lowest_net
        reasons = [
            f"Estimated net payout of {_format_inr(item['estimatedNetInr'])} (using sample price) after deducting {_format_inr(item['totalLogisticsInr'])} in estimated transport and loading costs.",
            f"{market_obj['demandLevel']} sample buyer demand with {market_obj['activeSampleBuyers']} active sample buyers ({market_obj['paymentCycle']}).",
        ]
        if extra_gain > 0:
            reasons.append(
                f"Generates {_format_inr(extra_gain)} more estimated net realization compared to the lowest-net sample option."
            )
        if item["distanceKm"] <= 45:
            reasons.append(
                f"Short {item['distanceKm']} km haul from {farmer_location} reduces transit risk and turnaround time."
            )

        if item["distanceKm"] > 120:
            tradeoff = f"Longer {item['distanceKm']} km transit requires covered transport and early-morning dispatch."
        elif market_obj["demandLevel"] == "Moderate":
            tradeoff = "Lower sample buyer volume means larger lots may take longer to clear."
        else:
            tradeoff = "Balanced distance, sample buyer demand, and estimated logistics cost."

        item["recommendationTag"] = tag
        item["reasons"] = reasons
        item["tradeoffNote"] = tradeoff

    return {
        "isDemoData": True,
        "dataMode": "SAMPLE_FALLBACK",
        "sourceLabel": "Sample / Demo Dataset served by Python Flask + MySQL REST API",
        "liveStats": None,
        "agmarknetStatus": {
            "isLiveData": False,
            "matchedLiveMarkets": 0,
            "reason": agmarknet_result.get("reason"),
            "lastSyncedAt": (agmarknet_result.get("lastSync") or {}).get("lastSyncedAt"),
            "latestArrivalDate": None,
        },
        "evaluations": raw_list,
    }
