from app.models import db, utcnow


class Notification(db.Model):
    """In-app message for one user, e.g. "your listing was approved"."""

    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    property_id = db.Column(
        db.Integer,
        db.ForeignKey('properties.id', ondelete='SET NULL'),
        nullable=True,
        index=True,
    )
    kind = db.Column(db.String(30), nullable=False, default='GENERAL')
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.String(500), nullable=False)
    is_read = db.Column(db.Boolean, nullable=False, default=False, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'notification_id': self.id,
            'user_id': self.user_id,
            'property_id': self.property_id,
            'kind': self.kind,
            'title': self.title,
            'message': self.message,
            'is_read': bool(self.is_read),
            'created_at': self.created_at.isoformat() if self.created_at else None,
        }


def notify(user_id: int, title: str, message: str, property_id: int | None = None, kind: str = 'GENERAL') -> Notification:
    """Queue a notification in the current session; the caller commits."""
    note = Notification(user_id=user_id, property_id=property_id, kind=kind, title=title, message=message)
    db.session.add(note)
    return note
