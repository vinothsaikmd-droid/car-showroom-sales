
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy.exc import IntegrityError

from extensions import db
from models.models import JobCard, ServiceBooking


job_card_bp = Blueprint("job_cards", __name__)


# GET ALL JOB CARDS
@job_card_bp.route("/api/service/job-cards", methods=["GET"])
@jwt_required()
def get_job_cards():

    cards = JobCard.query.order_by(JobCard.id.desc()).all()

    return jsonify([
        {
            "id": j.id,
            "job_card_number": j.job_card_number,
            "booking_id": j.booking_id,
            "customer_name": j.booking.customer.name,
            "vehicle_registration": j.booking.vehicle_registration,
            "vehicle_brand": j.booking.vehicle_brand,
            "vehicle_model": j.booking.vehicle_model,
            "inspection_notes": j.inspection_notes,
            "work_performed": j.work_performed,
            "assigned_mechanic": j.assigned_mechanic,
            "status": j.status,
            "created_at": j.created_at.isoformat()
        }
        for j in cards
    ]), 200


# CREATE JOB CARD
@job_card_bp.route("/api/service/job-cards", methods=["POST"])
@jwt_required()
def create_job_card():

    data = request.get_json() or {}

    booking_id = data.get("booking_id")

    if not booking_id:
        return jsonify({"message": "Booking ID is required"}), 400

    booking = db.session.get(ServiceBooking, booking_id)

    if not booking:
        return jsonify({"message": "Service booking not found"}), 404

    existing = JobCard.query.filter_by(booking_id=booking_id).first()

    if existing:
        return jsonify({
            "message": "Job card already exists for this booking",
            "job_card_number": existing.job_card_number
        }), 409

    job_number = f"JC-{booking.id:06d}"

    job = JobCard(
        job_card_number=job_number,
        booking_id=booking.id,
        inspection_notes="",
        work_performed="",
        assigned_mechanic="",
        status="Pending"
    )

    try:
        db.session.add(job)
        db.session.commit()

        return jsonify({
            "message": "Job card created successfully",
            "id": job.id,
            "job_card_number": job.job_card_number
        }), 201

    except IntegrityError:
        db.session.rollback()
        return jsonify({"message": "Job card already exists"}), 409

    except Exception:
        db.session.rollback()
        return jsonify({"message": "Unable to create job card"}), 500


# UPDATE JOB CARD
@job_card_bp.route(
    "/api/service/job-cards/<int:job_id>",
    methods=["PUT"]
)
@jwt_required()
def update_job_card(job_id):

    job = db.session.get(JobCard, job_id)

    if not job:
        return jsonify({"message": "Job card not found"}), 404

    data = request.get_json() or {}

    if "inspection_notes" in data:
        job.inspection_notes = data["inspection_notes"] or ""

    if "work_performed" in data:
        job.work_performed = data["work_performed"] or ""

    if "assigned_mechanic" in data:
        job.assigned_mechanic = data["assigned_mechanic"] or ""

    if "status" in data:
        allowed_statuses = [
            "Pending",
            "In Progress",
            "Completed"
        ]

        if data["status"] not in allowed_statuses:
            return jsonify({
                "message": "Invalid job card status",
                "allowed_statuses": allowed_statuses
            }), 400

        job.status = data["status"]

    db.session.commit()

    return jsonify({
        "message": "Job card updated successfully",
        "job_card_number": job.job_card_number,
        "status": job.status
    }), 200


# GET SINGLE JOB CARD
@job_card_bp.route(
    "/api/service/job-cards/<int:job_id>",
    methods=["GET"]
)
@jwt_required()
def get_job_card(job_id):

    job = db.session.get(JobCard, job_id)

    if not job:
        return jsonify({"message": "Job card not found"}), 404

    return jsonify({
        "id": job.id,
        "job_card_number": job.job_card_number,
        "booking_id": job.booking_id,
        "customer_name": job.booking.customer.name,
        "vehicle_registration": job.booking.vehicle_registration,
        "vehicle_brand": job.booking.vehicle_brand,
        "vehicle_model": job.booking.vehicle_model,
        "inspection_notes": job.inspection_notes,
        "work_performed": job.work_performed,
        "assigned_mechanic": job.assigned_mechanic,
        "status": job.status
    }), 200
