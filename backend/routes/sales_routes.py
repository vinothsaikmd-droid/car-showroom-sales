
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy.exc import IntegrityError
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from datetime import datetime
from uuid import uuid4

from extensions import db
from models.models import Car, Customer, Sale, Payment

sales_bp = Blueprint("sales", __name__)

# Fixed GST rate: 18%
GST_PERCENTAGE = Decimal("18.00")


# =========================
# MONEY CALCULATION
# =========================

def money(value):
    return Decimal(str(value)).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )


# =========================
# SALE RESPONSE FORMAT
# =========================

def sale_to_dict(sale):

    payment = Payment.query.filter_by(
        sale_id=sale.id
    ).first()

    return {
        "id": sale.id,
        "sale_number": sale.sale_number,

        "sale_date": (
            sale.sale_date.isoformat()
            if sale.sale_date else None
        ),

        "customer_id": sale.customer_id,
        "customer_name": (
            sale.customer.name if sale.customer else ""
        ),
        "customer_phone": (
            sale.customer.phone if sale.customer else ""
        ),

        "car_id": sale.car_id,
        "car_name": (
            f"{sale.car.brand} {sale.car.model}"
            if sale.car else ""
        ),

        "quantity": sale.quantity,
        "unit_price": float(sale.unit_price),

        # GST DETAILS
        "taxable_amount": float(sale.taxable_amount or 0),
        "gst_percentage": float(sale.gst_percentage or 0),
        "gst_amount": float(sale.gst_amount or 0),

        # FINAL AMOUNT INCLUDING GST
        "total_amount": float(sale.total_amount),

        "payment_method": (
            payment.payment_method if payment else None
        ),

        "payment_amount": (
            float(payment.amount) if payment else 0
        )
    }


# =========================
# GET ALL SALES
# =========================

@sales_bp.route("/api/sales", methods=["GET"])
@jwt_required()
def get_sales():

    sales = Sale.query.order_by(
        Sale.id.desc()
    ).all()

    result = [
        sale_to_dict(sale)
        for sale in sales
    ]

    return jsonify(result), 200


# =========================
# GET SINGLE SALE
# =========================

@sales_bp.route("/api/sales/<int:sale_id>", methods=["GET"])
@jwt_required()
def get_sale(sale_id):

    sale = db.session.get(Sale, sale_id)

    if not sale:
        return jsonify({
            "message": "Sale not found"
        }), 404

    return jsonify(sale_to_dict(sale)), 200


# =========================
# CREATE SALE WITH 18% GST
# =========================

@sales_bp.route("/api/sales", methods=["POST"])
@jwt_required()
def add_sale():

    data = request.get_json() or {}

    try:

        customer_id = int(data.get("customer_id"))
        car_id = int(data.get("car_id"))
        quantity = int(data.get("quantity", 1))

        payment_method = (
            data.get("payment_method") or ""
        ).strip().upper()

        # Validate quantity
        if quantity <= 0:
            return jsonify({
                "message": "Quantity must be greater than zero"
            }), 400

        # Validate payment method
        if payment_method not in ["CASH", "UPI", "CARD"]:
            return jsonify({
                "message": "Invalid payment method"
            }), 400

        # Find customer
        customer = db.session.get(
            Customer,
            customer_id
        )

        if not customer:
            return jsonify({
                "message": "Customer not found"
            }), 404

        # Find car
        car = db.session.get(
            Car,
            car_id
        )

        if not car:
            return jsonify({
                "message": "Car not found"
            }), 404

        # Check available stock
        if car.stock_quantity < quantity:
            return jsonify({
                "message": "Insufficient car stock",
                "available_stock": car.stock_quantity
            }), 400

        # =========================
        # GST CALCULATION
        # =========================

        # Car price excludes GST
        unit_price = money(car.price)

        # Taxable amount
        taxable_amount = money(
            unit_price * quantity
        )

        # GST 18%
        gst_percentage = GST_PERCENTAGE

        gst_amount = money(
            taxable_amount *
            gst_percentage /
            Decimal("100")
        )

        # Final amount including GST
        total_amount = money(
            taxable_amount + gst_amount
        )

        # =========================
        # GENERATE INVOICE NUMBER
        # =========================

        sale_number = (
            "INV-" +
            datetime.now().strftime("%Y%m%d%H%M%S") +
            "-" +
            uuid4().hex[:4].upper()
        )

        # =========================
        # SAVE SALE
        # =========================

        sale = Sale(
            sale_number=sale_number,
            car_id=car_id,
            customer_id=customer_id,
            quantity=quantity,
            unit_price=unit_price,
            taxable_amount=taxable_amount,
            gst_percentage=gst_percentage,
            gst_amount=gst_amount,
            total_amount=total_amount
        )

        db.session.add(sale)

        # Reduce inventory
        car.stock_quantity -= quantity

        # =========================
        # SAVE PAYMENT
        # =========================

        payment = Payment(
            sale=sale,
            amount=total_amount,
            payment_method=payment_method.title()
        )

        db.session.add(payment)

        # Commit database
        db.session.commit()

        # =========================
        # SUCCESS RESPONSE
        # =========================

        return jsonify({
            "message": "Sale created successfully with 18% GST",

            "sale": {
                "id": sale.id,
                "sale_number": sale.sale_number,

                "customer_name": customer.name,
                "car_name": (
                    f"{car.brand} {car.model}"
                ),

                "quantity": quantity,
                "unit_price": float(unit_price),

                "taxable_amount": float(taxable_amount),

                "gst_percentage": float(gst_percentage),

                "gst_amount": float(gst_amount),

                "total_amount": float(total_amount),

                "payment_method": payment.payment_method
            }
        }), 201

    except (TypeError, ValueError, InvalidOperation):
        db.session.rollback()

        return jsonify({
            "message": "Invalid sale details"
        }), 400

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "message": "Database constraint error"
        }), 409

    except Exception as error:
        db.session.rollback()

        print("SALE ERROR:", str(error))

        return jsonify({
            "message": "Unable to save sale"
        }), 500
