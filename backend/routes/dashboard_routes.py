
from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from sqlalchemy import func

from extensions import db
from models.models import Car, Customer, Sale

dashboard_bp = Blueprint("dashboard", __name__)


@dashboard_bp.route("/api/dashboard", methods=["GET"])
@jwt_required()
def get_dashboard():

    try:
        # Total cars available in inventory
        total_cars = db.session.query(
            func.coalesce(func.sum(Car.stock_quantity), 0)
        ).scalar()

        # Total registered customers
        total_customers = Customer.query.count()

        # Total completed sales
        total_sales = Sale.query.count()

        # Total revenue
        total_revenue = db.session.query(
            func.coalesce(func.sum(Sale.total_amount), 0)
        ).scalar()

        return jsonify({
            "total_cars": int(total_cars),
            "total_customers": total_customers,
            "total_sales": total_sales,
            "total_revenue": float(total_revenue)
        }), 200

    except Exception as e:
        db.session.rollback()
        print("Dashboard error:", str(e))

        return jsonify({
            "message": "Unable to load dashboard data"
        }), 500
