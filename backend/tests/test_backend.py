import json
import os
import sqlite3
import tempfile
import unittest
import urllib.error

# Configure isolated SQLite test engine BEFORE importing backend modules
_TMP_DB = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_TMP_DB.close()
os.environ["DB_ENGINE"] = "sqlite"
os.environ["SQLITE_PATH"] = _TMP_DB.name

from backend.config import Config  # noqa: E402
from backend.database.db import check_db_connection, get_db  # noqa: E402
from backend.database.seed import (  # noqa: E402
    initialize_database_and_seed,
    migrate_agmarknet_schema,
)
from backend.models.crop_model import (  # noqa: E402
    create_crop_submission,
    get_crop_submission,
    list_crop_submissions,
)
from backend.models.farmer_model import (  # noqa: E402
    create_farmer,
    find_farmer_auth_by_phone,
    get_farmer_by_id,
    update_farmer_profile,
)
from backend.models.market_model import (  # noqa: E402
    create_facilitator_log,
    get_agmarknet_catalog,
    get_agmarknet_history,
    get_cached_agmarknet_prices,
    list_buyer_demand,
    list_facilitator_logs,
    list_market_prices,
    query_agmarknet_records,
    upsert_agmarknet_cache_records,
    upsert_buyer_demand,
    upsert_sample_market_price,
)
from backend.services.agmarknet_service import (  # noqa: E402
    fetch_agmarknet_prices,
    map_crop_to_agmarknet_commodity,
    parse_agmarknet_records,
    sync_agmarknet_catalog,
)
from backend.services.auth_service import (  # noqa: E402
    hash_password,
    issue_bearer_token,
    verify_bearer_token,
    verify_password,
)
from backend.services.recommendation_service import compare_and_recommend_markets  # noqa: E402
from backend.services.transport_service import calculate_transport_estimate  # noqa: E402

try:
    from backend.app import create_app  # noqa: E402

    FLASK_AVAILABLE = True
except ImportError:
    FLASK_AVAILABLE = False


