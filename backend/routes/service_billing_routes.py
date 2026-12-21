
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required

from extensions import db
from models.models import ServiceBill, ServiceItem, JobCard


service_billing_bp = Blueprint("service_billing", __name__)

CENT = Decimal("0.01")


def money(value):
    return Decimal(str(value)).quantize(
        CENT, rounding=ROUND_HALF_UP
    )


def bill_to_dict(bill):
    return {
        "id": bill.id,
        "bill_number": bill.bill_number,
        "job_card_id": bill.job_card_id,
        "subtotal": float(bill.subtotal),
        "gst_percentage": float(bill.gst_percentage),
        "gst_amount": float(bill.gst_amount),
        "total_amount": float(bill.total_amount),
        "paid_amount": float(bill.paid_amount),
        "balance_amount": float(
            money(bill.total_amount) - money(bill.paid_amount)
        ),
        "payment_method": bill.payment_method,
        "payment_status": bill.payment_status,
        "created_at": bill.created_at.isoformat()
    }


# GET ALL SERVICE BILLS
@service_billing_bp.route("/api/service/bills", methods=["GET"])
@jwt_required()
def get_service_bills():
    bills = ServiceBill.query.order_by(
        ServiceBill.id.desc()
    ).all()

    return jsonify([bill_to_dict(b) for b in bills]), 200


# CREATE SERVICE BILL
@service_billing_bp.route(
    "/api/service/job-cards/<int:job_id>/bill",
    methods=["POST"]
)
@jwt_required()
def create_service_bill(job_id):
    job = db.session.get(JobCard, job_id)

    if not job:
        return jsonify({"message": "Job card not found"}), 404

    existing = ServiceBill.query.filter_by(
        job_card_id=job_id
    ).first()

    if existing:
        return jsonify({
            "message": "Bill already exists",
            "bill": bill_to_dict(existing)
        }), 409

    data = request.get_json() or {}

    try:
        gst_percentage = Decimal(
            str(data.get("gst_percentage", "18"))
        )
        paid_amount = money(data.get("paid_amount", "0"))

        if not gst_percentage.is_finite():
            raise ValueError("Invalid GST percentage")

        if gst_percentage < 0 or gst_percentage > 100:
            raise ValueError("GST must be between 0 and 100")

        if not paid_amount.is_finite() or paid_amount < 0:
            raise ValueError("Invalid paid amount")

        items = ServiceItem.query.filter_by(
            job_card_id=job_id
        ).all()

        if not items:
            return jsonify({
                "message": "Add labour or spare parts before billing"
            }), 400

        subtotal = money(sum(
            (money(item.line_total) for item in items),
            Decimal("0.00")
        ))

        gst_amount = money(
            subtotal * gst_percentage / Decimal("100")
        )

        total_amount = money(subtotal + gst_amount)

        if paid_amount > total_amount:
            return jsonify({
                "message": "Paid amount cannot exceed bill total"
            }), 400

        payment_method = (
            data.get("payment_method") or "Cash"
        ).strip()

        if payment_method not in ["Cash", "UPI", "Card"]:
            return jsonify({
                "message": "Payment method must be Cash, UPI or Card"
            }), 400

        if paid_amount == total_amount:
            payment_status = "Paid"
        elif paid_amount > 0:
            payment_status = "Partial"
        else:
            payment_status = "Pending"

        bill = ServiceBill(
            bill_number=f"SB-{job_id:06d}",
            job_card_id=job_id,
            subtotal=subtotal,
            gst_percentage=gst_percentage,
            gst_amount=gst_amount,
            total_amount=total_amount,
            paid_amount=paid_amount,
            payment_method=payment_method,
            payment_status=payment_status
        )

        db.session.add(bill)
        db.session.commit()

        return jsonify({
            "message": "Service bill created successfully",
            "bill": bill_to_dict(bill)
        }), 201

    except (InvalidOperation, ValueError) as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 400

    except Exception as e:
        db.session.rollback()
        print("Service billing error:", str(e))
        return jsonify({
            "message": "Unable to create service bill"
        }), 500


# RECORD ADDITIONAL PAYMENT / SETTLEMENT
@service_billing_bp.route(
    "/api/service/bills/<int:bill_id>/payment",
    methods=["PUT"]
)
@jwt_required()
def update_service_payment(bill_id):
    bill = db.session.get(ServiceBill, bill_id)

    if not bill:
        return jsonify({"message": "Service bill not found"}), 404

    data = request.get_json() or {}

    try:
        additional_payment = money(
            data.get("amount", "0")
        )

        if not additional_payment.is_finite() or additional_payment <= 0:
            raise ValueError("Payment amount must be greater than zero")

        current_paid = money(bill.paid_amount)
        total = money(bill.total_amount)
        new_paid = money(current_paid + additional_payment)

        if new_paid > total:
            return jsonify({
                "message": "Payment exceeds remaining balance",
                "balance_amount": float(total - current_paid)
            }), 400

        method = (
            data.get("payment_method") or bill.payment_method
        ).strip()

        if method not in ["Cash", "UPI", "Card"]:
            return jsonify({
                "message": "Payment method must be Cash, UPI or Card"
            }), 400

        bill.paid_amount = new_paid
        bill.payment_method = method

        if new_paid == total:
            bill.payment_status = "Paid"
        else:
            bill.payment_status = "Partial"

        db.session.commit()

        return jsonify({
            "message": "Payment recorded successfully",
            "bill": bill_to_dict(bill)
        }), 200

    except (InvalidOperation, ValueError) as e:
        db.session.rollback()
        return jsonify({"message": str(e)}), 400

    except Exception as e:
        db.session.rollback()
        print("Payment update error:", str(e))
        return jsonify({
            "message": "Unable to record payment"
        }), 500


# GET SINGLE SERVICE BILL
@service_billing_bp.route(
    "/api/service/bills/<int:bill_id>",
    methods=["GET"]
)
@jwt_required()
def get_service_bill(bill_id):
    bill = db.session.get(ServiceBill, bill_id)

    if not bill:
        return jsonify({"message": "Service bill not found"}), 404

    return jsonify(bill_to_dict(bill)), 200

