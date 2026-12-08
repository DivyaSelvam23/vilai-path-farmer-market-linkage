from flask import Blueprint, jsonify, request

from backend.models.market_model import (
    create_facilitator_log,
    get_agmarknet_catalog,
    get_agmarknet_history,
    get_transport_configs,
    list_buyer_demand,
    list_facilitator_logs,
    list_market_prices,
    list_markets,
    upsert_buyer_demand,
    upsert_sample_market_price,
)
from backend.services.agmarknet_service import (
    fetch_agmarknet_prices,
    sync_agmarknet_catalog,
)
from backend.services.recommendation_service import compare_and_recommend_markets
from backend.services.transport_service import calculate_transport_estimate

market_bp = Blueprint("markets", __name__, url_prefix="/api")

ALLOWED_DEMAND = ("High", "Steady", "Moderate")


def _parse_bool(value: Any, default: bool = False) -> bool:
    if value is None:
        return default
    return str(value).strip().lower() in ("1", "true", "yes", "on")


@market_bp.get("/markets/agmarknet")
def get_agmarknet_prices():
    commodity = str(
        request.args.get("commodity") or request.args.get("crop") or ""
    ).strip()
    variety = str(request.args.get("variety") or "").strip() or None
    raw_state = request.args.get("state")
    state = "" if (raw_state is None or raw_state.strip().lower() == "all") else raw_state.strip()
    district = str(request.args.get("district") or "").strip() or None
    market = str(request.args.get("market") or "").strip() or None
    arrival_date = str(request.args.get("arrival_date") or "").strip() or None
    date_from = str(request.args.get("date_from") or "").strip() or arrival_date
    date_to = str(request.args.get("date_to") or "").strip() or arrival_date
    fetch_all = _parse_bool(request.args.get("fetch_all"), False)
    use_cache = _parse_bool(request.args.get("use_cache"), True)

    try:
        limit = int(request.args.get("limit", "50"))
        offset = int(request.args.get("offset", "0"))
    except ValueError:
        return jsonify({"error": "limit and offset must be integers."}), 400

    result = fetch_agmarknet_prices(
        crop_name=commodity,
        commodity=commodity or None,
        variety=variety,
        state=state,
        district=district,
        market=market,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
        fetch_all=fetch_all,
        use_cache=use_cache,
    )
    return jsonify(result), 200


@market_bp.get("/markets/agmarknet/history")
def get_agmarknet_price_history():
    commodity = str(
        request.args.get("commodity") or request.args.get("crop") or ""
    ).strip() or None
    variety = str(request.args.get("variety") or "").strip() or None
    raw_state = request.args.get("state")
    state = None if (raw_state is None or raw_state.strip().lower() in ("", "all")) else raw_state.strip()
    district = str(request.args.get("district") or "").strip() or None
    market = str(request.args.get("market") or "").strip() or None
    date_from = str(request.args.get("date_from") or "").strip() or None
    date_to = str(request.args.get("date_to") or "").strip() or None

    try:
        limit = int(request.args.get("limit", "100"))
        offset = int(request.args.get("offset", "0"))
    except ValueError:
        return jsonify({"error": "limit and offset must be integers."}), 400

    history = get_agmarknet_history(
        commodity=commodity,
        crop_name=commodity,
        variety=variety,
        state=state,
        district=district,
        market=market,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
    )
    return (
        jsonify(
            {
                "isSampleData": False,
                "source": "AGMARKNET (data.gov.in)",
                **history,
            }
        ),
        200,
    )


@market_bp.get("/markets/agmarknet/metadata")
@market_bp.get("/markets/agmarknet/commodities")
def get_agmarknet_metadata():
    catalog = get_agmarknet_catalog()
    return jsonify(catalog), 200


@market_bp.post("/markets/agmarknet/sync")
def trigger_agmarknet_sync():
    data = request.get_json(silent=True) or {}
    state = str(data.get("state") or "Tamil Nadu").strip()
    if state.lower() == "all":
        state = ""
    commodity = str(data.get("commodity") or "").strip()
    try:
        max_pages = int(data.get("maxPages", 3))
        page_size = int(data.get("pageSize", 100))
    except (TypeError, ValueError):
        return jsonify({"error": "maxPages and pageSize must be integers."}), 400

    result = sync_agmarknet_catalog(
        state=state,
        commodity=commodity,
        max_pages=max_pages,
        page_size=page_size,
    )
    return jsonify(result), 200


@market_bp.get("/markets/prices")
def get_market_prices():
    crop_name = request.args.get("crop")
    prices = list_market_prices(crop_name=crop_name)
    return (
        jsonify(
            {
                "isSampleData": True,
                "recordType": "SAMPLE",
                "notice": "All market prices returned from this endpoint are sample/demo data, not live mandi prices.",
                "prices": prices,
                "count": len(prices),
            }
        ),
        200,
    )


