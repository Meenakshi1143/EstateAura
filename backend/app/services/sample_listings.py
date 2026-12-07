"""24 demo listings across six cities, all clearly marked as samples.

They belong to one dedicated sample account that nobody can log in to, carry
is_sample=True (shown as a "Sample listing" badge on the site) and say so in
their description. An admin can add or remove them in one click.
"""

import secrets

from app.models import db, utcnow
from app.models.property import Amenity, Property, PropertyImage
from app.models.user import User

SAMPLE_OWNER_EMAIL = 'sample.listings@estateaura.in'
SAMPLE_NOTE = 'This is a sample listing for demonstration only; it is not a real property for sale or rent.'

IMAGES = {
    'Apartment': ['/uploads/properties/apt-exterior.jpg', '/uploads/properties/penthouse-living.jpg', '/uploads/properties/luxury-bedroom.jpg'],
    'Villa': ['/uploads/properties/hero-villa.jpg', '/uploads/properties/sea-view-villa.jpg', '/uploads/properties/luxury-bedroom.jpg'],
    'Independent House': ['/uploads/properties/hero-villa.jpg', '/uploads/properties/penthouse-living.jpg'],
    'Plot': ['/uploads/properties/sea-view-villa.jpg'],
    'Commercial': ['/uploads/properties/commercial-tower.jpg', '/uploads/properties/apt-exterior.jpg'],
}

