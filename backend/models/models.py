
from datetime import datetime, timezone
from extensions import db


# =========================
# CAR MODEL
# =========================

class Car(db.Model):
    __tablename__ = "cars"

    id = db.Column(db.Integer, primary_key=True)
    brand = db.Column(db.String(100), nullable=False)
    model = db.Column(db.String(100), nullable=False)
    variant = db.Column(db.String(100))
    fuel_type = db.Column(db.String(30))
    transmission = db.Column(db.String(30))
    color = db.Column(db.String(50))
    manufacturing_year = db.Column(db.Integer)
    price = db.Column(db.Numeric(12, 2), nullable=False)
    stock_quantity = db.Column(db.Integer, default=1, nullable=False)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


# =========================
# CUSTOMER MODEL
# =========================

class Customer(db.Model):
    __tablename__ = "customers"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20), unique=True, nullable=False)
    email = db.Column(db.String(120))
    address = db.Column(db.Text)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


# =========================
# SALES MODEL WITH GST
# =========================

class Sale(db.Model):
    __tablename__ = "sales"

    id = db.Column(db.Integer, primary_key=True)

    sale_number = db.Column(
        db.String(50), unique=True, nullable=False
    )

    car_id = db.Column(
        db.Integer, db.ForeignKey("cars.id"), nullable=False
    )

    customer_id = db.Column(
        db.Integer, db.ForeignKey("customers.id"), nullable=False
    )

    quantity = db.Column(
        db.Integer, default=1, nullable=False
    )

    unit_price = db.Column(
        db.Numeric(12, 2), nullable=False
    )

    # GST FIELDS
    taxable_amount = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    gst_percentage = db.Column(
        db.Numeric(5, 2), nullable=False, default=0
    )

    gst_amount = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    # Final amount including GST
    total_amount = db.Column(
        db.Numeric(12, 2), nullable=False
    )

    sale_date = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    car = db.relationship("Car")
    customer = db.relationship("Customer")


# =========================
# PAYMENT MODEL
# =========================

class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)

    sale_id = db.Column(
        db.Integer, db.ForeignKey("sales.id"), nullable=False
    )

    amount = db.Column(
        db.Numeric(12, 2), nullable=False
    )

    payment_method = db.Column(
        db.String(30), nullable=False
    )

    payment_date = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    sale = db.relationship("Sale")


# =========================
# USER MODEL
# =========================

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(30), default="Admin")
    is_active = db.Column(db.Boolean, default=True)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


# =========================
# SERVICE BOOKING MODEL
# =========================

class ServiceBooking(db.Model):
    __tablename__ = "service_bookings"

    id = db.Column(db.Integer, primary_key=True)

    customer_id = db.Column(
        db.Integer, db.ForeignKey("customers.id"), nullable=False
    )

    car_id = db.Column(
        db.Integer, db.ForeignKey("cars.id"), nullable=True
    )

    vehicle_registration = db.Column(db.String(30), nullable=False)
    vehicle_brand = db.Column(db.String(100), nullable=False)
    vehicle_model = db.Column(db.String(100), nullable=False)

    service_date = db.Column(
        db.DateTime(timezone=True), nullable=False
    )

    service_type = db.Column(db.String(100), nullable=False)
    customer_complaint = db.Column(db.Text)

    status = db.Column(
        db.String(30), default="Booked", nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    customer = db.relationship("Customer")
    car = db.relationship("Car")


# =========================
# JOB CARD MODEL
# =========================

class JobCard(db.Model):
    __tablename__ = "job_cards"

    id = db.Column(db.Integer, primary_key=True)

    job_card_number = db.Column(
        db.String(50), unique=True, nullable=False
    )

    booking_id = db.Column(
        db.Integer,
        db.ForeignKey("service_bookings.id"),
        unique=True,
        nullable=False
    )

    inspection_notes = db.Column(db.Text)
    work_performed = db.Column(db.Text)
    assigned_mechanic = db.Column(db.String(120))

    status = db.Column(
        db.String(30), default="Pending", nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    booking = db.relationship("ServiceBooking")


# =========================
# SERVICE ITEM MODEL
# =========================

class ServiceItem(db.Model):
    __tablename__ = "service_items"

    id = db.Column(db.Integer, primary_key=True)

    job_card_id = db.Column(
        db.Integer, db.ForeignKey("job_cards.id"), nullable=False
    )

    item_type = db.Column(db.String(30), nullable=False)
    description = db.Column(db.String(200), nullable=False)

    quantity = db.Column(
        db.Numeric(10, 2), nullable=False, default=1
    )

    unit_price = db.Column(
        db.Numeric(12, 2), nullable=False
    )

    line_total = db.Column(
        db.Numeric(12, 2), nullable=False
    )

    job_card = db.relationship(
        "JobCard",
        backref=db.backref("items", lazy=True)
    )


# =========================
# SERVICE BILL MODEL
# =========================

class ServiceBill(db.Model):
    __tablename__ = "service_bills"

    id = db.Column(db.Integer, primary_key=True)

    bill_number = db.Column(
        db.String(50), unique=True, nullable=False
    )

    job_card_id = db.Column(
        db.Integer,
        db.ForeignKey("job_cards.id"),
        unique=True,
        nullable=False
    )

    subtotal = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    gst_percentage = db.Column(
        db.Numeric(5, 2), nullable=False, default=0
    )

    gst_amount = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    total_amount = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    paid_amount = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    payment_method = db.Column(db.String(30))

    payment_status = db.Column(
        db.String(30), nullable=False, default="Pending"
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )

    job_card = db.relationship("JobCard")


# =========================
# SERVICE PRODUCT MODEL
# =========================

class ServiceProduct(db.Model):
    __tablename__ = "service_products"

    id = db.Column(db.Integer, primary_key=True)

    item_code = db.Column(
        db.String(50), unique=True, nullable=False
    )

    item_name = db.Column(
        db.String(150), nullable=False
    )

    category = db.Column(db.String(100), nullable=False)
    brand = db.Column(db.String(100))

    unit = db.Column(db.String(30), nullable=False)

    purchase_price = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    selling_price = db.Column(
        db.Numeric(12, 2), nullable=False, default=0
    )

    stock_quantity = db.Column(
        db.Numeric(10, 2), nullable=False, default=0
    )

    minimum_stock = db.Column(
        db.Numeric(10, 2), nullable=False, default=5
    )

    status = db.Column(
        db.String(30), nullable=False, default="Active"
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )


# =========================
# SERVICE PRODUCT CATEGORY
# =========================

class ServiceProductCategory(db.Model):
    __tablename__ = "service_product_categories"

    id = db.Column(db.Integer, primary_key=True)

    category_name = db.Column(
        db.String(100), unique=True, nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