@market_bp.post("/markets/prices")
def save_sample_market_price():
    data = request.get_json(silent=True) or {}
    market_id = str(data.get("marketId") or "").strip()
    crop_name = str(data.get("cropName") or "").strip()
    try:
        price = float(data.get("samplePricePerKgInr", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "samplePricePerKgInr must be a positive number."}), 400

    if not market_id or not crop_name or price <= 0:
        return jsonify({"error": "marketId, cropName, and a positive samplePricePerKgInr are required."}), 400

    known_ids = {m["market_id"] for m in list_markets()}
    if market_id not in known_ids:
        return jsonify({"error": "Unknown marketId."}), 404

    row = upsert_sample_market_price(
        market_id=market_id,
        crop_name=crop_name,
        sample_price_per_kg_inr=price,
    )
    return jsonify({"isSampleData": True, "priceRecord": row}), 201


@market_bp.get("/markets/demand")
def get_buyer_demand():
    crop_name = request.args.get("crop")
    demand = list_buyer_demand(crop_name=crop_name)
    return (
        jsonify(
            {
                "isSampleData": True,
                "recordType": "SAMPLE",
                "notice": "Buyer demand records reflect sample/demo academic data.",
                "demand": demand,
                "count": len(demand),
            }
        ),
        200,
    )


@market_bp.post("/markets/demand")
def save_buyer_demand():
    data = request.get_json(silent=True) or {}
    market_id = str(data.get("marketId") or "").strip()
    crop_name = str(data.get("cropName") or "").strip()
    demand_level = str(data.get("demandLevel") or "").strip()
    buyer_notes = str(data.get("buyerNotes") or "").strip()

    try:
        active_buyers = int(data.get("activeSampleBuyers", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "activeSampleBuyers must be an integer."}), 400

    if not market_id or not crop_name:
        return jsonify({"error": "marketId and cropName are required."}), 400
    if demand_level not in ALLOWED_DEMAND:
        return jsonify({"error": "demandLevel must be High, Steady, or Moderate."}), 400
    if active_buyers < 0:
        return jsonify({"error": "activeSampleBuyers cannot be negative."}), 400

    known_ids = {m["market_id"] for m in list_markets()}
    if market_id not in known_ids:
        return jsonify({"error": "Unknown marketId."}), 404

    row = upsert_buyer_demand(
        market_id=market_id,
        crop_name=crop_name,
        demand_level=demand_level,
        active_sample_buyers=active_buyers,
        buyer_notes=buyer_notes,
    )
    return jsonify({"isSampleData": True, "demandRecord": row}), 201


@market_bp.post("/transport/estimate")
def estimate_transport():
    data = request.get_json(silent=True) or {}
    vehicle_type = str(data.get("vehicleType") or "mini-truck").strip()

    try:
        distance_km = float(data.get("distanceKm", 0))
        quantity_kg = float(data.get("quantityKg", 0))
        base_loading_fee_inr = float(data.get("baseLoadingFeeInr", 500))
        custom_rate_raw = data.get("customRatePerKm")
        custom_rate = float(custom_rate_raw) if custom_rate_raw not in (None, "") else None
        gross_raw = data.get("grossValueInr")
        gross_value = float(gross_raw) if gross_raw not in (None, "") else None
    except (TypeError, ValueError):
        return jsonify({"error": "Numeric transport parameters are invalid."}), 400

    if distance_km <= 0 or quantity_kg <= 0:
        return jsonify({"error": "distanceKm and quantityKg must be greater than 0."}), 400
    if custom_rate is not None and custom_rate <= 0:
        return jsonify({"error": "customRatePerKm must be greater than 0."}), 400

    configs = get_transport_configs()
    estimate = calculate_transport_estimate(
        distance_km=distance_km,
        quantity_kg=quantity_kg,
        vehicle_type=vehicle_type,
        base_loading_fee_inr=base_loading_fee_inr,
        custom_rate_per_km=custom_rate,
        gross_value_inr=gross_value,
        vehicle_configs=configs or None,
    )
    return jsonify({"estimate": estimate}), 200