# (city, locality, title, type, listing, price, beds, baths, sqft, furnishing, age, amenities, story)
_ROWS = [
    ('Visakhapatnam', 'MVP Colony', '2 BHK Apartment near MVP Double Road', 'Apartment', 'Buy', 6200000, 2, 2, 1150, 'Semi-Furnished', '1-5 years', ['Elevator', 'Power Backup', 'Covered Parking'], 'a quiet east-facing home a short walk from schools and the market'),
    ('Visakhapatnam', 'Rushikonda', '3 BHK Sea-Facing Villa at Rushikonda', 'Villa', 'Buy', 28500000, 3, 4, 2800, 'Furnished', 'New (0-1 years)', ['Swimming Pool', 'Landscaped Garden', '24x7 Security'], 'a villa with a terrace that looks straight at the Bay of Bengal'),
    ('Visakhapatnam', 'Madhurawada', '2 BHK Flat for Rent in Madhurawada', 'Apartment', 'Rent', 18000, 2, 2, 1050, 'Semi-Furnished', '1-5 years', ['Elevator', 'CCTV Surveillance'], 'a practical rental close to the IT SEZ and the highway'),
    ('Visakhapatnam', 'Dwaraka Nagar', 'Ground-Floor Retail Space in Dwaraka Nagar', 'Commercial', 'Rent', 95000, 0, 1, 1400, 'Unfurnished', '5-10 years', ['Power Backup', 'CCTV Surveillance'], 'a high-footfall shop front on the main commercial street'),
    ('Hyderabad', 'Gachibowli', '3 BHK Apartment in Gachibowli', 'Apartment', 'Buy', 14500000, 3, 3, 1750, 'Semi-Furnished', '1-5 years', ['Gymnasium', 'Swimming Pool', 'Clubhouse'], 'a gated-community home ten minutes from the Financial District'),
    ('Hyderabad', 'Kondapur', '2 BHK Furnished Flat for Rent in Kondapur', 'Apartment', 'Rent', 32000, 2, 2, 1200, 'Furnished', '1-5 years', ['Gymnasium', 'Elevator', 'Power Backup'], 'a move-in-ready rental for working professionals'),
    ('Hyderabad', 'Shankarpally', '240 Sq Yd Residential Plot at Shankarpally', 'Plot', 'Buy', 4800000, 0, 0, 2160, 'Unfurnished', None, ['24x7 Security'], 'a clear-title plot in a fenced layout with wide internal roads'),
    ('Hyderabad', 'Kokapet', '4 BHK Independent House in Kokapet', 'Independent House', 'Buy', 32000000, 4, 5, 3600, 'Semi-Furnished', 'Under Construction', ['Covered Parking', 'Landscaped Garden', 'Smart Home Automation'], 'a duplex being finished near the Outer Ring Road'),
    ('Vijayawada', 'Benz Circle', '3 BHK Apartment near Benz Circle', 'Apartment', 'Buy', 8900000, 3, 3, 1550, 'Semi-Furnished', '1-5 years', ['Elevator', 'Power Backup', 'Children Play Area'], 'a central home with easy access to hospitals and malls'),
    ('Vijayawada', 'Gunadala', '2 BHK Flat for Rent in Gunadala', 'Apartment', 'Rent', 14000, 2, 2, 1000, 'Unfurnished', '5-10 years', ['Covered Parking'], 'an affordable family rental in a calm residential lane'),
    ('Vijayawada', 'Poranki', '3 BHK Independent House in Poranki', 'Independent House', 'Buy', 12500000, 3, 3, 2200, 'Semi-Furnished', 'New (0-1 years)', ['Covered Parking', 'Rainwater Harvesting'], 'a newly built house with a private car porch'),
    ('Vijayawada', 'MG Road', 'Office Floor for Rent on MG Road', 'Commercial', 'Rent', 120000, 0, 2, 2500, 'Furnished', '5-10 years', ['Elevator', 'Power Backup', '24x7 Security'], 'a fitted office floor with 40 workstations'),
    ('Bengaluru', 'Whitefield', '2 BHK Apartment in Whitefield', 'Apartment', 'Buy', 9800000, 2, 2, 1250, 'Semi-Furnished', '1-5 years', ['Swimming Pool', 'Gymnasium', 'Clubhouse'], 'a well-kept home near ITPL and the metro line'),
    ('Bengaluru', 'HSR Layout', '3 BHK Flat for Rent in HSR Layout', 'Apartment', 'Rent', 55000, 3, 3, 1600, 'Furnished', '5-10 years', ['Elevator', 'Power Backup', 'Covered Parking'], 'a furnished flat close to cafes, parks and startups'),
    ('Bengaluru', 'Sarjapur Road', '4 BHK Villa on Sarjapur Road', 'Villa', 'Buy', 36000000, 4, 4, 3400, 'Semi-Furnished', 'New (0-1 years)', ['Swimming Pool', 'Clubhouse', 'Landscaped Garden'], 'a villa in a low-density community with a private garden'),
    ('Bengaluru', 'Devanahalli', '1200 Sq Ft Plot near Devanahalli', 'Plot', 'Buy', 3600000, 0, 0, 1200, 'Unfurnished', None, ['24x7 Security'], 'a plot in an approved layout close to the airport'),
    ('Chennai', 'OMR', '2 BHK Apartment on OMR', 'Apartment', 'Buy', 7600000, 2, 2, 1100, 'Semi-Furnished', '1-5 years', ['Swimming Pool', 'Gymnasium', 'Power Backup'], 'a home on the IT corridor with good public transport'),
    ('Chennai', 'Adyar', '3 BHK Flat for Rent in Adyar', 'Apartment', 'Rent', 48000, 3, 3, 1650, 'Semi-Furnished', '10+ years', ['Covered Parking', 'Power Backup'], 'a spacious older flat in a leafy neighbourhood near the beach'),
    ('Chennai', 'ECR', '4 BHK Beach Villa on ECR', 'Villa', 'Buy', 42000000, 4, 5, 3800, 'Furnished', '1-5 years', ['Swimming Pool', 'Landscaped Garden', '24x7 Security'], 'a villa a few steps from a quiet stretch of beach'),
    ('Chennai', 'T. Nagar', 'Showroom Space for Rent in T. Nagar', 'Commercial', 'Rent', 180000, 0, 2, 2200, 'Unfurnished', '10+ years', ['Power Backup', 'CCTV Surveillance'], 'a two-level showroom in the city’s busiest shopping district'),
    ('Pune', 'Baner', '2 BHK Apartment in Baner', 'Apartment', 'Buy', 9200000, 2, 2, 1150, 'Semi-Furnished', '1-5 years', ['Gymnasium', 'Elevator', 'Clubhouse'], 'a home with hill views close to the Mumbai–Bengaluru highway'),
    ('Pune', 'Hinjewadi', '1 BHK Flat for Rent in Hinjewadi', 'Apartment', 'Rent', 16000, 1, 1, 650, 'Furnished', 'New (0-1 years)', ['Gymnasium', 'Power Backup'], 'a compact furnished rental next to the IT park'),
    ('Pune', 'Kharadi', '3 BHK Independent House in Kharadi', 'Independent House', 'Buy', 18500000, 3, 3, 2400, 'Semi-Furnished', '5-10 years', ['Covered Parking', 'Landscaped Garden'], 'a house with a terrace garden near EON IT Park'),
    ('Pune', 'Koregaon Park', 'Office Space for Rent in Koregaon Park', 'Commercial', 'Rent', 140000, 0, 2, 1800, 'Furnished', '1-5 years', ['Elevator', 'Power Backup', '24x7 Security'], 'a ready office in a premium business street'),
]


