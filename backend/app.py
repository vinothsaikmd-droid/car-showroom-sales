
from dotenv import load_dotenv

load_dotenv()

from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import text

from config import Config
from extensions import db, jwt

from models.models import Car, Customer, Sale, Payment, User
from routes.car_routes import car_bp
from routes.auth_routes import auth_bp


def create_app():

    app = Flask(__name__)

    app.config.from_object(Config)

    # JWT configuration
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = 3600

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": ["http://localhost:4200"]
            }
        },
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    )

    db.init_app(app)
    jwt.init_app(app)

    # Register APIs
    app.register_blueprint(car_bp)
    app.register_blueprint(auth_bp)

    @app.route("/")
    def home():
        return jsonify({
            "message": "CAR SHOWROOM SALES MANAGEMENT API is running successfully"
        })

    @app.route("/api/test")
    def test_database():

        try:
            db.session.execute(text("SELECT 1"))

            return jsonify({
                "status": "success",
                "message": "PostgreSQL connected successfully"
            })

        except Exception:
            db.session.rollback()

            return jsonify({
                "status": "error",
                "message": "Database connection failed"
            }), 500

    return app


app = create_app()


if __name__ == "__main__":

    with app.app_context():
        db.create_all()
        print("Car showroom database tables ready!")

    app.run(
        host="127.0.0.1",
        port=5000,
    )
