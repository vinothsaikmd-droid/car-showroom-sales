
from dotenv import load_dotenv
load_dotenv()

from flask import Flask, jsonify
from flask_cors import CORS
from sqlalchemy import text

from config import Config
from extensions import db, jwt

from models.models import (
    Car, Customer, Sale, Payment, User,
    ServiceBooking, JobCard, ServiceItem, ServiceBill,
    ServiceProduct, ServiceProductCategory
)

from routes.car_routes import car_bp
from routes.auth_routes import auth_bp
from routes.customer_routes import customer_bp
from routes.sales_routes import sales_bp
from routes.dashboard_routes import dashboard_bp
from routes.service_routes import service_bp
from routes.job_card_routes import job_card_bp
from routes.service_item_routes import service_item_bp
from routes.service_billing_routes import service_billing_bp
from routes.service_product_routes import service_product_bp



def create_app():

    app = Flask(__name__)

    app.config.from_object(Config)

    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = 3600

    CORS(
        app,
        resources={
            r"/api/*": {
                "origins": [
                    "http://localhost:4200",
                    "http://127.0.0.1:4200"
                ]
            }
        },
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        supports_credentials=False
    )

    db.init_app(app)
    jwt.init_app(app)

    # Register APIs
    app.register_blueprint(car_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(customer_bp)
    app.register_blueprint(sales_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(service_bp)
    app.register_blueprint(job_card_bp)
    app.register_blueprint(service_item_bp)
    app.register_blueprint(service_billing_bp)
    app.register_blueprint(service_product_bp)

    @app.route("/")
    def home():
        return jsonify({
            "message": "SAI CARS SHOWROOM SALES MANAGEMENT API is running successfully"
        })

    @app.route("/api/test")
    def test_database():
        try:
            db.session.execute(text("SELECT 1"))

            return jsonify({
                "status": "success",
                "message": "PostgreSQL connected successfully"
            })

        except Exception as e:
            db.session.rollback()
            print("Database error:", str(e))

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
        debug=False
    )