@market_bp.get("/markets/compare")
def compare_markets():
    crop_name = str(request.args.get("crop") or request.args.get("commodity") or "").strip()
    farmer_location = str(request.args.get("location") or "Thanjavur").strip()
    vehicle_type = str(request.args.get("vehicle") or "mini-truck").strip()
    variety = str(request.args.get("variety") or "").strip() or None
    raw_state = request.args.get("state")
    state = None if (raw_state is None or raw_state.strip().lower() in ("", "all")) else raw_state.strip()
    district = str(request.args.get("district") or "").strip() or None
    market = str(request.args.get("market") or "").strip() or None
    date_from = str(request.args.get("date_from") or "").strip() or None
    date_to = str(request.args.get("date_to") or "").strip() or None
    live_only = _parse_bool(request.args.get("live_only"), False)

    qty_raw = request.args.get("qty_kg", "1000")
    custom_rate_raw = request.args.get("custom_rate")

    if not crop_name:
        return jsonify({"error": "Query parameter 'crop' is required."}), 400

    try:
        quantity_kg = float(qty_raw)
        custom_rate = float(custom_rate_raw) if custom_rate_raw else None
        limit = int(request.args.get("limit", "50"))
        offset = int(request.args.get("offset", "0"))
    except ValueError:
        return jsonify({"error": "qty_kg, custom_rate, limit, and offset must be valid numbers."}), 400

    if quantity_kg <= 0:
        return jsonify({"error": "qty_kg must be greater than 0."}), 400

    result = compare_and_recommend_markets(
        crop_name=crop_name,
        quantity_kg=quantity_kg,
        farmer_location=farmer_location,
        vehicle_type=vehicle_type,
        custom_rate_per_km=custom_rate,
        variety=variety,
        state=state or "Tamil Nadu",
        district=district,
        market=market,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
        live_only=live_only,
    )
    return jsonify(result), 200


@market_bp.post("/markets/recommend")
def recommend_markets():
    data = request.get_json(silent=True) or {}
    crop_name = str(data.get("cropName") or data.get("commodity") or "").strip()
    farmer_location = str(data.get("farmerLocation") or "Thanjavur").strip()
    vehicle_type = str(data.get("vehicleType") or "mini-truck").strip()
    variety = str(data.get("variety") or "").strip() or None
    raw_state = data.get("state")
    state = "Tamil Nadu" if raw_state is None else ("" if str(raw_state).strip().lower() == "all" else str(raw_state).strip())
    district = str(data.get("district") or "").strip() or None
    market = str(data.get("market") or "").strip() or None
    date_from = str(data.get("dateFrom") or data.get("date_from") or "").strip() or None
    date_to = str(data.get("dateTo") or data.get("date_to") or "").strip() or None
    live_only = _parse_bool(data.get("liveOnly"), False)

    if not crop_name:
        return jsonify({"error": "cropName is required."}), 400

    try:
        quantity_kg = float(data.get("quantityKg", 0))
        if quantity_kg <= 0:
            qty = float(data.get("quantity", 0))
            unit = str(data.get("unit") or "kg").lower()
            quantity_kg = qty * 100.0 if unit == "quintal" else qty
        custom_rate_raw = data.get("customRatePerKm")
        custom_rate = float(custom_rate_raw) if custom_rate_raw not in (None, "") else None
        limit = int(data.get("limit", 50))
        offset = int(data.get("offset", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Quantity, transport rate, limit, and offset must be valid numbers."}), 400

    if quantity_kg <= 0:
        return jsonify({"error": "Harvest quantity must be greater than 0."}), 400

    result = compare_and_recommend_markets(
        crop_name=crop_name,
        quantity_kg=quantity_kg,
        farmer_location=farmer_location,
        vehicle_type=vehicle_type,
        custom_rate_per_km=custom_rate,
        variety=variety,
        state=state,
        district=district,
        market=market,
        date_from=date_from,
        date_to=date_to,
        limit=limit,
        offset=offset,
        live_only=live_only,
    )
    return jsonify(result), 200


@market_bp.get("/facilitator/logs")
def get_facilitator_logs():
    logs = list_facilitator_logs()
    return jsonify({"logs": logs, "count": len(logs)}), 200


@market_bp.post("/facilitator/logs")
def add_facilitator_log():
    data = request.get_json(silent=True) or {}
    farmer_name = str(data.get("farmerName") or "").strip()
    village = str(data.get("village") or "").strip()
    crop_name = str(data.get("cropName") or "").strip()
    recommended_market = str(data.get("recommendedMarket") or "").strip()

    try:
        quantity_kg = float(data.get("quantityKg", 0))
        estimated_net_inr = float(data.get("estimatedNetInr", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "quantityKg and estimatedNetInr must be numeric."}), 400

    if not farmer_name or not village or not crop_name or not recommended_market:
        return jsonify({"error": "farmerName, village, cropName, and recommendedMarket are required."}), 400
    if quantity_kg <= 0:
        return jsonify({"error": "quantityKg must be greater than 0."}), 400

    entry = create_facilitator_log(
        farmer_name=farmer_name,
        village=village,
        crop_name=crop_name,
        quantity_kg=quantity_kg,
        recommended_market=recommended_market,
        estimated_net_inr=estimated_net_inr,
    )
    return jsonify({"entry": entry}), 201
