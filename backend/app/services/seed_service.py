from app.models import db
from app.models.interaction import Enquiry
from app.models.property import Amenity, Property, PropertyImage
from app.models.user import User

DEFAULT_AMENITIES = [
    'Swimming Pool',
    'Gymnasium',
    '24x7 Security',
    'Covered Parking',
    'Power Backup',
    'Clubhouse',
    'Landscaped Garden',
    'Elevator',
    'Children Play Area',
    'CCTV Surveillance',
    'Rainwater Harvesting',
    'Smart Home Automation',
]

SAMPLE_PROPERTIES = [
    {
        'title': 'Aurum Crest 4 BHK Sky Villa in Jubilee Hills',
        'property_type': 'Apartment',
        'listing_type': 'Buy',
        'price': 48500000,
        'city': 'Hyderabad',
        'locality': 'Jubilee Hills',
        'address': 'Plot 42, Road No. 45, Jubilee Hills, Hyderabad 500033',
        'bedrooms': 4,
        'bathrooms': 5,
        'area_sqft': 4200,
        'furnishing': 'Furnished',
        'description': (
            'An architectural sky residence overlooking KBR Park featuring private elevator access, '
            'Italian marble flooring, double-height living lounge, smart climate automation, and a panoramic deck.'
        ),
        'is_featured': True,
        'status': 'APPROVED',
        'owner_email': 'arjun.agent@estateaura.in',
        'images': [
            '/uploads/properties/penthouse-living.jpg',
            '/uploads/properties/apt-exterior.jpg',
            '/uploads/properties/luxury-bedroom.jpg',
        ],
        'amenities': ['Swimming Pool', 'Gymnasium', '24x7 Security', 'Covered Parking', 'Smart Home Automation', 'Elevator'],
    },
    {
        'title': 'Bayfront Infinity Sea-View Villa at Rushikonda',
        'property_type': 'Villa',
        'listing_type': 'Buy',
        'price': 64000000,
        'city': 'Visakhapatnam',
        'locality': 'Rushikonda Beach Road',
        'address': '18 Marine Enclave, Beach Road, Rushikonda, Visakhapatnam 530045',
        'bedrooms': 5,
        'bathrooms': 6,
        'area_sqft': 5600,
        'furnishing': 'Furnished',
        'description': (
            'Expansive coastal contemporary villa with uninterrupted Bay of Bengal sunrise views, '
            'travertine infinity pool deck, teakwood pergolas, and private landscaped lawns.'
        ),
        'is_featured': True,
        'status': 'APPROVED',
        'owner_email': 'arjun.agent@estateaura.in',
        'images': [
            '/uploads/properties/sea-view-villa.jpg',
            '/uploads/properties/hero-villa.jpg',
            '/uploads/properties/luxury-bedroom.jpg',
        ],
        'amenities': ['Swimming Pool', 'Landscaped Garden', '24x7 Security', 'Covered Parking', 'Power Backup'],
    },
    {
        'title': 'The Sovereign Courtyard Independent House',
        'property_type': 'Independent House',
        'listing_type': 'Buy',
        'price': 29500000,
        'city': 'Vijayawada',
        'locality': 'Benz Circle',
        'address': 'Door No. 40-1-128, MG Road Corridor, Benz Circle, Vijayawada 520010',
        'bedrooms': 4,
        'bathrooms': 4,
        'area_sqft': 3650,
        'furnishing': 'Semi-Furnished',
        'description': (
            'Elegant two-level independent residence blending stone facades with lush courtyard greenery, '
            'custom modular kitchen, home office suite, and 3-car covered portico.'
        ),
        'is_featured': True,
        'status': 'APPROVED',
        'owner_email': 'priya.owner@estateaura.in',
        'images': [
            '/uploads/properties/hero-villa.jpg',
            '/uploads/properties/luxury-bedroom.jpg',
        ],
        'amenities': ['Landscaped Garden', 'Covered Parking', 'Power Backup', 'CCTV Surveillance', 'Rainwater Harvesting'],
    },
    {
        'title': 'Indiranagar 3 BHK Designer Residence for Rent',
        'property_type': 'Apartment',
        'listing_type': 'Rent',
        'price': 115000,
        'city': 'Bengaluru',
        'locality': 'Indiranagar',
        'address': '100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038',
        'bedrooms': 3,
        'bathrooms': 3,
        'area_sqft': 2250,
        'furnishing': 'Furnished',
        'description': (
            'Bespoke designer 3 BHK residence steps away from Indiranagar cafés and metro connectivity. '
            'Includes curated teak furniture, Bosch kitchen appliances, and dedicated workspace.'
        ),
        'is_featured': False,
        'status': 'APPROVED',
        'owner_email': 'arjun.agent@estateaura.in',
        'images': [
            '/uploads/properties/apt-exterior.jpg',
            '/uploads/properties/penthouse-living.jpg',
        ],
        'amenities': ['Gymnasium', '24x7 Security', 'Elevator', 'Power Backup', 'Covered Parking'],
    },
    {
        'title': 'Boat Club Road Heritage Garden Villa',
        'property_type': 'Villa',
        'listing_type': 'Rent',
        'price': 285000,
        'city': 'Chennai',
        'locality': 'Boat Club Road',
        'address': '9 Boat Club Avenue, RA Puram, Chennai 600028',
        'bedrooms': 4,
        'bathrooms': 5,
        'area_sqft': 4800,
        'furnishing': 'Furnished',
        'description': (
            'Prestigious gated villa located in Chennai’s most coveted leafy enclave, featuring private plunge pool, '
            'marble entertaining foyer, staff quarters, and full security.'
        ),
        'is_featured': False,
        'status': 'APPROVED',
        'owner_email': 'kavya.agent@estateaura.in',
        'images': [
            '/uploads/properties/luxury-bedroom.jpg',
            '/uploads/properties/hero-villa.jpg',
        ],
        'amenities': ['Swimming Pool', 'Landscaped Garden', '24x7 Security', 'Clubhouse', 'Power Backup'],
    },
    {
        'title': 'Aura One BKC Grade-A Commercial Tower Floor',
        'property_type': 'Commercial',
        'listing_type': 'Buy',
        'price': 145000000,
        'city': 'Mumbai',
        'locality': 'Bandra Kurla Complex',
        'address': 'G Block, Aura One Plaza, Bandra Kurla Complex, Mumbai 400051',
        'bedrooms': 0,
        'bathrooms': 4,
        'area_sqft': 6800,
        'furnishing': 'Semi-Furnished',
        'description': (
            'LEED-certified Grade-A full-floor commercial headquarters in BKC featuring bronze-mullion glass curtain walls, '
            'concierge lobby, high-speed destination elevators, and 12 reserved basement bays.'
        ),
        'is_featured': False,
        'status': 'APPROVED',
        'owner_email': 'kavya.agent@estateaura.in',
        'images': [
            '/uploads/properties/commercial-tower.jpg',
            '/uploads/properties/penthouse-living.jpg',
        ],
        'amenities': ['24x7 Security', 'Elevator', 'Power Backup', 'CCTV Surveillance', 'Covered Parking'],
    },
    {
        'title': 'Financial District Executive 3 BHK Lease',
        'property_type': 'Apartment',
        'listing_type': 'Rent',
        'price': 78000,
        'city': 'Hyderabad',
        'locality': 'Gachibowli',
        'address': 'Tower B, Prestige Skyline, Financial District, Hyderabad 500032',
        'bedrooms': 3,
        'bathrooms': 3,
        'area_sqft': 1980,
        'furnishing': 'Semi-Furnished',
        'description': (
            'High-floor corner apartment minutes from major tech campuses and ORR. Offers clubhouse access, '
            'cross-ventilated balconies, and modern modular wardrobes.'
        ),
        'is_featured': False,
        'status': 'APPROVED',
        'owner_email': 'priya.owner@estateaura.in',
        'images': [
            '/uploads/properties/apt-exterior.jpg',
            '/uploads/properties/luxury-bedroom.jpg',
        ],
        'amenities': ['Swimming Pool', 'Gymnasium', 'Clubhouse', 'Children Play Area', '24x7 Security'],
    },
    {
        'title': 'Whitefield Prime Residential Corner Plot',
        'property_type': 'Plot',
        'listing_type': 'Buy',
        'price': 21000000,
        'city': 'Bengaluru',
        'locality': 'Whitefield',
        'address': 'Plot 108, Palm Meadows Boulevard, Whitefield, Bengaluru 560066',
        'bedrooms': 0,
        'bathrooms': 0,
        'area_sqft': 3200,
        'furnishing': 'Unfurnished',
        'description': (
            'East-facing corner villa plot inside an established gated community with underground utilities, '
            'avenue trees, and ready-to-build BDA/BBMP approvals.'
        ),
        'is_featured': False,
        'status': 'APPROVED',
        'owner_email': 'kavya.agent@estateaura.in',
        'images': [
            '/uploads/properties/sea-view-villa.jpg',
        ],
        'amenities': ['24x7 Security', 'Clubhouse', 'Landscaped Garden', 'Rainwater Harvesting'],
    },
    {
        'title': 'Worli Sea Face Penthouse Suite (Pending Review)',
        'property_type': 'Apartment',
        'listing_type': 'Buy',
        'price': 185000000,
        'city': 'Mumbai',
        'locality': 'Worli',
        'address': '72 Sea Crest, Worli Sea Face, Mumbai 400018',
        'bedrooms': 4,
        'bathrooms': 5,
        'area_sqft': 4500,
        'furnishing': 'Furnished',
        'description': (
            'Newly submitted sea-facing duplex penthouse awaiting EstateAura Admin moderation before public release.'
        ),
        'is_featured': False,
        'status': 'PENDING',
        'owner_email': 'priya.owner@estateaura.in',
        'images': [
            '/uploads/properties/penthouse-living.jpg',
        ],
        'amenities': ['Swimming Pool', 'Smart Home Automation', '24x7 Security', 'Elevator'],
    },
]


