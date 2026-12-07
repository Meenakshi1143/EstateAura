from sqlalchemy import inspect, text

from app.models import db
from tests.conftest import login_and_get_token, register_and_get_token


def _listing(email, listing_type='Buy', **extra):
    data = {
        'title': 'Lake View Apartment', 'property_type': 'Apartment', 'listing_type': listing_type,
        'price': 7500000 if listing_type == 'Buy' else 25000, 'city': 'Pune', 'locality': 'Baner',
        'address': 'Baner Road', 'bedrooms': 2, 'bathrooms': 2, 'area_sqft': 1100,
        'furnishing': 'Semi-Furnished', 'description': 'Bright apartment close to the IT park.',
        'owner_name': 'Owner', 'owner_phone': '+91 98765 22222', 'owner_email': email,
        'amenities': ['Lift'],
    }
    data.update(extra)
    return data


def _auth(token):
    return {'Authorization': f'Bearer {token}'}


def test_property_age_is_saved_and_validated(client):
    token, _ = register_and_get_token(client, 'age@test.com')
    resp = client.post('/api/properties', json=_listing('age@test.com', property_age='1-5 years'), headers=_auth(token))
    assert resp.status_code == 201
    assert resp.get_json()['property']['property_age'] == '1-5 years'
    assert resp.get_json()['property']['status'] == 'APPROVED'

    bad = client.post('/api/properties', json=_listing('age@test.com', property_age='ancient'), headers=_auth(token))
    assert bad.status_code == 400


def test_owner_marks_sold_and_listing_leaves_search_but_keeps_page(client):
    token, _ = register_and_get_token(client, 'seller@test.com')
    other, _ = register_and_get_token(client, 'stranger@test.com')
    pid = client.post('/api/properties', json=_listing('seller@test.com'), headers=_auth(token)).get_json()['property']['id']

    assert client.put(f'/api/properties/{pid}/status', json={'status': 'SOLD'}, headers=_auth(other)).status_code == 403
    assert client.put(f'/api/properties/{pid}/status', json={'status': 'RENTED'}, headers=_auth(token)).status_code == 400

    resp = client.put(f'/api/properties/{pid}/status', json={'status': 'SOLD'}, headers=_auth(token))
    assert resp.status_code == 200
    assert resp.get_json()['property']['status'] == 'SOLD'

    ids = [p['id'] for p in client.get('/api/properties').get_json()['properties']]
    assert pid not in ids
    detail = client.get(f'/api/properties/{pid}')
    assert detail.status_code == 200
    assert detail.get_json()['property']['status'] == 'SOLD'

    # back to available
    assert client.put(f'/api/properties/{pid}/status', json={'status': 'APPROVED'}, headers=_auth(token)).status_code == 200
    assert pid in [p['id'] for p in client.get('/api/properties').get_json()['properties']]


def test_rental_can_be_marked_rented(client):
    token, _ = register_and_get_token(client, 'landlord@test.com')
    pid = client.post('/api/properties', json=_listing('landlord@test.com', 'Rent'), headers=_auth(token)).get_json()['property']['id']
    assert client.put(f'/api/properties/{pid}/status', json={'status': 'SOLD'}, headers=_auth(token)).status_code == 400
    resp = client.put(f'/api/properties/{pid}/status', json={'status': 'RENTED'}, headers=_auth(token))
    assert resp.get_json()['property']['status'] == 'RENTED'


