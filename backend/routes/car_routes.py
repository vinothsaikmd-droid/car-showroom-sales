
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required

from extensions import db
from models.models import Car, Sale

car_bp = Blueprint("car", __name__)


def car_to_dict(car):
    return {
        "id": car.id,
        "brand": car.brand,
        "model": car.model,
        "variant": car.variant,
        "fuel_type": car.fuel_type,
        "transmission": car.transmission,
        "color": car.color,
        "manufacturing_year": car.manufacturing_year,
        "price": float(car.price),
        "stock_quantity": car.stock_quantity
    }


# GET ALL CARS - LOGIN REQUIRED
@car_bp.route("/api/cars", methods=["GET"])
@jwt_required()
def get_cars():

    cars = Car.query.order_by(Car.id.desc()).all()

    return jsonify([
        car_to_dict(car) for car in cars
    ]), 200


# ADD NEW CAR - LOGIN REQUIRED
@car_bp.route("/api/cars", methods=["POST"])
@jwt_required()
def add_car():

    data = request.get_json() or {}

    required_fields = ["brand", "model", "price"]

    for field in required_fields:
        if field not in data or data[field] in (None, ""):
            return jsonify({
                "message": f"{field} is required"
            }), 400

    try:
        price = float(data["price"])
        stock = int(data.get("stock_quantity", 1))

        if price < 0 or stock < 0:
            return jsonify({
                "message": "Price and stock cannot be negative"
            }), 400

        car = Car(
            brand=data["brand"],
            model=data["model"],
            variant=data.get("variant"),
            fuel_type=data.get("fuel_type"),
            transmission=data.get("transmission"),
            color=data.get("color"),
            manufacturing_year=data.get("manufacturing_year"),
            price=price,
            stock_quantity=stock
        )

        db.session.add(car)
        db.session.commit()

        return jsonify({
            "message": "Car added successfully",
            "car": car_to_dict(car)
        }), 201

    except (ValueError, TypeError):
        db.session.rollback()
        return jsonify({
            "message": "Invalid price or stock quantity"
        }), 400

    except Exception:
        db.session.rollback()
        return jsonify({
            "message": "Unable to add car"
        }), 500


# UPDATE CAR - LOGIN REQUIRED
@car_bp.route("/api/cars/<int:car_id>", methods=["PUT"])
@jwt_required()
def update_car(car_id):

    car = db.session.get(Car, car_id)

    if not car:
        return jsonify({
            "message": "Car not found"
        }), 404

    data = request.get_json() or {}

    try:
        for field in [
            "brand", "model", "variant", "fuel_type",
            "transmission", "color", "manufacturing_year"
        ]:
            if field in data:
                setattr(car, field, data[field])

        if "price" in data:
            price = float(data["price"])

            if price < 0:
                return jsonify({
                    "message": "Price cannot be negative"
                }), 400

            car.price = price

        if "stock_quantity" in data:
            stock = int(data["stock_quantity"])

            if stock < 0:
                return jsonify({
                    "message": "Stock cannot be negative"
                }), 400

            car.stock_quantity = stock

        db.session.commit()

        return jsonify({
            "message": "Car updated successfully",
            "car": car_to_dict(car)
        }), 200

    except (ValueError, TypeError):
        db.session.rollback()
        return jsonify({
            "message": "Invalid price or stock quantity"
        }), 400

    except Exception:
        db.session.rollback()
        return jsonify({
            "message": "Unable to update car"
        }), 500


# DELETE CAR - LOGIN REQUIRED
@car_bp.route("/api/cars/<int:car_id>", methods=["DELETE"])
@jwt_required()
def delete_car(car_id):

    car = db.session.get(Car, car_id)

    if not car:
        return jsonify({
            "message": "Car not found"
        }), 404

    if Sale.query.filter_by(car_id=car_id).first():
        return jsonify({
            "message": "Cannot delete a car with existing sales"
        }), 409

    try:
        db.session.delete(car)
        db.session.commit()

        return jsonify({
            "message": "Car deleted successfully"
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "message": "Unable to delete car"
        }), 500