def seed_database() -> dict:
    """Idempotently populate amenities, sample users (Admin/Agents/User), properties, and enquiries."""
    amenity_map = {}
    for name in DEFAULT_AMENITIES:
        amenity = Amenity.query.filter_by(name=name).first()
        if not amenity:
            amenity = Amenity(name=name)
            db.session.add(amenity)
        amenity_map[name] = amenity
    db.session.flush()

    users_spec = [
        {
            'full_name': 'EstateAura Administrator',
            'email': 'admin@estateaura.in',
            'phone': '+91 90000 00001',
            'role': 'ADMIN',
            'city': 'Hyderabad',
            'company_name': 'EstateAura HQ',
            'bio': 'Marketplace governance and listing quality assurance.',
            'password': 'Admin@123',
        },
        {
            'full_name': 'Arjun Deshmukh',
            'email': 'arjun.agent@estateaura.in',
            'phone': '+91 98490 22334',
            'role': 'AGENT',
            'city': 'Hyderabad',
            'company_name': 'Aura Crest Advisory',
            'bio': 'Luxury residential & coastal villa advisor across Hyderabad and Visakhapatnam.',
            'password': 'Agent@123',
        },
        {
            'full_name': 'Kavya Iyer',
            'email': 'kavya.agent@estateaura.in',
            'phone': '+91 98201 44556',
            'role': 'AGENT',
            'city': 'Mumbai',
            'company_name': 'Iyer Luxury Estates',
            'bio': 'Commercial and prime residential consultant serving Mumbai, Chennai, and Bengaluru.',
            'password': 'Agent@123',
        },
        {
            'full_name': 'Priya Sharma',
            'email': 'priya.owner@estateaura.in',
            'phone': '+91 98660 77889',
            'role': 'USER',
            'city': 'Vijayawada',
            'company_name': '',
            'bio': 'Property owner and real estate investor.',
            'password': 'User@123',
        },
    ]

    user_map = {}
    for spec in users_spec:
        u = User.query.filter_by(email=spec['email']).first()
        if not u:
            u = User(
                full_name=spec['full_name'],
                email=spec['email'],
                phone=spec['phone'],
                role=spec['role'],
                city=spec['city'],
                company_name=spec['company_name'],
                bio=spec['bio'],
            )
            u.set_password(spec['password'])
            db.session.add(u)
            db.session.flush()
        user_map[spec['email']] = u

    created_props = 0
    for item in SAMPLE_PROPERTIES:
        existing = Property.query.filter_by(title=item['title']).first()
        if existing:
            continue
        owner = user_map[item['owner_email']]
        prop = Property(
            user_id=owner.id,
            title=item['title'],
            property_type=item['property_type'],
            listing_type=item['listing_type'],
            price=item['price'],
            city=item['city'],
            locality=item['locality'],
            address=item['address'],
            bedrooms=item['bedrooms'],
            bathrooms=item['bathrooms'],
            area_sqft=item['area_sqft'],
            furnishing=item['furnishing'],
            description=item['description'],
            owner_name=owner.full_name,
            owner_phone=owner.phone,
            owner_email=owner.email,
            status=item['status'],
            is_featured=item['is_featured'],
        )
        prop.amenities = [amenity_map[a] for a in item['amenities'] if a in amenity_map]
        db.session.add(prop)
        db.session.flush()

        for idx, img_path in enumerate(item['images']):
            db.session.add(
                PropertyImage(
                    property_id=prop.id,
                    file_path=img_path,
                    storage_provider='local',
                    is_primary=(idx == 0),
                    display_order=idx,
                )
            )
        created_props += 1

    db.session.flush()

    # Seed one sample enquiry if none exist
    if Enquiry.query.count() == 0:
        buyer = user_map['priya.owner@estateaura.in']
        first_prop = Property.query.filter_by(status='APPROVED').first()
        if buyer and first_prop:
            db.session.add(
                Enquiry(
                    property_id=first_prop.id,
                    user_id=buyer.id,
                    name=buyer.full_name,
                    email=buyer.email,
                    phone=buyer.phone,
                    message='Hello, I would like to schedule a private site visit this weekend.',
                )
            )

    db.session.commit()
    return {
        'users': User.query.count(),
        'properties': Property.query.count(),
        'new_properties_seeded': created_props,
        'amenities': Amenity.query.count(),
    }
