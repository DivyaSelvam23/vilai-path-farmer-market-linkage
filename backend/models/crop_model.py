from typing import Any
from backend.database.db import get_db


def _serialize_crop(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": f"crop-{row['submission_id']}",
        "submissionId": int(row["submission_id"]),
        "farmerId": row.get("farmer_id"),
        "cropName": row["crop_name"],
        "variety": row.get("variety") or "",
        "quantity": float(row["quantity"]),
        "unit": row["unit"],
        "quantityKg": float(row["quantity_kg"]),
        "farmerLocation": row["farmer_location"],
        "harvestDate": str(row["harvest_date"]),
        "photoName": row.get("photo_name") or "",
        "photoUrl": row.get("photo_data") or "",
        "notes": row.get("notes") or "",
        "createdAt": str(row.get("created_at") or ""),
    }


def create_crop_submission(
    *,
    farmer_id: int | None,
    crop_name: str,
    variety: str,
    quantity: float,
    unit: str,
    quantity_kg: float,
    farmer_location: str,
    harvest_date: str,
    photo_name: str,
    photo_data: str,
    notes: str,
) -> dict[str, Any]:
    with get_db() as db:
        submission_id = db.insert(
            """
            INSERT INTO crop_submissions
            (farmer_id, crop_name, variety, quantity, unit, quantity_kg, farmer_location, harvest_date, photo_name, photo_data, notes)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                farmer_id,
                crop_name,
                variety,
                quantity,
                unit,
                quantity_kg,
                farmer_location,
                harvest_date,
                photo_name,
                photo_data,
                notes,
            ),
        )
        row = db.fetch_one(
            "SELECT * FROM crop_submissions WHERE submission_id = %s",
            (submission_id,),
        )
        assert row is not None
        return _serialize_crop(row)


def list_crop_submissions(
    farmer_id: int | None = None,
    limit: int = 20,
) -> list[dict[str, Any]]:
    safe_limit = max(1, min(int(limit), 100))
    with get_db() as db:
        if farmer_id is not None:
            rows = db.fetch_all(
                """
                SELECT * FROM crop_submissions
                WHERE farmer_id = %s
                ORDER BY submission_id DESC
                LIMIT %s
                """,
                (farmer_id, safe_limit),
            )
        else:
            rows = db.fetch_all(
                """
                SELECT * FROM crop_submissions
                ORDER BY submission_id DESC
                LIMIT %s
                """,
                (safe_limit,),
            )
        return [_serialize_crop(r) for r in rows]


def get_crop_submission(submission_id: int) -> dict[str, Any] | None:
    with get_db() as db:
        row = db.fetch_one(
            "SELECT * FROM crop_submissions WHERE submission_id = %s",
            (submission_id,),
        )
        return _serialize_crop(row) if row else None
