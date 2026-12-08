from typing import Any
from backend.database.db import get_db


def _public_farmer(row: dict[str, Any] | None) -> dict[str, Any] | None:
    if not row:
        return None
    phone = str(row.get("phone_number") or "")
    masked = f"{phone[:4]}XXX{phone[-3:]}" if len(phone) >= 7 else phone
    return {
        "farmerId": int(row["farmer_id"]),
        "name": row["full_name"],
        "phoneNumber": phone,
        "phoneMasked": masked,
        "village": row["village"],
        "district": row["district"],
        "state": row["state"],
        "farmSizeAcres": float(row["farm_size_acres"]),
        "preferredLanguage": row["preferred_language"],
    }


def create_farmer(
    *,
    full_name: str,
    phone_number: str,
    password_hash: str,
    village: str,
    district: str,
    state: str = "Tamil Nadu",
    farm_size_acres: float = 2.5,
    preferred_language: str = "en",
) -> dict[str, Any]:
    with get_db() as db:
        farmer_id = db.insert(
            """
            INSERT INTO farmers
            (full_name, phone_number, password_hash, village, district, state, farm_size_acres, preferred_language)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                full_name,
                phone_number,
                password_hash,
                village,
                district,
                state,
                farm_size_acres,
                preferred_language,
            ),
        )
        row = db.fetch_one("SELECT * FROM farmers WHERE farmer_id = %s", (farmer_id,))
        result = _public_farmer(row)
        assert result is not None
        return result


def find_farmer_auth_by_phone(phone_number: str) -> dict[str, Any] | None:
    with get_db() as db:
        return db.fetch_one(
            "SELECT * FROM farmers WHERE phone_number = %s",
            (phone_number,),
        )


def get_farmer_by_id(farmer_id: int) -> dict[str, Any] | None:
    with get_db() as db:
        row = db.fetch_one(
            "SELECT * FROM farmers WHERE farmer_id = %s",
            (farmer_id,),
        )
        return _public_farmer(row)


def update_farmer_profile(
    farmer_id: int,
    *,
    full_name: str,
    village: str,
    district: str,
    state: str,
    farm_size_acres: float,
    preferred_language: str,
) -> dict[str, Any] | None:
    with get_db() as db:
        db.execute(
            """
            UPDATE farmers
            SET full_name = %s,
                village = %s,
                district = %s,
                state = %s,
                farm_size_acres = %s,
                preferred_language = %s
            WHERE farmer_id = %s
            """,
            (
                full_name,
                village,
                district,
                state,
                farm_size_acres,
                preferred_language,
                farmer_id,
            ),
        )
        row = db.fetch_one("SELECT * FROM farmers WHERE farmer_id = %s", (farmer_id,))
        return _public_farmer(row)
