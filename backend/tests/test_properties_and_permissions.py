import io
import json
from tests.conftest import login_and_get_token, register_and_get_token


def _create_sample_property(client, token, title='Skyline Villa', city='Hyderabad', price=25000000, listing_type='Buy', property_type='Villa', with_images=False):
    if with_images:
        data = {
            'title': title,
            'property_type': property_type,
            'listing_type': listing_type,
            'price': str(price),
            'city': city,
            'locality': 'Jubilee Hills',
            'address': 'Road 45, Jubilee Hills',
            'bedrooms': '4',
            'bathrooms': '4',
            'area_sqft': '3500',
            'furnishing': 'Furnished',
            'description': 'Luxury modern property with landscaped lawn and private pool.',
            'owner_name': 'Owner One',
            'owner_phone': '+91 98765 11111',
            'owner_email': 'owner@test.com',
            'amenities': json.dumps(['Swimming Pool', '24x7 Security']),
            'images': [
                (io.BytesIO(b'fake-jpeg-bytes-1'), 'front.jpg'),
                (io.BytesIO(b'fake-png-bytes-2'), 'living.png'),
            ],
        }
        return client.post(
            '/api/properties',
            headers={'Authorization': f'Bearer {token}'},
            data=data,
            content_type='multipart/form-data',
        )

    return client.post(
        '/api/properties',
        headers={'Authorization': f'Bearer {token}'},
        json={
            'title': title,
            'property_type': property_type,
            'listing_type': listing_type,
            'price': price,
            'city': city,
            'locality': 'Jubilee Hills',
            'address': 'Road 45, Jubilee Hills',
            'bedrooms': 4,
            'bathrooms': 4,
            'area_sqft': 3500,
            'furnishing': 'Furnished',
            'description': 'Luxury modern property with landscaped lawn and private pool.',
            'owner_name': 'Owner One',
            'owner_phone': '+91 98765 11111',
            'owner_email': 'owner@test.com',
            'amenities': ['Swimming Pool', '24x7 Security'],
        },
    )


def test_property_creation_multiple_images_pending_and_admin_approval(client):
    owner_token, _ = register_and_get_token(client, 'owner@test.com', role='USER')
    admin_token = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')

    resp = _create_sample_property(client, owner_token, title='Sea Breeze Villa', with_images=True)
    assert resp.status_code == 201
    prop = resp.get_json()['property']
    assert prop['status'] == 'PENDING'
    assert len(prop['images']) == 2
    assert 'Swimming Pool' in prop['amenities']
    prop_id = prop['id']

    # Public listings must NOT show PENDING properties
    pub_resp = client.get('/api/properties')
    assert pub_resp.status_code == 200
    assert pub_resp.get_json()['pagination']['total'] == 0

    # Public detail must hide PENDING property from anonymous viewers
    det_anon = client.get(f'/api/properties/{prop_id}')
    assert det_anon.status_code == 404

    # Non-admin cannot approve
    forbid = client.put(
        f'/api/admin/properties/{prop_id}/approve',
        headers={'Authorization': f'Bearer {owner_token}'},
    )
    assert forbid.status_code == 403

    # Admin approves
    app_resp = client.put(
        f'/api/admin/properties/{prop_id}/approve',
        headers={'Authorization': f'Bearer {admin_token}'},
    )
    assert app_resp.status_code == 200
    assert app_resp.get_json()['property']['status'] == 'APPROVED'

    # Now appears in public listings
    pub_after = client.get('/api/properties')
    assert pub_after.get_json()['pagination']['total'] == 1


def test_ownership_enforcement_and_admin_override(client):
    owner_token, _ = register_and_get_token(client, 'owner1@test.com', role='USER')
    other_token, _ = register_and_get_token(client, 'other@test.com', role='AGENT')
    admin_token = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')

    create_resp = _create_sample_property(client, owner_token, title='Owner Estate')
    prop_id = create_resp.get_json()['property']['id']

    # Other user cannot edit or delete
    edit_other = client.put(
        f'/api/properties/{prop_id}',
        headers={'Authorization': f'Bearer {other_token}'},
        json={
            'title': 'Hacked Title',
            'property_type': 'Villa',
            'listing_type': 'Buy',
            'price': 10000000,
            'city': 'Hyderabad',
            'locality': 'Banjara Hills',
            'address': 'Road 12, Banjara Hills',
            'bedrooms': 3,
            'bathrooms': 3,
            'area_sqft': 2500,
            'furnishing': 'Furnished',
            'description': 'Attempted unauthorized edit.',
            'owner_name': 'Hacker',
            'owner_phone': '+91 98765 00000',
            'owner_email': 'hacker@test.com',
        },
    )
    assert edit_other.status_code == 403

    del_other = client.delete(
        f'/api/properties/{prop_id}',
        headers={'Authorization': f'Bearer {other_token}'},
    )
    assert del_other.status_code == 403

    # Owner can edit
    edit_owner = client.put(
        f'/api/properties/{prop_id}',
        headers={'Authorization': f'Bearer {owner_token}'},
        json={
            'title': 'Updated Owner Estate',
            'property_type': 'Villa',
            'listing_type': 'Buy',
            'price': 31000000,
            'city': 'Hyderabad',
            'locality': 'Jubilee Hills',
            'address': 'Road 45, Jubilee Hills',
            'bedrooms': 4,
            'bathrooms': 4,
            'area_sqft': 3600,
            'furnishing': 'Furnished',
            'description': 'Updated architectural villa description.',
            'owner_name': 'Owner One',
            'owner_phone': '+91 98765 11111',
            'owner_email': 'owner1@test.com',
        },
    )
    assert edit_owner.status_code == 200
    assert edit_owner.get_json()['property']['title'] == 'Updated Owner Estate'

    # Admin can delete any property
    del_admin = client.delete(
        f'/api/properties/{prop_id}',
        headers={'Authorization': f'Bearer {admin_token}'},
    )
    assert del_admin.status_code == 200


def test_search_filter_sort_and_pagination(client):
    agent_token, _ = register_and_get_token(client, 'agentfilter@test.com', role='AGENT')
    admin_token = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')

    p1 = _create_sample_property(client, agent_token, title='Vizag Beach Villa', city='Visakhapatnam', price=50000000, listing_type='Buy', property_type='Villa').get_json()['property']['id']
    p2 = _create_sample_property(client, agent_token, title='Chennai Lease Apt', city='Chennai', price=90000, listing_type='Rent', property_type='Apartment').get_json()['property']['id']
    p3 = _create_sample_property(client, agent_token, title='Mumbai Commercial Hub', city='Mumbai', price=120000000, listing_type='Buy', property_type='Commercial').get_json()['property']['id']

    for pid in (p1, p2, p3):
        client.put(f'/api/admin/properties/{pid}/approve', headers={'Authorization': f'Bearer {admin_token}'})

    # Filter by city
    res_city = client.get('/api/properties?city=Visakhapatnam').get_json()
    assert res_city['pagination']['total'] == 1
    assert res_city['properties'][0]['title'] == 'Vizag Beach Villa'

    # Filter by listing_type=Rent
    res_rent = client.get('/api/properties?listing_type=Rent').get_json()
    assert res_rent['pagination']['total'] == 1
    assert res_rent['properties'][0]['city'] == 'Chennai'

    # Sort price_desc & pagination
    res_sorted = client.get('/api/properties?sort=price_desc&per_page=2&page=1').get_json()
    assert len(res_sorted['properties']) == 2
    assert res_sorted['properties'][0]['price'] == 120000000
    assert res_sorted['pagination']['pages'] == 2
