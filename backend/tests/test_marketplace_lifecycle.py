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


def _publish(client, token, email, listing_type='Buy', **extra):
    """Create a listing and have the admin approve it."""
    resp = client.post('/api/properties', json=_listing(email, listing_type, **extra), headers=_auth(token))
    assert resp.status_code == 201
    pid = resp.get_json()['property']['id']
    admin = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')
    assert client.put(f'/api/admin/properties/{pid}/approve', headers=_auth(admin)).status_code == 200
    return pid


def test_property_age_is_saved_and_validated(client):
    token, _ = register_and_get_token(client, 'age@test.com')
    resp = client.post('/api/properties', json=_listing('age@test.com', property_age='1-5 years'), headers=_auth(token))
    assert resp.status_code == 201
    assert resp.get_json()['property']['property_age'] == '1-5 years'
    assert resp.get_json()['property']['status'] == 'PENDING'

    bad = client.post('/api/properties', json=_listing('age@test.com', property_age='ancient'), headers=_auth(token))
    assert bad.status_code == 400


def test_owner_marks_sold_and_listing_leaves_search_but_keeps_page(client):
    token, _ = register_and_get_token(client, 'seller@test.com')
    other, _ = register_and_get_token(client, 'stranger@test.com')
    pid = _publish(client, token, 'seller@test.com')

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
    pid = _publish(client, token, 'landlord@test.com', 'Rent')
    assert client.put(f'/api/properties/{pid}/status', json={'status': 'SOLD'}, headers=_auth(token)).status_code == 400
    resp = client.put(f'/api/properties/{pid}/status', json={'status': 'RENTED'}, headers=_auth(token))
    assert resp.get_json()['property']['status'] == 'RENTED'


def test_owner_updates_enquiry_status_and_listing_is_never_auto_sold(client):
    owner, _ = register_and_get_token(client, 'own@test.com')
    buyer, _ = register_and_get_token(client, 'buyer@test.com')
    stranger, _ = register_and_get_token(client, 'nosy@test.com')
    pid = _publish(client, owner, 'own@test.com')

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
    rid = _publish(client, owner, 'stats@test.com', 'Rent')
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
            conn.execute(text('ALTER TABLE properties DROP COLUMN approved_at'))
            conn.execute(text('DROP TABLE notifications'))

    ensure_marketplace_columns(app, db)
    ensure_marketplace_columns(app, db)

    with app.app_context():
        inspector = inspect(db.engine)
        columns = {c['name'] for c in inspector.get_columns('properties')}
        tables = set(inspector.get_table_names())
    assert {'property_age', 'is_sample', 'approved_by', 'approved_at'} <= columns
    assert 'notifications' in tables


def test_admin_loads_and_removes_sample_listings(client):
    owner, _ = register_and_get_token(client, 'real@test.com')
    real_id = _publish(client, owner, 'real@test.com')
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


def test_reject_notifies_owner_who_fixes_and_resubmits(client):
    owner, _ = register_and_get_token(client, 'fixer@test.com')
    other, _ = register_and_get_token(client, 'bystander@test.com')
    admin = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')
    pid = client.post('/api/properties', json=_listing('fixer@test.com'), headers=_auth(owner)).get_json()['property']['id']

    resp = client.put(f'/api/admin/properties/{pid}/reject', json={'reason': 'Photos are blurry.'}, headers=_auth(admin))
    assert resp.status_code == 200

    mine = client.get('/api/properties/my', headers=_auth(owner)).get_json()['properties'][0]
    assert mine['status'] == 'REJECTED'
    assert mine['rejection_reason'] == 'Photos are blurry.'

    notes = client.get('/api/notifications', headers=_auth(owner)).get_json()
    assert notes['unread_count'] == 1
    assert notes['notifications'][0]['message'] == (
        'Your property submission was rejected. Please review the rejection reason and update your listing.'
    )
    assert client.get('/api/notifications', headers=_auth(other)).get_json()['unread_count'] == 0

    # Owner fixes it: back to the admin queue
    edit = client.put(f'/api/properties/{pid}', json=_listing('fixer@test.com', description='Sharper photos added, same lovely flat.'), headers=_auth(owner))
    assert edit.status_code == 200
    assert edit.get_json()['property']['status'] == 'PENDING'
    assert edit.get_json()['property']['rejection_reason'] is None
    pending = client.get('/api/admin/properties/pending', headers=_auth(admin)).get_json()['properties']
    assert [p['id'] for p in pending] == [pid]

    client.put(f'/api/admin/properties/{pid}/approve', headers=_auth(admin))
    notes = client.get('/api/notifications', headers=_auth(owner)).get_json()
    assert notes['unread_count'] == 2
    assert notes['notifications'][0]['message'] == (
        'Your property has been approved! Your listing is now visible to all users on EstateAura.'
    )


def test_notifications_read_and_read_all_are_per_user(client):
    owner, _ = register_and_get_token(client, 'reader@test.com')
    buyer, _ = register_and_get_token(client, 'asker@test.com')
    pid = _publish(client, owner, 'reader@test.com')  # approval notification
    client.post('/api/enquiries', json={
        'property_id': pid, 'name': 'Asker', 'email': 'asker@test.com', 'phone': '+91 98765 44444',
        'message': 'Can I visit on Sunday?',
    }, headers=_auth(buyer))  # enquiry notification

    data = client.get('/api/notifications', headers=_auth(owner)).get_json()
    assert data['unread_count'] == 2
    assert client.get('/api/notifications/unread-count', headers=_auth(owner)).get_json()['unread_count'] == 2
    first = data['notifications'][0]['id']

    # someone else cannot mark it
    assert client.put(f'/api/notifications/{first}/read', headers=_auth(buyer)).status_code == 404
    assert client.put(f'/api/notifications/{first}/read', headers=_auth(owner)).get_json()['unread_count'] == 1
    assert client.put('/api/notifications/read-all', headers=_auth(owner)).status_code == 200
    assert client.get('/api/notifications/unread-count', headers=_auth(owner)).get_json()['unread_count'] == 0
    assert client.get('/api/notifications').status_code == 401


def test_admin_listing_is_live_at_once(client):
    admin = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')
    resp = client.post('/api/properties', json=_listing('admin@estateaura.test'), headers=_auth(admin))
    assert resp.get_json()['property']['status'] == 'APPROVED'