def _description(row) -> str:
    city, locality, _title, ptype, listing, _price, beds, _baths, sqft, furnishing, age, _am, story = row
    kind = f'{beds} BHK {ptype.lower()}' if beds else ptype
    age_text = f' Property age: {age}.' if age else ''
    return (
        f'{kind} of {sqft} sq.ft in {locality}, {city}: {story}. '
        f'{furnishing}, available to {"buy" if listing == "Buy" else "rent"}.{age_text} {SAMPLE_NOTE}'
    )


def sample_rows():
    return list(_ROWS)


def _sample_owner() -> User:
    owner = User.query.filter_by(email=SAMPLE_OWNER_EMAIL).first()
    if owner:
        return owner
    owner = User(
        full_name='EstateAura Sample Listings',
        email=SAMPLE_OWNER_EMAIL,
        phone='+91 90000 00099',
        role='AGENT',
        city='Hyderabad',
        company_name='EstateAura (sample data)',
        bio='Owner account for demonstration listings. Not a real seller.',
    )
    owner.set_password(secrets.token_urlsafe(32))  # nobody knows it, so nobody can log in
    db.session.add(owner)
    db.session.flush()
    return owner


def add_sample_listings() -> int:
    """Create any of the 24 sample listings that are missing. Returns how many were added."""
    owner = _sample_owner()
    created = 0
    for idx, row in enumerate(_ROWS):
        city, locality, title, ptype, listing, price, beds, baths, sqft, furnishing, age, amenities, _story = row
        title = f'{title} (Sample)'
        if Property.query.filter_by(title=title, user_id=owner.id).first():
            continue
        prop = Property(
            user_id=owner.id,
            title=title,
            property_type=ptype,
            listing_type=listing,
            price=price,
            city=city,
            locality=locality,
            address='Sample address',
            bedrooms=beds,
            bathrooms=baths,
            area_sqft=sqft,
            furnishing=furnishing,
            description=_description(row),
            owner_name=owner.full_name,
            owner_phone=owner.phone,
            owner_email=owner.email,
            status='APPROVED',
            approved_at=utcnow(),
            is_featured=(idx % 4 == 1),
            property_age=age,
            is_sample=True,
        )
        resolved = []
        for name in amenities:
            amenity = Amenity.query.filter_by(name=name).first()
            if not amenity:
                amenity = Amenity(name=name)
                db.session.add(amenity)
                db.session.flush()
            resolved.append(amenity)
        prop.amenities = resolved
        db.session.add(prop)
        db.session.flush()
        for order, path in enumerate(IMAGES[ptype]):
            db.session.add(PropertyImage(
                property_id=prop.id, file_path=path, storage_provider='local',
                is_primary=(order == 0), display_order=order,
            ))
        created += 1
    db.session.commit()
    return created


def remove_sample_listings() -> int:
    """Delete every listing flagged as a sample. Real listings are never touched."""
    items = Property.query.filter_by(is_sample=True).all()
    for prop in items:
        db.session.delete(prop)
    db.session.commit()
    return len(items)
