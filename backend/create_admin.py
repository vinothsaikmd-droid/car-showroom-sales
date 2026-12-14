
from getpass import getpass
from werkzeug.security import generate_password_hash

from app import app
from extensions import db
from models.models import User


with app.app_context():

    username = input("Enter admin username: ").strip()

    if not username:
        print("Username cannot be empty.")
        raise SystemExit(1)

    existing_user = User.query.filter_by(username=username).first()

    if existing_user:
        print("This username already exists.")
        raise SystemExit(1)

    password = getpass("Enter admin password: ")
    confirm_password = getpass("Confirm admin password: ")

    if len(password) < 12:
        print("Password must contain at least 12 characters.")
        raise SystemExit(1)

    if password != confirm_password:
        print("Passwords do not match.")
        raise SystemExit(1)

    admin = User(
        username=username,
        password_hash=generate_password_hash(password),
        role="Admin",
        is_active=True
    )

    db.session.add(admin)
    db.session.commit()

    print("Admin account created successfully!")
