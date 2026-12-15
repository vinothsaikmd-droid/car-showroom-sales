from models.models import Customer, Sale
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from extensions import db
from models.models import Customer

customer_bp = Blueprint("customers", __name__)


# GET ALL CUSTOMERS
@customer_bp.route("/api/customers", methods=["GET"])
@jwt_required()
def get_customers():
    customers = Customer.query.order_by(Customer.id.desc()).all()

    return jsonify([
        {
            "id": c.id,
            "name": c.name,
            "phone": c.phone,
            "email": c.email,
            "address": c.address
        }
        for c in customers
    ]), 200


# ADD CUSTOMER
@customer_bp.route("/api/customers", methods=["POST"])
@jwt_required()
def add_customer():
    data = request.get_json() or {}

    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()
    email = (data.get("email") or "").strip()
    address = (data.get("address") or "").strip()

    if not name or not phone:
        return jsonify({"message": "Name and phone are required"}), 400

    if Customer.query.filter_by(phone=phone).first():
        return jsonify({"message": "Phone number already exists"}), 409

    customer = Customer(
        name=name,
        phone=phone,
        email=email or None,
        address=address or None
    )

    db.session.add(customer)
    db.session.commit()

    return jsonify({
        "message": "Customer added successfully",
        "id": customer.id
    }), 201


# EDIT CUSTOMER
@customer_bp.route("/api/customers/<int:customer_id>", methods=["PUT"])
@jwt_required()
def update_customer(customer_id):
    customer = db.session.get(Customer, customer_id)

    if not customer:
        return jsonify({"message": "Customer not found"}), 404

    data = request.get_json() or {}

    name = (data.get("name") or "").strip()
    phone = (data.get("phone") or "").strip()

    if not name or not phone:
        return jsonify({"message": "Name and phone are required"}), 400

    existing = Customer.query.filter(
        Customer.phone == phone,
        Customer.id != customer_id
    ).first()

    if existing:
        return jsonify({"message": "Phone number already exists"}), 409

    customer.name = name
    customer.phone = phone
    customer.email = (data.get("email") or "").strip() or None
    customer.address = (data.get("address") or "").strip() or None

    db.session.commit()

    return jsonify({"message": "Customer updated successfully"}), 200


# DELETE CUSTOMER
@customer_bp.route("/api/customers/<int:customer_id>", methods=["DELETE"])
@jwt_required()
def delete_customer(customer_id):
    customer = db.session.get(Customer, customer_id)

    if not customer:
        return jsonify({"message": "Customer not found"}), 404

    if Sale.query.filter_by(customer_id=customer_id).first():
        return jsonify({
            "message": "Cannot delete customer because sales records exist"
        }), 409

    db.session.delete(customer)
    db.session.commit()

    return jsonify({"message": "Customer deleted successfully"}), 200
