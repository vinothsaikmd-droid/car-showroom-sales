	
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy.exc import IntegrityError
from decimal import Decimal, InvalidOperation
from datetime import datetime
from uuid import uuid4

from extensions import db
from models.models import Car, Customer, Sale, Payment

sales_bp = Blueprint("sales", __name__)


# GET ALL SALES
@sales_bp.route("/api/sales", methods=["GET"])
@jwt_required()
def get_sales():

    sales = Sale.query.order_by(Sale.id.desc()).all()

    result = []

    for sale in sales:
        result.append({
            "id": sale.id,
            "sale_number": sale.sale_number,
            "sale_date": sale.sale_date.isoformat() if sale.sale_date else None,
            "customer_id": sale.customer_id,
            "customer_name": sale.customer.name,
            "customer_phone": sale.customer.phone,
            "car_id": sale.car_id,
            "car_name": f"{sale.car.brand} {sale.car.model}",
            "quantity": sale.quantity,
            "unit_price": float(sale.unit_price),
            "total_amount": float(sale.total_amount),
            "payment_method": (
                 Payment.query.filter_by(sale_id=sale.id)
                .first().payment_method
                 if Payment.query.filter_by(sale_id=sale.id).first()
                       else None
)
        })

    return jsonify(result), 200


# CREATE NEW SALE
@sales_bp.route("/api/sales", methods=["POST"])
@jwt_required()
def add_sale():

    data = request.get_json() or {}

    try:
        customer_id = int(data.get("customer_id"))
        car_id = int(data.get("car_id"))
        quantity = int(data.get("quantity", 1))

        payment_method = (data.get("payment_method") or "").strip().upper()

        if quantity <= 0:
            return jsonify({"message": "Quantity must be greater than zero"}), 400

        if payment_method not in ["CASH", "UPI", "CARD"]:
            return jsonify({"message": "Invalid payment method"}), 400

        customer = db.session.get(Customer, customer_id)
        car = db.session.get(Car, car_id)

        if not customer:
            return jsonify({"message": "Customer not found"}), 404

        if not car:
            return jsonify({"message": "Car not found"}), 404

        if car.stock_quantity < quantity:
            return jsonify({
                "message": "Insufficient car stock",
                "available_stock": car.stock_quantity
            }), 400

        unit_price = Decimal(str(car.price))
        total_amount = unit_price * quantity

        sale_number = "INV-" + datetime.now().strftime("%Y%m%d%H%M%S") + "-" + uuid4().hex[:4].upper()

        sale = Sale(
            sale_number=sale_number,
            car_id=car_id,
            customer_id=customer_id,
            quantity=quantity,
            unit_price=unit_price,
            total_amount=total_amount
        )

        db.session.add(sale)

        # Reduce inventory stock
        car.stock_quantity -= quantity

        # Save payment
        payment = Payment(
            sale=sale,
            amount=total_amount,
            payment_method=payment_method.title()
        )

        db.session.add(payment)

        db.session.commit()

        return jsonify({
            "message": "Sale created successfully",
            "sale": {
                "id": sale.id,
                "sale_number": sale.sale_number,
                "customer_name": customer.name,
                "car_name": f"{car.brand} {car.model}",
                "quantity": sale.quantity,
                "unit_price": float(unit_price),
                "total_amount": float(total_amount),
                "payment_method": payment.payment_method
            }
        }), 201

    except (TypeError, ValueError, InvalidOperation):
        db.session.rollback()
        return jsonify({"message": "Invalid sale details"}), 400

    except IntegrityError:
        db.session.rollback()
        return jsonify({"message": "Database constraint error"}), 409

    except Exception:
        db.session.rollback()
        return jsonify({"message": "Unable to save sale"}), 500

