
from dotenv import load_dotenv

load_dotenv()

from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import text

from config import Config
from extensions import db, jwt

from models.models import Car, Sale
from routes.car_routes import car_bp


def create_app():

    app = Flask(__name__)

    app.config.from_object(Config)

    CORS(app)

    db.init_app(app)
    jwt.init_app(app)

    # Register Car API
    app.register_blueprint(car_bp)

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
        debug=True
    )
