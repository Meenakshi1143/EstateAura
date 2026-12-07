from app.models import db, utcnow

property_amenities = db.Table(
    'property_amenities',
    db.Column(
        'property_id',
        db.Integer,
        db.ForeignKey('properties.id', ondelete='CASCADE'),
        primary_key=True,
    ),
    db.Column(
        'amenity_id',
        db.Integer,
        db.ForeignKey('amenities.id', ondelete='CASCADE'),
        primary_key=True,
    ),
)


class Amenity(db.Model):
    __tablename__ = 'amenities'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(80), nullable=False, unique=True, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    properties = db.relationship(
        'Property',
        secondary=property_amenities,
        back_populates='amenities',
    )

    def to_dict(self) -> dict:
        return {'id': self.id, 'name': self.name}


class Property(db.Model):
    __tablename__ = 'properties'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey('users.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    title = db.Column(db.String(200), nullable=False)
    property_type = db.Column(
        db.Enum(
            'Apartment',
            'Villa',
            'Independent House',
            'Plot',
            'Commercial',
            name='property_type_enum',
        ),
        nullable=False,
        index=True,
    )
    listing_type = db.Column(
        db.Enum('Buy', 'Rent', name='listing_type_enum'),
        nullable=False,
        index=True,
    )
    price = db.Column(db.BigInteger, nullable=False, index=True)
    city = db.Column(db.String(100), nullable=False, index=True)
    locality = db.Column(db.String(150), nullable=False, index=True)
    address = db.Column(db.String(300), nullable=False)
    bedrooms = db.Column(db.Integer, nullable=False, default=0, index=True)
    bathrooms = db.Column(db.Integer, nullable=False, default=0)
    area_sqft = db.Column(db.Integer, nullable=False, index=True)
    furnishing = db.Column(
        db.Enum('Furnished', 'Semi-Furnished', 'Unfurnished', name='furnishing_enum'),
        nullable=False,
        default='Semi-Furnished',
    )
    description = db.Column(db.Text, nullable=False)
    owner_name = db.Column(db.String(120), nullable=False)
    owner_phone = db.Column(db.String(25), nullable=False)
    owner_email = db.Column(db.String(150), nullable=False)
    status = db.Column(
        db.Enum('PENDING', 'APPROVED', 'REJECTED', 'SOLD', 'RENTED', name='property_status_enum'),
        nullable=False,
        default='PENDING',
        index=True,
    )
    is_featured = db.Column(db.Boolean, nullable=False, default=False, index=True)
    property_age = db.Column(db.String(30), nullable=True)
    is_sample = db.Column(db.Boolean, nullable=False, default=False)
    rejection_reason = db.Column(db.String(300), nullable=True)
    approved_by = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), nullable=True)
    approved_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    owner = db.relationship('User', back_populates='properties', foreign_keys=[user_id])
    images = db.relationship(
        'PropertyImage',
        back_populates='property',
        cascade='all, delete-orphan',
        order_by='PropertyImage.display_order.asc(), PropertyImage.id.asc()',
    )
    amenities = db.relationship(
        'Amenity',
        secondary=property_amenities,
        back_populates='properties',
    )
    favourites = db.relationship(
        'Favourite',
        back_populates='property',
        cascade='all, delete-orphan',
        lazy='dynamic',
    )
    enquiries = db.relationship(
        'Enquiry',
        back_populates='property',
        cascade='all, delete-orphan',
        lazy='dynamic',
    )

    def to_dict(self, include_details: bool = True) -> dict:
        imgs = [img.to_dict() for img in self.images]
        primary = next((i['image_url'] for i in imgs if i['is_primary']), None)
        if not primary and imgs:
            primary = imgs[0]['image_url']

        data = {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'property_type': self.property_type,
            'listing_type': self.listing_type,
            'price': self.price,
            'city': self.city,
            'locality': self.locality,
            'address': self.address,
            'bedrooms': self.bedrooms,
            'bathrooms': self.bathrooms,
            'area_sqft': self.area_sqft,
            'furnishing': self.furnishing,
            'status': self.status,
            'is_featured': self.is_featured,
            'property_age': self.property_age,
            'is_sample': bool(self.is_sample),
            'primary_image': primary,
            'owner_name': self.owner_name,
            'owner_role': self.owner.role if self.owner else 'USER',
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_details:
            data.update({
                'description': self.description,
                'owner_phone': self.owner_phone,
                'owner_email': self.owner_email,
                'rejection_reason': self.rejection_reason,
                'approved_at': self.approved_at.isoformat() if self.approved_at else None,
                'images': imgs,
                'amenities': [a.name for a in self.amenities],
            })
        return data


class PropertyImage(db.Model):
    __tablename__ = 'property_images'

    id = db.Column(db.Integer, primary_key=True)
    property_id = db.Column(
        db.Integer,
        db.ForeignKey('properties.id', ondelete='CASCADE'),
        nullable=False,
        index=True,
    )
    file_path = db.Column(db.String(300), nullable=False)
    storage_provider = db.Column(db.String(40), nullable=False, default='local')
    public_id = db.Column(db.String(200), nullable=True)
    is_primary = db.Column(db.Boolean, nullable=False, default=False)
    display_order = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    property = db.relationship('Property', back_populates='images')

    def to_dict(self) -> dict:
        return {
            'id': self.id,
            'property_id': self.property_id,
            'file_path': self.file_path,
            'image_url': self.file_path,
            'storage_provider': self.storage_provider,
            'is_primary': self.is_primary,
            'display_order': self.display_order,
        }
