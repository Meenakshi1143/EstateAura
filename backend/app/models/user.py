from werkzeug.security import check_password_hash, generate_password_hash
from app.models import db, utcnow


class User(db.Model):
    __tablename__ = 'users'
    __table_args__ = (
        db.Index('uq_users_password_reset_token_hash', 'password_reset_token_hash', unique=True),
    )

    id = db.Column(db.Integer, primary_key=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), nullable=False, unique=True, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    phone = db.Column(db.String(25), nullable=False)
    role = db.Column(
        db.Enum('USER', 'AGENT', 'ADMIN', name='user_role_enum'),
        nullable=False,
        default='USER',
        index=True,
    )
    city = db.Column(db.String(100), nullable=True)
    company_name = db.Column(db.String(150), nullable=True)
    bio = db.Column(db.Text, nullable=True)
    password_reset_token_hash = db.Column(db.String(64), nullable=True)
    password_reset_expires_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    properties = db.relationship(
        'Property',
        back_populates='owner',
        foreign_keys='Property.user_id',
        cascade='all, delete-orphan',
        lazy='dynamic',
    )
    favourites = db.relationship(
        'Favourite',
        back_populates='user',
        cascade='all, delete-orphan',
        lazy='dynamic',
    )
    enquiries_sent = db.relationship(
        'Enquiry',
        back_populates='sender',
        cascade='all, delete-orphan',
        lazy='dynamic',
    )

    def set_password(self, raw_password: str) -> None:
        self.password_hash = generate_password_hash(raw_password)

    def check_password(self, raw_password: str) -> bool:
        return check_password_hash(self.password_hash, raw_password)

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'full_name': self.full_name,
            'email': self.email,
            'phone': self.phone,
            'role': self.role,
            'city': self.city,
            'company_name': self.company_name,
            'bio': self.bio,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }
