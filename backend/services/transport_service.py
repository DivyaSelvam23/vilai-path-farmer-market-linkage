import math
from typing import Any

DEFAULT_VEHICLE_RATES: dict[str, dict[str, Any]] = {
    "tractor-trailer": {
        "vehicleType": "tractor-trailer",
        "label": "Shared Tractor / Mini Carrier",
        "ratePerKmInr": 22.0,
        "maxCapacityKg": 3000,
        "description": "Best for short local runs under 50 km",
    },
    "mini-truck": {
        "vehicleType": "mini-truck",
        "label": "Mini Truck (1.5–3 Ton)",
        "ratePerKmInr": 28.0,
        "maxCapacityKg": 3500,
        "description": "Balanced cost for regional mandis",
    },
    "tempo": {
        "vehicleType": "tempo",
        "label": "Heavy Tempo / Lorry (5 Ton)",
        "ratePerKmInr": 36.0,
        "maxCapacityKg": 6000,
        "description": "Suitable for large bulk harvests & long hauls",
    },
}


def calculate_transport_estimate(
    *,
    distance_km: float,
    quantity_kg: float,
    vehicle_type: str = "mini-truck",
    base_loading_fee_inr: float = 500.0,
    custom_rate_per_km: float | None = None,
    gross_value_inr: float | None = None,
    vehicle_configs: dict[str, dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Estimate transport + loading costs and net payout after transportation."""
    configs = vehicle_configs or DEFAULT_VEHICLE_RATES
    vehicle = configs.get(vehicle_type) or DEFAULT_VEHICLE_RATES["mini-truck"]

    safe_distance = max(1.0, float(distance_km))
    safe_qty_kg = max(1.0, float(quantity_kg))
    max_capacity = max(500, int(vehicle["maxCapacityKg"]))

    effective_rate = (
        float(custom_rate_per_km)
        if custom_rate_per_km is not None and custom_rate_per_km > 0
        else float(vehicle["ratePerKmInr"])
    )

    load_factor = max(1, int(math.ceil(safe_qty_kg / max_capacity)))
    transport_cost_inr = round(safe_distance * effective_rate * load_factor)
    toll_allowance_inr = 220 if safe_distance > 80 else (110 if safe_distance > 40 else 0)
    loading_and_toll_inr = round(float(base_loading_fee_inr) + toll_allowance_inr)
    total_logistics_inr = transport_cost_inr + loading_and_toll_inr

    result: dict[str, Any] = {
        "vehicleType": vehicle["vehicleType"],
        "vehicleLabel": vehicle["label"],
        "distanceKm": round(safe_distance),
        "ratePerKmInr": round(effective_rate, 2),
        "loadTrips": load_factor,
        "transportCostInr": transport_cost_inr,
        "loadingAndTollInr": loading_and_toll_inr,
        "totalLogisticsInr": total_logistics_inr,
    }

    if gross_value_inr is not None:
        safe_gross = round(float(gross_value_inr))
        estimated_net_inr = max(0, safe_gross - total_logistics_inr)
        result["grossValueInr"] = safe_gross
        result["estimatedNetInr"] = estimated_net_inr
        result["netPerKgInr"] = round(estimated_net_inr / safe_qty_kg, 2)

    return result
