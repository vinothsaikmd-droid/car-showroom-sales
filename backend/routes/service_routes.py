
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from extensions import db
from models.models import ServiceBooking, Customer, Car


service_bp = Blueprint("services", __name__)


# =====================================
# GET ALL SERVICE BOOKINGS
# =====================================

@service_bp.route("/api/service/bookings", methods=["GET"])
@jwt_required()
def get_service_bookings():

    bookings = ServiceBooking.query.order_by(
        ServiceBooking.id.desc()
    ).all()

    return jsonify([
        {
            "id": b.id,
            "customer_id": b.customer_id,
            "customer_name": b.customer.name,
            "customer_phone": b.customer.phone,
            "car_id": b.car_id,
            "vehicle_registration": b.vehicle_registration,
            "vehicle_brand": b.vehicle_brand,
            "vehicle_model": b.vehicle_model,
            "service_date": (
                b.service_date.isoformat()
                if b.service_date else None
            ),
            "service_type": b.service_type,
            "customer_complaint": b.customer_complaint,
            "status": b.status
        }
        for b in bookings
    ]), 200


# =====================================
# CREATE SERVICE BOOKING
# =====================================

@service_bp.route("/api/service/bookings", methods=["POST"])
@jwt_required()
def create_service_booking():

    data = request.get_json() or {}

    try:
        customer_id = int(data.get("customer_id"))
        car_id = data.get("car_id")

        if car_id is not None:
            car_id = int(car_id)

        registration = (
            data.get("vehicle_registration") or ""
        ).strip()

        brand = (
            data.get("vehicle_brand") or ""
        ).strip()

        model = (
            data.get("vehicle_model") or ""
        ).strip()

        service_type = (
            data.get("service_type") or ""
        ).strip()

        complaint = (
            data.get("customer_complaint") or ""
        ).strip()

        date_value = data.get("service_date")

        if not registration or not brand or not model:
            return jsonify({
                "message": "Vehicle registration, brand and model are required"
            }), 400

        if not service_type or not date_value:
            return jsonify({
                "message": "Service type and service date are required"
            }), 400

        customer = db.session.get(Customer, customer_id)

        if not customer:
            return jsonify({
                "message": "Customer not found"
            }), 404

        if car_id is not None:
            car = db.session.get(Car, car_id)

            if not car:
                return jsonify({
                    "message": "Car not found"
                }), 404

        service_date = datetime.fromisoformat(
            date_value.replace("Z", "+00:00")
        )

        if service_date.tzinfo is None:
            service_date = service_date.replace(
                tzinfo=timezone.utc
            )

        booking = ServiceBooking(
            customer_id=customer_id,
            car_id=car_id,
            vehicle_registration=registration,
            vehicle_brand=brand,
            vehicle_model=model,
            service_date=service_date,
            service_type=service_type,
            customer_complaint=complaint,
            status="Booked"
        )

        db.session.add(booking)
        db.session.commit()

        return jsonify({
            "message": "Service booking created successfully",
            "booking_id": booking.id,
            "status": booking.status
        }), 201

    except (ValueError, TypeError):
        db.session.rollback()

        return jsonify({
            "message": "Invalid customer, car or service date"
        }), 400

    except Exception as e:
        db.session.rollback()
        print("Service booking error:", str(e))

        return jsonify({
            "message": "Unable to create service booking"
        }), 500


# =====================================
# GET SINGLE SERVICE BOOKING
# =====================================

@service_bp.route(
    "/api/service/bookings/<int:booking_id>",
    methods=["GET"]
)
@jwt_required()
def get_service_booking(booking_id):

    booking = db.session.get(
        ServiceBooking, booking_id
    )

    if not booking:
        return jsonify({
            "message": "Service booking not found"
        }), 404

    return jsonify({
        "id": booking.id,
        "customer_id": booking.customer_id,
        "customer_name": booking.customer.name,
        "customer_phone": booking.customer.phone,
        "car_id": booking.car_id,
        "vehicle_registration": booking.vehicle_registration,
        "vehicle_brand": booking.vehicle_brand,
        "vehicle_model": booking.vehicle_model,
        "service_date": (
            booking.service_date.isoformat()
            if booking.service_date else None
        ),
        "service_type": booking.service_type,
        "customer_complaint": booking.customer_complaint,
        "status": booking.status
    }), 200


# =====================================
# UPDATE SERVICE BOOKING STATUS
# =====================================

@service_bp.route(
    "/api/service/bookings/<int:booking_id>",
    methods=["PUT"]
)
@jwt_required()
def update_service_booking(booking_id):

    booking = db.session.get(
        ServiceBooking, booking_id
    )

    if not booking:
        return jsonify({
            "message": "Service booking not found"
        }), 404

    data = request.get_json() or {}

    allowed_statuses = [
        "Booked",
        "In Progress",
        "Completed",
        "Cancelled"
    ]

    status = data.get("status")

    if status not in allowed_statuses:
        return jsonify({
            "message": "Invalid service status",
            "allowed_statuses": allowed_statuses
        }), 400

    booking.status = status

    db.session.commit()

    return jsonify({
        "message": "Service booking updated successfully",
        "booking_id": booking.id,
        "status": booking.status
    }), 200
