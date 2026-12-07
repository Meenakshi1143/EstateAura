from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

db = SQLAlchemy()
migrate = Migrate()


def utcnow():
    return datetime.now(timezone.utc)


from app.models.user import User  # noqa: E402, F401
from app.models.property import (  # noqa: E402, F401
    Amenity,
    Property,
    PropertyImage,
    property_amenities,
)
from app.models.interaction import ContactMessage, Enquiry, Favourite  # noqa: E402, F401
from app.models.notification import Notification  # noqa: E402, F401
