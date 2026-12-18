
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from extensions import db
from models.models import ServiceProduct
from decimal import Decimal, InvalidOperation

service_product_bp = Blueprint(
    "service_product",
    __name__
)


def product_to_dict(item):
    return {
        "id": item.id,
        "item_code": item.item_code,
        "item_name": item.item_name,
        "category": item.category,
        "brand": item.brand,
        "unit": item.unit,
        "purchase_price": float(item.purchase_price),
        "selling_price": float(item.selling_price),
        "stock_quantity": float(item.stock_quantity),
        "minimum_stock": float(item.minimum_stock),
        "status": item.status,
        "low_stock": item.stock_quantity <= item.minimum_stock
    }


@service_product_bp.route(
    "/api/service-products",
    methods=["GET"]
)
@jwt_required()
def get_products():

    products = ServiceProduct.query.order_by(
        ServiceProduct.id.desc()
    ).all()

    return jsonify([
        product_to_dict(item) for item in products
    ]), 200


@service_product_bp.route(
    "/api/service-products",
    methods=["POST"]
)
@jwt_required()
def add_product():

    data = request.get_json() or {}

    required = [
        "item_code", "item_name", "category",
        "unit", "purchase_price", "selling_price"
    ]

    for field in required:
        if data.get(field) is None or data.get(field) == "":
            return jsonify({
                "message": f"{field} is required"
            }), 400

    if ServiceProduct.query.filter_by(
        item_code=data["item_code"]
    ).first():
        return jsonify({
            "message": "Item code already exists"
        }), 409

    try:
        purchase = Decimal(str(data["purchase_price"]))
        selling = Decimal(str(data["selling_price"]))
        stock = Decimal(str(data.get("stock_quantity", 0)))
        minimum = Decimal(str(data.get("minimum_stock", 5)))

        if not all(v.is_finite() for v in (purchase, selling, stock, minimum)):
            raise InvalidOperation()

        if purchase < 0 or selling < 0 or stock < 0 or minimum < 0:
            return jsonify({
                "message": "Prices and quantities cannot be negative"
            }), 400

    except (InvalidOperation, ValueError, TypeError):
        return jsonify({
            "message": "Enter valid numeric values"
        }), 400

    item = ServiceProduct(
        item_code=data["item_code"],
        item_name=data["item_name"],
        category=data["category"],
        brand=data.get("brand"),
        unit=data["unit"],
        purchase_price=purchase,
        selling_price=selling,
        stock_quantity=stock,
        minimum_stock=minimum,
        status=data.get("status", "Active")
    )

    try:
        db.session.add(item)
        db.session.commit()

        return jsonify({
            "message": "Service product added successfully",
            "product": product_to_dict(item)
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({
            "message": "Unable to add service product"
        }), 500


@service_product_bp.route(
    "/api/service-products/<int:item_id>",
    methods=["PUT"]
)
@jwt_required()
def update_product(item_id):

    item = db.session.get(ServiceProduct, item_id)

    if not item:
        return jsonify({"message": "Product not found"}), 404

    data = request.get_json() or {}

    try:
        if "item_code" in data:
            if not data["item_code"]:
                return jsonify({"message": "Item code cannot be empty"}), 400

            existing = ServiceProduct.query.filter(
                ServiceProduct.item_code == data["item_code"],
                ServiceProduct.id != item_id
            ).first()

            if existing:
                return jsonify({"message": "Item code already exists"}), 409

        for field in ["purchase_price", "selling_price",
                      "stock_quantity", "minimum_stock"]:

            if field in data:
                value = Decimal(str(data[field]))

                if not value.is_finite() or value < 0:
                    return jsonify({"message": "Invalid numeric value"}), 400

                setattr(item, field, value)

        for field in ["item_code", "item_name", "category",
                      "brand", "unit", "status"]:

            if field in data:
                setattr(item, field, data[field])

        db.session.commit()

        return jsonify({
            "message": "Service product updated successfully",
            "product": product_to_dict(item)
        }), 200

    except (InvalidOperation, ValueError, TypeError):
        db.session.rollback()
        return jsonify({"message": "Invalid input values"}), 400

    except Exception:
        db.session.rollback()
        return jsonify({"message": "Unable to update product"}), 500


@service_product_bp.route(
    "/api/service-products/<int:item_id>",
    methods=["DELETE"]
)
@jwt_required()
def delete_product(item_id):

    item = db.session.get(ServiceProduct, item_id)

    if not item:
        return jsonify({"message": "Product not found"}), 404

    try:
        db.session.delete(item)
        db.session.commit()

        return jsonify({
            "message": "Service product deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "message": "Unable to delete product"
        }), 409
