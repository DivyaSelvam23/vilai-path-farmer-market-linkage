from flask import Flask, jsonify
from flask_cors import CORS

from backend.config import Config
from backend.database.db import check_db_connection
from backend.database.seed import initialize_database_and_seed
from backend.routes.crop_routes import crop_bp
from backend.routes.farmer_routes import farmer_bp
from backend.routes.market_routes import market_bp


def create_app(init_db: bool = True) -> Flask:
    app = Flask(__name__)

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        supports_credentials=False,
    )

    if init_db:
        initialize_database_and_seed()

    app.register_blueprint(farmer_bp)
    app.register_blueprint(crop_bp)
    app.register_blueprint(market_bp)

    @app.get("/api/health")
    def health():
        db_status = check_db_connection()
        config_status = Config.get_safe_status()
        status_code = 200 if db_status.get("connected") else 503
        return (
            jsonify(
                {
                    "service": "VilaiPath Flask Backend",
                    "status": "ok" if db_status.get("connected") else "degraded",
                    "database": db_status,
                    "configuration": config_status,
                    "sampleDataNotice": "Seeded sample market rates and buyer demand figures are kept strictly separate from official AGMARKNET live records.",
                }
            ),
            status_code,
        )

    @app.errorhandler(404)
    def handle_not_found(_err):
        return jsonify({"error": "API endpoint not found."}), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed on this endpoint."}), 405

    @app.errorhandler(500)
    def handle_server_error(_err):
        return jsonify({"error": "Internal server error."}), 500

    return app


if __name__ == "__main__":
    application = create_app(init_db=True)
    application.run(host="0.0.0.0", port=Config.FLASK_PORT, debug=Config.FLASK_ENV == "development")
