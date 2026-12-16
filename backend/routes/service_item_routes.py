
from decimal import Decimal, InvalidOperation

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from extensions import db
from models.models import ServiceItem, JobCard


service_item_bp = Blueprint("service_items", __name__)


def item_to_dict(item):
    return {
        "id": item.id,
        "job_card_id": item.job_card_id,
        "item_type": item.item_type,
        "description": item.description,
        "quantity": float(item.quantity),
        "unit_price": float(item.unit_price),
        "line_total": float(item.line_total)
    }


def parse_amount(value, field_name):
    try:
        amount = Decimal(str(value))
        if not amount.is_finite() or amount < 0:
            raise ValueError
        return amount
    except (InvalidOperation, ValueError, TypeError):
        raise ValueError(f"Invalid {field_name}")


# GET ITEMS FOR A JOB CARD
@service_item_bp.route(
    "/api/service/job-cards/<int:job_id>/items",
    methods=["GET"]
)
@jwt_required()
def get_service_items(job_id):
    job = db.session.get(JobCard, job_id)

    if not job:
        return jsonify({"message": "Job card not found"}), 404

    items = ServiceItem.query.filter_by(
        job_card_id=job_id
    ).order_by(ServiceItem.id.asc()).all()

    return jsonify([item_to_dict(item) for item in items]), 200


# ADD LABOUR OR SPARE PART
@service_item_bp.route(
    "/api/service/job-cards/<int:job_id>/items",
    methods=["POST"]
)
@jwt_required()
def add_service_item(job_id):
    job = db.session.get(JobCard, job_id)

    if not job:
        return jsonify({"message": "Job card not found"}), 404

    data = request.get_json() or {}

    item_type = (data.get("item_type") or "").strip()
    description = (data.get("description") or "").strip()

    if item_type not in ["Labour", "Spare Part"]:
        return jsonify({
            "message": "Item type must be Labour or Spare Part"
        }), 400

    if not description:
        return jsonify({"message": "Description is required"}), 400

    try:
        quantity = parse_amount(data.get("quantity"), "quantity")
        unit_price = parse_amount(data.get("unit_price"), "unit price")

        if quantity <= 0:
            return jsonify({"message": "Quantity must be greater than zero"}), 400

        line_total = (quantity * unit_price).quantize(
            Decimal("0.01")
        )

        item = ServiceItem(
            job_card_id=job_id,
            item_type=item_type,
            description=description,
            quantity=quantity,
            unit_price=unit_price,
            line_total=line_total
        )

        db.session.add(item)
        db.session.commit()

        return jsonify({
            "message": "Service item added successfully",
            "item": item_to_dict(item)
        }), 201

    except ValueError as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 400

    except Exception as e:
        db.session.rollback()
        print("Service item error:", str(e))
        return jsonify({"message": "Unable to add service item"}), 500


# DELETE SERVICE ITEM
@service_item_bp.route(
    "/api/service/items/<int:item_id>",
    methods=["DELETE"]
)
@jwt_required()
def delete_service_item(item_id):
    item = db.session.get(ServiceItem, item_id)

    if not item:
        return jsonify({"message": "Service item not found"}), 404

    db.session.delete(item)
    db.session.commit()

    return jsonify({
        "message": "Service item deleted successfully"
    }), 200
