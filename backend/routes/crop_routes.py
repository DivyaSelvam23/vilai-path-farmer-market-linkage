from flask import Blueprint, jsonify, request

from backend.models.crop_model import (
    create_crop_submission,
    get_crop_submission,
    list_crop_submissions,
)
from backend.routes.farmer_routes import get_optional_farmer_id

crop_bp = Blueprint("crops", __name__, url_prefix="/api/crops")


@crop_bp.post("")
def add_crop():
    data = request.get_json(silent=True) or {}
    crop_name = str(data.get("cropName") or "").strip()
    variety = str(data.get("variety") or "").strip()
    unit = str(data.get("unit") or "kg").strip().lower()
    farmer_location = str(data.get("farmerLocation") or "").strip()
    harvest_date = str(data.get("harvestDate") or "").strip()
    photo_name = str(data.get("photoName") or "").strip()
    photo_data = str(data.get("photoUrl") or data.get("photoData") or "").strip()
    notes = str(data.get("notes") or "").strip()

    if not crop_name or len(crop_name) > 80:
        return jsonify({"error": "Crop name is required (max 80 characters)."}), 400
    if unit not in ("kg", "quintal"):
        return jsonify({"error": "Unit must be 'kg' or 'quintal'."}), 400
    if not farmer_location or len(farmer_location) > 120:
        return jsonify({"error": "Farmer location is required (max 120 characters)."}), 400
    if not harvest_date:
        return jsonify({"error": "Harvest date is required (YYYY-MM-DD)."}), 400

    try:
        quantity = float(data.get("quantity", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Quantity must be a valid positive number."}), 400

    if quantity <= 0:
        return jsonify({"error": "Quantity must be greater than 0."}), 400

    quantity_kg = quantity * 100.0 if unit == "quintal" else quantity
    if quantity_kg > 100000:
        return jsonify({"error": "Total harvest weight cannot exceed 100,000 kg."}), 400

    # Keep photo payload safely bounded (< 2 MB text)
    if len(photo_data) > 2_000_000:
        return jsonify({"error": "Uploaded crop photo data is too large (max ~1.5 MB)."}), 400

    farmer_id = get_optional_farmer_id()

    saved = create_crop_submission(
        farmer_id=farmer_id,
        crop_name=crop_name,
        variety=variety[:80],
        quantity=quantity,
        unit=unit,
        quantity_kg=quantity_kg,
        farmer_location=farmer_location,
        harvest_date=harvest_date,
        photo_name=photo_name[:255],
        photo_data=photo_data,
        notes=notes[:1000],
    )
    return jsonify({"crop": saved, "message": "Crop details saved successfully."}), 201


@crop_bp.get("")
def get_crops():
    farmer_id = get_optional_farmer_id()
    limit_raw = request.args.get("limit", "20")
    try:
        limit = int(limit_raw)
    except ValueError:
        return jsonify({"error": "Invalid limit query parameter."}), 400

    crops = list_crop_submissions(farmer_id=farmer_id, limit=limit)
    return jsonify({"crops": crops, "count": len(crops)}), 200


@crop_bp.get("/<int:submission_id>")
def get_single_crop(submission_id: int):
    crop = get_crop_submission(submission_id)
    if not crop:
        return jsonify({"error": "Crop submission not found."}), 404

    owner_id = crop.get("farmerId")
    if owner_id is not None:
        requester_id = get_optional_farmer_id()
        if requester_id != int(owner_id):
            return jsonify({"error": "You are not authorized to view this farmer's crop entry."}), 403

    return jsonify({"crop": crop}), 200
