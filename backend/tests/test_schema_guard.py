from sqlalchemy import inspect, text

from app.models import db
from app.services.schema_guard import ensure_password_reset_columns


def test_adds_missing_password_reset_columns_once(app):
    with app.app_context():
        with db.engine.begin() as conn:
            conn.execute(text('DROP INDEX IF EXISTS uq_users_password_reset_token_hash'))
            conn.execute(text('ALTER TABLE users DROP COLUMN password_reset_token_hash'))
            conn.execute(text('ALTER TABLE users DROP COLUMN password_reset_expires_at'))

    ensure_password_reset_columns(app, db)
    ensure_password_reset_columns(app, db)  # second run is a no-op

    with app.app_context():
        inspector = inspect(db.engine)
        columns = {c['name'] for c in inspector.get_columns('users')}
        indexes = {i['name'] for i in inspector.get_indexes('users')}
    assert {'password_reset_token_hash', 'password_reset_expires_at'} <= columns
    assert 'uq_users_password_reset_token_hash' in indexes


def test_publishes_pending_listings_but_keeps_rejected_hidden(app, client):
    from app.models.property import Property
    from app.services.schema_guard import publish_legacy_pending_listings
    from tests.conftest import register_and_get_token

    token, _ = register_and_get_token(client, 'legacy@test.com')
    payload = {
        'title': 'Legacy Pending Villa', 'property_type': 'Villa', 'listing_type': 'Buy',
        'price': 25000000, 'city': 'Hyderabad', 'locality': 'Jubilee Hills', 'address': 'Road 45',
        'bedrooms': 4, 'bathrooms': 4, 'area_sqft': 3500, 'furnishing': 'Furnished',
        'description': 'An older listing that was waiting for approval.',
        'owner_name': 'Owner', 'owner_phone': '+91 98765 11111', 'owner_email': 'legacy@test.com',
        'amenities': [],
    }
    ids = []
    for _ in range(2):
        resp = client.post('/api/properties', json=payload, headers={'Authorization': f'Bearer {token}'})
        assert resp.status_code == 201
        ids.append(resp.get_json()['property']['id'])

    with app.app_context():
        db.session.get(Property, ids[0]).status = 'PENDING'
        db.session.get(Property, ids[1]).status = 'REJECTED'
        db.session.commit()

    publish_legacy_pending_listings(app, db)

    with app.app_context():
        db.session.expire_all()
        assert db.session.get(Property, ids[0]).status == 'APPROVED'
        assert db.session.get(Property, ids[1]).status == 'REJECTED'