def test_owner_updates_enquiry_status_and_listing_is_never_auto_sold(client):
    owner, _ = register_and_get_token(client, 'own@test.com')
    buyer, _ = register_and_get_token(client, 'buyer@test.com')
    stranger, _ = register_and_get_token(client, 'nosy@test.com')
    pid = client.post('/api/properties', json=_listing('own@test.com'), headers=_auth(owner)).get_json()['property']['id']

    own_enq = client.post('/api/enquiries', json={
        'property_id': pid, 'name': 'Owner', 'email': 'own@test.com', 'phone': '+91 98765 22222',
        'message': 'Testing my own listing',
    }, headers=_auth(owner))
    assert own_enq.status_code == 400

    enq = client.post('/api/enquiries', json={
        'property_id': pid, 'name': 'Buyer', 'email': 'buyer@test.com', 'phone': '+91 98765 33333',
        'message': 'Is this still available?',
    }, headers=_auth(buyer))
    assert enq.status_code == 201
    eid = enq.get_json()['enquiry']['id']

    assert client.put(f'/api/enquiries/{eid}/status', json={'status': 'CONTACTED'}, headers=_auth(stranger)).status_code == 403
    assert client.put(f'/api/enquiries/{eid}/status', json={'status': 'WHATEVER'}, headers=_auth(owner)).status_code == 400
    resp = client.put(f'/api/enquiries/{eid}/status', json={'status': 'CLOSED'}, headers=_auth(owner))
    assert resp.status_code == 200

    mine = client.get('/api/enquiries/my', headers=_auth(buyer)).get_json()['enquiries']
    assert mine[0]['status'] == 'CLOSED'
    assert client.get(f'/api/properties/{pid}').get_json()['property']['status'] == 'APPROVED'


def test_admin_pending_list_and_lifecycle_stats(client, app):
    from app.models.property import Property

    owner, _ = register_and_get_token(client, 'stats@test.com')
    pid = client.post('/api/properties', json=_listing('stats@test.com'), headers=_auth(owner)).get_json()['property']['id']
    rid = client.post('/api/properties', json=_listing('stats@test.com', 'Rent'), headers=_auth(owner)).get_json()['property']['id']
    with app.app_context():
        db.session.get(Property, pid).status = 'PENDING'
        db.session.commit()
    client.put(f'/api/properties/{rid}/status', json={'status': 'RENTED'}, headers=_auth(owner))

    admin = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')
    assert client.get('/api/admin/properties/pending', headers=_auth(owner)).status_code == 403
    pending = client.get('/api/admin/properties/pending', headers=_auth(admin)).get_json()['properties']
    assert [p['id'] for p in pending] == [pid]

    stats = client.get('/api/admin/dashboard', headers=_auth(admin)).get_json()['stats']
    assert stats['pending_properties'] == 1
    assert stats['rented_properties'] == 1
    assert stats['sold_properties'] == 0


def test_schema_guard_adds_marketplace_columns(app):
    from app.services.schema_guard import ensure_marketplace_columns

    with app.app_context():
        with db.engine.begin() as conn:
            conn.execute(text('ALTER TABLE properties DROP COLUMN property_age'))
            conn.execute(text('ALTER TABLE properties DROP COLUMN is_sample'))

    ensure_marketplace_columns(app, db)
    ensure_marketplace_columns(app, db)

    with app.app_context():
        columns = {c['name'] for c in inspect(db.engine).get_columns('properties')}
    assert {'property_age', 'is_sample'} <= columns


def test_admin_loads_and_removes_sample_listings(client):
    owner, _ = register_and_get_token(client, 'real@test.com')
    real_id = client.post('/api/properties', json=_listing('real@test.com'), headers=_auth(owner)).get_json()['property']['id']
    admin = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')

    assert client.post('/api/admin/sample-listings', headers=_auth(owner)).status_code == 403
    assert client.post('/api/admin/sample-listings', headers=_auth(admin)).get_json()['added'] == 24
    assert client.post('/api/admin/sample-listings', headers=_auth(admin)).get_json()['added'] == 0

    listed = client.get('/api/properties?per_page=50').get_json()
    assert listed['pagination']['total'] == 25
    samples = [p for p in listed['properties'] if p['is_sample']]
    assert len(samples) == 24
    assert {p['city'] for p in samples} == {'Visakhapatnam', 'Hyderabad', 'Vijayawada', 'Bengaluru', 'Chennai', 'Pune'}
    assert all(p['title'].endswith('(Sample)') for p in samples)

    assert client.delete('/api/admin/sample-listings', headers=_auth(admin)).get_json()['removed'] == 24
    remaining = client.get('/api/properties').get_json()['properties']
    assert [p['id'] for p in remaining] == [real_id]