class TestVilaiPathBackend(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        initialize_database_and_seed()

    @classmethod
    def tearDownClass(cls) -> None:
        if os.path.exists(_TMP_DB.name):
            os.remove(_TMP_DB.name)

    def tearDown(self) -> None:
        # Reset temporary API key changes & clean agmarknet test rows between tests if needed
        Config.DATA_GOV_API_KEY = ""

    def test_01_database_connectivity(self) -> None:
        status = check_db_connection()
        self.assertTrue(status["connected"])

    def test_02_farmer_registration_login_and_profile(self) -> None:
        pw_hash = hash_password("farmer123")
        self.assertTrue(verify_password("farmer123", pw_hash))
        self.assertFalse(verify_password("wrongpass", pw_hash))

        farmer = create_farmer(
            full_name="Karthik S.",
            phone_number="9876500112",
            password_hash=pw_hash,
            village="Orathanadu",
            district="Thanjavur",
            farm_size_acres=3.5,
        )
        self.assertEqual(farmer["name"], "Karthik S.")

        auth_record = find_farmer_auth_by_phone("9876500112")
        self.assertIsNotNone(auth_record)
        assert auth_record is not None
        self.assertTrue(verify_password("farmer123", auth_record["password_hash"]))

        token = issue_bearer_token(farmer["farmerId"], farmer["phoneNumber"])
        decoded = verify_bearer_token(token)
        self.assertIsNotNone(decoded)
        assert decoded is not None
        self.assertEqual(int(decoded["sub"]), farmer["farmerId"])

        updated = update_farmer_profile(
            farmer["farmerId"],
            full_name="Karthik Subramanian",
            village="Pattukkottai",
            district="Thanjavur",
            state="Tamil Nadu",
            farm_size_acres=4.0,
            preferred_language="ta",
        )
        self.assertIsNotNone(updated)
        assert updated is not None
        self.assertEqual(updated["village"], "Pattukkottai")
        fetched = get_farmer_by_id(farmer["farmerId"])
        self.assertEqual(fetched["name"], "Karthik Subramanian")

    def test_03_crop_submission_create_and_retrieve(self) -> None:
        crop = create_crop_submission(
            farmer_id=None,
            crop_name="Cotton",
            variety="DCH-32",
            quantity=25,
            unit="quintal",
            quantity_kg=2500,
            farmer_location="Coimbatore",
            harvest_date="2026-12-06",
            photo_name="cotton.jpg",
            photo_data="",
            notes="Dry boll lot",
        )
        self.assertEqual(crop["cropName"], "Cotton")
        self.assertEqual(crop["quantityKg"], 2500.0)

        fetched = get_crop_submission(crop["submissionId"])
        self.assertIsNotNone(fetched)
        rows = list_crop_submissions(limit=5)
        self.assertGreaterEqual(len(rows), 1)

    def test_04_market_prices_and_buyer_demand(self) -> None:
        prices = list_market_prices("Paddy")
        self.assertGreaterEqual(len(prices), 6)
        self.assertTrue(all(bool(p["is_sample_data"]) for p in prices))

        upsert_sample_market_price(
            market_id="mkt-trichy-gandhi",
            crop_name="Paddy",
            sample_price_per_kg_inr=25.9,
        )
        updated_prices = list_market_prices("Paddy")
        trichy = [p for p in updated_prices if p["market_id"] == "mkt-trichy-gandhi"][0]
        self.assertAlmostEqual(float(trichy["sample_price_per_kg_inr"]), 25.9, places=2)

        demand = list_buyer_demand("Turmeric")
        self.assertGreaterEqual(len(demand), 6)
        upsert_buyer_demand(
            market_id="mkt-erode-spice",
            crop_name="Turmeric",
            demand_level="High",
            active_sample_buyers=30,
            buyer_notes="Strong festival demand (Sample)",
        )
        updated_demand = list_buyer_demand("Turmeric")
        erode = [d for d in updated_demand if d["market_id"] == "mkt-erode-spice"][0]
        self.assertEqual(int(erode["active_sample_buyers"]), 30)

    def test_05_transport_and_sample_fallback_recommendation_engine(self) -> None:
        est = calculate_transport_estimate(
            distance_km=58,
            quantity_kg=2500,
            vehicle_type="mini-truck",
            base_loading_fee_inr=700,
            gross_value_inr=63500,
        )
        self.assertEqual(est["transportCostInr"], 58 * 28)
        self.assertEqual(est["loadingAndTollInr"], 810)
        self.assertEqual(est["estimatedNetInr"], 63500 - (58 * 28 + 810))

        # Ensure live cache has no Turmeric rows yet so explicit SAMPLE_FALLBACK triggers cleanly
        rec = compare_and_recommend_markets(
            crop_name="Turmeric",
            quantity_kg=1800,
            farmer_location="Erode",
            vehicle_type="mini-truck",
            agmarknet_override={"available": False, "isLiveData": False, "records": []},
        )
        self.assertTrue(rec["isDemoData"])
        self.assertEqual(rec["dataMode"], "SAMPLE_FALLBACK")
        self.assertIsNone(rec["liveStats"])
        self.assertEqual(len(rec["evaluations"]), 6)
        top = rec["evaluations"][0]
        self.assertIn("Erode", top["market"]["name"])
        self.assertGreater(len(top["reasons"]), 0)

    def test_06_facilitator_logs(self) -> None:
        entry = create_facilitator_log(
            farmer_name="Murugan P.",
            village="Thanjavur",
            crop_name="Paddy",
            quantity_kg=2000,
            recommended_market="Kumbakonam Grain & Produce Co-op (Sample)",
            estimated_net_inr=47500,
        )
        self.assertEqual(entry["farmerName"], "Murugan P.")
        logs = list_facilitator_logs()
        self.assertGreaterEqual(len(logs), 3)

    @unittest.skipUnless(FLASK_AVAILABLE, "Flask not installed in sandbox container")
    def test_07_flask_http_routes(self) -> None:
        app = create_app(init_db=False)
        client = app.test_client()

        health = client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertIn("configuration", health.get_json())

        reg = client.post(
            "/api/farmers/register",
            json={
                "name": "Anand V.",
                "phoneNumber": "9988776655",
                "password": "password123",
                "village": "Salem",
                "district": "Salem",
            },
        )
        self.assertEqual(reg.status_code, 201)
        token = reg.get_json()["token"]

        prof = client.get(
            "/api/farmers/profile",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(prof.status_code, 200)

        meta = client.get("/api/markets/agmarknet/metadata")
        self.assertEqual(meta.status_code, 200)
        self.assertIn("commodities", meta.get_json())

        hist = client.get("/api/markets/agmarknet/history?commodity=Cotton")
        self.assertEqual(hist.status_code, 200)
        self.assertIn("dailySeries", hist.get_json())

    def test_08_dynamic_agmarknet_and_strict_live_separation(self) -> None:
        self.assertEqual(map_crop_to_agmarknet_commodity("Paddy"), "Paddy(Dhan)(Common)")
        self.assertEqual(map_crop_to_agmarknet_commodity("Cotton"), "Cotton")
        self.assertEqual(map_crop_to_agmarknet_commodity("Brinjal"), "Brinjal")

        # Simulate dynamic AGMARKNET response for Cotton across markets OUTSIDE the 6 sample markets
        Config.DATA_GOV_API_KEY = "test-demo-key"

        def mock_http(url: str) -> dict:
            if "Cotton" in url:
                return {
                    "total": 2,
                    "records": [
                        {
                            "market": "Pollachi",
                            "district": "Coimbatore",
                            "state": "Tamil Nadu",
                            "commodity": "Cotton",
                            "variety": "DCH-32",
                            "grade": "FAQ",
                            "arrival_date": "07/12/2026",
                            "min_price": "7100",
                            "max_price": "7850",
                            "modal_price": "7500",
                        },
                        {
                            "market": "Attur Regulated Market",
                            "district": "Salem",
                            "state": "Tamil Nadu",
                            "commodity": "Cotton",
                            "variety": "MCU-5",
                            "grade": "FAQ",
                            "arrival_date": "07/12/2026",
                            "min_price": "6900",
                            "max_price": "7400",
                            "modal_price": "7200",
                        },
                    ],
                }
            return {"total": 0, "records": []}

        live_res = fetch_agmarknet_prices(
            commodity="Cotton",
            state="Tamil Nadu",
            use_cache=False,
            http_getter=mock_http,
        )
        self.assertTrue(live_res["isLiveData"])
        self.assertEqual(live_res["source"], "AGMARKNET (data.gov.in)")
        self.assertEqual(len(live_res["records"]), 2)
        self.assertEqual(live_res["records"][0]["arrivalDate"], "2026-12-07")

        # Recommendation engine must evaluate ONLY the 2 actual AGMARKNET markets
        # (never falling back or mixing in the 6 sample markets or fake sample buyer counts)
        rec = compare_and_recommend_markets(
            crop_name="Cotton",
            quantity_kg=2000,
            farmer_location="Coimbatore",
            agmarknet_override=live_res,
        )
        self.assertFalse(rec["isDemoData"])
        self.assertEqual(rec["dataMode"], "LIVE")
        self.assertEqual(len(rec["evaluations"]), 2)
        for ev in rec["evaluations"]:
            self.assertEqual(ev["recordType"], "LIVE")
            self.assertFalse(ev["isSampleData"])
            self.assertEqual(ev["market"]["demandLevel"], "Unavailable")
            self.assertFalse(ev["market"]["demandVerified"])
            self.assertIsNone(ev["market"]["activeSampleBuyers"])
            self.assertTrue(ev["distanceEstimated"])

        self.assertIsNotNone(rec["liveStats"])
        self.assertEqual(rec["liveStats"]["marketCount"], 2)
        self.assertAlmostEqual(rec["liveStats"]["highestPricePerKg"], 75.0, places=2)
        self.assertAlmostEqual(rec["liveStats"]["lowestPricePerKg"], 72.0, places=2)
        self.assertIn("Pollachi", rec["evaluations"][0]["market"]["name"])

        # When live_only=True and commodity is unavailable, must return UNAVAILABLE with 0 evaluations
        unavail = compare_and_recommend_markets(
            crop_name="Saffron",
            quantity_kg=100,
            farmer_location="Thanjavur",
            live_only=True,
            agmarknet_override={"available": False, "isLiveData": False, "records": [], "reason": "No records"},
        )
        self.assertEqual(unavail["dataMode"], "UNAVAILABLE")
        self.assertEqual(unavail["evaluations"], [])
        self.assertFalse(unavail["isDemoData"])

    def test_09_historical_retention_multiple_varieties_pagination_and_dates(self) -> None:
        # Store 2 varieties on the SAME arrival date AND an earlier historical date in the same market
        parsed = parse_agmarknet_records(
            [
                {
                    "market": "Dindigul Market",
                    "district": "Dindigul",
                    "state": "Tamil Nadu",
                    "commodity": "Brinjal",
                    "variety": "Local",
                    "arrival_date": "05/12/2026",
                    "min_price": "1800",
                    "max_price": "2400",
                    "modal_price": "2100",
                },
                {
                    "market": "Dindigul Market",
                    "district": "Dindigul",
                    "state": "Tamil Nadu",
                    "commodity": "Brinjal",
                    "variety": "Local",
                    "arrival_date": "07/12/2026",
                    "min_price": "2200",
                    "max_price": "2800",
                    "modal_price": "2500",
                },
                {
                    "market": "Dindigul Market",
                    "district": "Dindigul",
                    "state": "Tamil Nadu",
                    "commodity": "Brinjal",
                    "variety": "Hybrid",
                    "arrival_date": "07/12/2026",
                    "min_price": "2600",
                    "max_price": "3200",
                    "modal_price": "2900",
                },
            ]
        )
        stored = upsert_agmarknet_cache_records(crop_name="Brinjal", records=parsed)
        self.assertEqual(stored, 3)

        # Distinct varieties on same date + earlier date are all preserved
        all_rows = query_agmarknet_records(commodity="Brinjal", state="Tamil Nadu", limit=50)
        self.assertEqual(all_rows["total"], 3)

        # Variety filter
        hybrid_only = query_agmarknet_records(commodity="Brinjal", variety="Hybrid")
        self.assertEqual(hybrid_only["total"], 1)
        self.assertAlmostEqual(hybrid_only["records"][0]["modalPricePerKgInr"], 29.0, places=2)

        # Date range filter
        dec5_only = query_agmarknet_records(
            commodity="Brinjal", date_from="2026-12-05", date_to="2026-12-06"
        )
        self.assertEqual(dec5_only["total"], 1)
        self.assertEqual(dec5_only["records"][0]["arrivalDate"], "2026-12-05")

        # Pagination limit/offset
        page1 = query_agmarknet_records(commodity="Brinjal", limit=2, offset=0)
        page2 = query_agmarknet_records(commodity="Brinjal", limit=2, offset=2)
        self.assertEqual(len(page1["records"]), 2)
        self.assertEqual(len(page2["records"]), 1)
        self.assertEqual(page1["total"], 3)

        # Historical daily series & catalog metadata
        hist = get_agmarknet_history(commodity="Brinjal", state="Tamil Nadu")
        self.assertEqual(hist["trendSummary"]["daysAvailable"], 2)
        self.assertAlmostEqual(hist["trendSummary"]["previousAvgPerKg"], 21.0, places=2)
        self.assertAlmostEqual(hist["trendSummary"]["latestAvgPerKg"], 27.0, places=2)

        catalog = get_agmarknet_catalog()
        self.assertIn("Brinjal", catalog["commodities"])
        self.assertIn("Hybrid", catalog["varietiesByCommodity"]["Brinjal"])
        self.assertIn("Local", catalog["varietiesByCommodity"]["Brinjal"])

        # Old records remain intact even when get_cached_agmarknet_prices has max_age_seconds=0
        expired_ttl = get_cached_agmarknet_prices(
            crop_name="Brinjal", state="Tamil Nadu", max_age_seconds=0
        )
        self.assertEqual(expired_ttl, [])
        preserved = get_cached_agmarknet_prices(
            crop_name="Brinjal", state="Tamil Nadu", ignore_ttl=True
        )
        self.assertEqual(len(preserved), 3)

        # Sample market_crop_prices table must stay strictly separate (is_sample_data = 1)
        sample_rows = list_market_prices("Turmeric")
        self.assertTrue(all(bool(r["is_sample_data"]) for r in sample_rows))

    def test_10_agmarknet_multi_page_sync_and_error_handling(self) -> None:
        # 1. Missing DATA_GOV_API_KEY + unstored commodity returns UNAVAILABLE
        Config.DATA_GOV_API_KEY = ""
        no_key = fetch_agmarknet_prices(
            commodity="Cardamom", state="Tamil Nadu", use_cache=False
        )
        self.assertFalse(no_key["isLiveData"])
        self.assertEqual(no_key["source"], "UNAVAILABLE")

        # 2. HTTP / Malformed response returns UNAVAILABLE gracefully when no history exists
        Config.DATA_GOV_API_KEY = "test-key"

        def failing_http(_url: str) -> dict:
            raise urllib.error.URLError("Simulated network failure")

        err_res = fetch_agmarknet_prices(
            commodity="Pepper", state="Tamil Nadu", use_cache=False, http_getter=failing_http
        )
        self.assertFalse(err_res["isLiveData"])
        self.assertEqual(err_res["source"], "UNAVAILABLE")
        self.assertIn("AGMARKNET API error", err_res["reason"])

        def malformed_http(_url: str) -> dict:
            return {"status": "error"}

        bad_res = fetch_agmarknet_prices(
            commodity="Cloves", state="Tamil Nadu", use_cache=False, http_getter=malformed_http
        )
        self.assertFalse(bad_res["isLiveData"])
        self.assertEqual(bad_res["source"], "UNAVAILABLE")

        # 3. Multi-page catalog sync fetches multiple pages via offset
        calls: list[str] = []

        def paged_http(url: str) -> dict:
            calls.append(url)
            if "offset=0" in url:
                return {
                    "total": 3,
                    "records": [
                        {
                            "market": "Oddanchatram",
                            "district": "Dindigul",
                            "state": "Tamil Nadu",
                            "commodity": "Onion",
                            "variety": "Small",
                            "arrival_date": "07/12/2026",
                            "min_price": "3800",
                            "max_price": "4400",
                            "modal_price": "4100",
                        },
                        {
                            "market": "Koyambedu",
                            "district": "Chennai",
                            "state": "Tamil Nadu",
                            "commodity": "Onion",
                            "variety": "Bellary",
                            "arrival_date": "07/12/2026",
                            "min_price": "3200",
                            "max_price": "3900",
                            "modal_price": "3600",
                        },
                    ],
                }
            return {
                "total": 3,
                "records": [
                    {
                        "market": "Perambalur",
                        "district": "Perambalur",
                        "state": "Tamil Nadu",
                        "commodity": "Onion",
                        "variety": "Rose",
                        "arrival_date": "07/12/2026",
                        "min_price": "3400",
                        "max_price": "4000",
                        "modal_price": "3750",
                    }
                ],
            }

        sync_out = sync_agmarknet_catalog(
            state="Tamil Nadu",
            commodity="Onion",
            max_pages=3,
            page_size=2,
            http_getter=paged_http,
        )
        self.assertTrue(sync_out["synced"])
        self.assertEqual(sync_out["fetchedRecords"], 3)
        self.assertEqual(len(calls), 2)
        self.assertIn("Onion", sync_out["catalog"]["commodities"])

    def test_11_legacy_agmarknet_migration(self) -> None:
        # Simulate legacy table with DD/MM/YYYY dates and old unique index missing variety
        legacy_file = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        legacy_file.close()
        try:
            conn = sqlite3.connect(legacy_file.name)
            conn.row_factory = sqlite3.Row
            conn.execute(
                """
                CREATE TABLE agmarknet_price_cache (
                    cache_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    market_name TEXT NOT NULL,
                    district TEXT NOT NULL,
                    state TEXT NOT NULL DEFAULT 'Tamil Nadu',
                    crop_name TEXT NOT NULL,
                    commodity TEXT NOT NULL,
                    variety TEXT NOT NULL DEFAULT '',
                    min_price_quintal_inr REAL NOT NULL,
                    max_price_quintal_inr REAL NOT NULL,
                    modal_price_quintal_inr REAL NOT NULL,
                    modal_price_per_kg_inr REAL NOT NULL,
                    arrival_date TEXT NOT NULL,
                    source_name TEXT NOT NULL DEFAULT 'AGMARKNET (data.gov.in)',
                    is_sample_data INTEGER NOT NULL DEFAULT 0,
                    fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE (market_name, commodity, arrival_date)
                )
                """
            )
            conn.execute(
                """
                INSERT INTO agmarknet_price_cache
                (market_name, district, state, crop_name, commodity, variety,
                 min_price_quintal_inr, max_price_quintal_inr, modal_price_quintal_inr,
                 modal_price_per_kg_inr, arrival_date)
                VALUES ('Erode Mandi', 'Erode', 'Tamil Nadu', 'Turmeric', 'Turmeric', 'Finger',
                        12000, 14000, 13200, 132.0, '01/12/2026')
                """
            )
            conn.commit()
            conn.close()

            orig_path = os.environ["SQLITE_PATH"]
            os.environ["SQLITE_PATH"] = legacy_file.name
            Config.SQLITE_PATH = legacy_file.name
            try:
                with get_db() as db:
                    migrate_agmarknet_schema(db)
                    row = db.fetch_one("SELECT * FROM agmarknet_price_cache")
                    self.assertIsNotNone(row)
                    assert row is not None
                    self.assertEqual(row["arrival_date"], "2026-12-01")
                    self.assertEqual(row["record_status"], "LIVE")

                    # Now inserting a second variety for the SAME market + commodity + date must succeed
                    db.execute(
                        """
                        INSERT INTO agmarknet_price_cache
                        (market_name, district, state, crop_name, commodity, variety, grade,
                         min_price_quintal_inr, max_price_quintal_inr, modal_price_quintal_inr,
                         modal_price_per_kg_inr, arrival_date, record_status, is_sample_data)
                        VALUES ('Erode Mandi', 'Erode', 'Tamil Nadu', 'Turmeric', 'Turmeric', 'Bulb', '',
                                11000, 12500, 11800, 118.0, '2026-12-01', 'LIVE', 0)
                        """
                    )
                    count_row = db.fetch_one("SELECT COUNT(*) AS cnt FROM agmarknet_price_cache")
                    self.assertEqual(int(count_row["cnt"]), 2)
            finally:
                os.environ["SQLITE_PATH"] = orig_path
                Config.SQLITE_PATH = orig_path
        finally:
            if os.path.exists(legacy_file.name):
                os.remove(legacy_file.name)


if __name__ == "__main__":
    unittest.main()
