import re
from functools import wraps
from typing import Any, Callable

from flask import Blueprint, g, jsonify, request

from backend.models.farmer_model import (
    create_farmer,
    find_farmer_auth_by_phone,
    get_farmer_by_id,
    update_farmer_profile,
)
from backend.services.auth_service import (
    extract_bearer_from_header,
    hash_password,
    issue_bearer_token,
    verify_bearer_token,
    verify_password,
)

farmer_bp = Blueprint("farmers", __name__, url_prefix="/api/farmers")

PHONE_RE = re.compile(r"^[0-9+\-\s]{7,20}$")


def get_optional_farmer_id() -> int | None:
    token = extract_bearer_from_header(request.headers.get("Authorization"))
    if not token:
        return None
    payload = verify_bearer_token(token)
    if not payload:
        return None
    try:
        return int(payload["sub"])
    except Exception:
        return None


def require_farmer_auth(fn: Callable[..., Any]) -> Callable[..., Any]:
    @wraps(fn)
    def wrapper(*args: Any, **kwargs: Any) -> Any:
        token = extract_bearer_from_header(request.headers.get("Authorization"))
        if not token:
            return jsonify({"error": "Authentication required. Provide a Bearer token."}), 401
        payload = verify_bearer_token(token)
        if not payload or "sub" not in payload:
            return jsonify({"error": "Invalid or expired authentication token."}), 401
        farmer = get_farmer_by_id(int(payload["sub"]))
        if not farmer:
            return jsonify({"error": "Authenticated farmer account not found."}), 401
        g.current_farmer = farmer
        return fn(*args, **kwargs)

    return wrapper


@farmer_bp.post("/register")
def register_farmer():
    data = request.get_json(silent=True) or {}
    full_name = str(data.get("name") or data.get("fullName") or "").strip()
    phone = str(data.get("phoneNumber") or data.get("phone") or "").strip()
    password = str(data.get("password") or "")
    village = str(data.get("village") or "").strip()
    district = str(data.get("district") or "").strip()
    state = str(data.get("state") or "Tamil Nadu").strip() or "Tamil Nadu"
    preferred_language = str(data.get("preferredLanguage") or "en").strip() or "en"

    try:
        farm_size_acres = float(data.get("farmSizeAcres", 2.5))
    except (TypeError, ValueError):
        return jsonify({"error": "farmSizeAcres must be a valid number."}), 400

    if not full_name or len(full_name) > 120:
        return jsonify({"error": "Please enter a valid farmer name (1–120 characters)."}), 400
    if not PHONE_RE.match(phone):
        return jsonify({"error": "Please enter a valid 7–20 digit phone number."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400
    if not village or not district:
        return jsonify({"error": "Village and district are required."}), 400
    if farm_size_acres <= 0 or farm_size_acres > 1000:
        return jsonify({"error": "Farm size must be between 0.1 and 1000 acres."}), 400

    if find_farmer_auth_by_phone(phone):
        return jsonify({"error": "A farmer account with this phone number already exists."}), 409

    pw_hash = hash_password(password)
    farmer = create_farmer(
        full_name=full_name,
        phone_number=phone,
        password_hash=pw_hash,
        village=village,
        district=district,
        state=state,
        farm_size_acres=farm_size_acres,
        preferred_language=preferred_language,
    )
    token = issue_bearer_token(farmer["farmerId"], farmer["phoneNumber"])
    return jsonify({"farmer": farmer, "token": token}), 201


@farmer_bp.post("/login")
def login_farmer():
    data = request.get_json(silent=True) or {}
    phone = str(data.get("phoneNumber") or data.get("phone") or "").strip()
    password = str(data.get("password") or "")

    if not phone or not password:
        return jsonify({"error": "Phone number and password are required."}), 400

    record = find_farmer_auth_by_phone(phone)
    if not record or not verify_password(password, str(record.get("password_hash") or "")):
        return jsonify({"error": "Invalid phone number or password."}), 401

    farmer = get_farmer_by_id(int(record["farmer_id"]))
    assert farmer is not None
    token = issue_bearer_token(farmer["farmerId"], farmer["phoneNumber"])
    return jsonify({"farmer": farmer, "token": token}), 200


@farmer_bp.get("/profile")
@require_farmer_auth
def get_profile():
    return jsonify({"farmer": g.current_farmer}), 200


@farmer_bp.put("/profile")
@require_farmer_auth
def edit_profile():
    current = g.current_farmer
    data = request.get_json(silent=True) or {}

    full_name = str(data.get("name") or current["name"]).strip()
    village = str(data.get("village") or current["village"]).strip()
    district = str(data.get("district") or current["district"]).strip()
    state = str(data.get("state") or current["state"]).strip()
    preferred_language = str(
        data.get("preferredLanguage") or current["preferredLanguage"]
    ).strip()

    try:
        farm_size_acres = float(data.get("farmSizeAcres", current["farmSizeAcres"]))
    except (TypeError, ValueError):
        return jsonify({"error": "farmSizeAcres must be a valid number."}), 400

    if not full_name or not village or not district:
        return jsonify({"error": "Name, village, and district cannot be empty."}), 400
    if farm_size_acres <= 0 or farm_size_acres > 1000:
        return jsonify({"error": "Farm size must be between 0.1 and 1000 acres."}), 400

    updated = update_farmer_profile(
        current["farmerId"],
        full_name=full_name,
        village=village,
        district=district,
        state=state,
        farm_size_acres=farm_size_acres,
        preferred_language=preferred_language,
    )
    return jsonify({"farmer": updated}), 200
