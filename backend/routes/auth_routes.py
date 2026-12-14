
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from werkzeug.security import check_password_hash

from models.models import User

auth_bp = Blueprint("auth", __name__)


# ADMIN LOGIN
@auth_bp.route("/api/login", methods=["POST"])
def login():

    data = request.get_json()

    if not data:
        return jsonify({"message": "Invalid request"}), 400

    username = data.get("username", "").strip()
    password = data.get("password", "")

    if not username or not password:
        return jsonify({
            "message": "Username and password are required"
        }), 400

    user = User.query.filter_by(username=username).first()

    if not user or not check_password_hash(user.password_hash, password):
        return jsonify({
            "message": "Invalid username or password"
        }), 401

    if not user.is_active:
        return jsonify({
            "message": "Your account is inactive"
        }), 403

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={
            "username": user.username,
            "role": user.role
        }
    )

    return jsonify({
        "message": "Login successful",
        "access_token": access_token,
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role
        }
    }), 200


# VERIFY LOGIN TOKEN
@auth_bp.route("/api/verify-token", methods=["GET"])
@jwt_required()
def verify_token():

    user_id = get_jwt_identity()

    user = User.query.get(int(user_id))

    if not user or not user.is_active:
        return jsonify({
            "message": "User account is invalid"
        }), 401

    return jsonify({
        "message": "Token is valid",
        "user": {
            "id": user.id,
            "username": user.username,
            "role": user.role
        }
    }), 200
