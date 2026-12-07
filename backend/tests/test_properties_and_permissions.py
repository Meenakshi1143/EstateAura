import io
import json
import pytest
from PIL import Image
from werkzeug.datastructures import FileStorage
from app.services.storage_service import CloudinaryStorageError, CloudinaryStorageProvider
from app.services.storage_service import LocalStorageProvider, get_storage_provider
from app.config import _build_engine_options, _build_mysql_uri
from tests.conftest import login_and_get_token, register_and_get_token


def _image_bytes(image_format='JPEG', size=(2, 2), color='red'):
    stream = io.BytesIO()
    Image.new('RGB', size, color).save(stream, format=image_format)
    return stream.getvalue()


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
                (io.BytesIO(_image_bytes('JPEG')), 'front.jpg'),
                (io.BytesIO(_image_bytes('PNG')), 'living.png'),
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


def test_new_listing_waits_for_admin_then_every_user_sees_it(client):
    from tests.conftest import login_and_get_token

    owner_token, _ = register_and_get_token(client, 'owner@test.com', role='USER')
    user_b, _ = register_and_get_token(client, 'userb@test.com', role='USER')
    user_c, _ = register_and_get_token(client, 'userc@test.com', role='USER')
    admin = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')

    resp = _create_sample_property(client, owner_token, title='Sea Breeze Villa', with_images=True)
    assert resp.status_code == 201
    body = resp.get_json()
    assert body['message'] == 'Your property has been submitted successfully and is waiting for admin approval.'
    prop = body['property']
    assert prop['status'] == 'PENDING'
    assert len(prop['images']) == 2
    assert 'Swimming Pool' in prop['amenities']
    prop_id = prop['id']

    # Pending: hidden from search and from other users, visible to the owner
    assert client.get('/api/properties').get_json()['pagination']['total'] == 0
    assert client.get(f'/api/properties/{prop_id}').status_code == 404
    assert client.get(f'/api/properties/{prop_id}', headers={'Authorization': f'Bearer {user_b}'}).status_code == 404
    assert client.get(f'/api/properties/{prop_id}', headers={'Authorization': f'Bearer {owner_token}'}).status_code == 200
    mine = client.get('/api/properties/my', headers={'Authorization': f'Bearer {owner_token}'}).get_json()['properties']
    assert [p['status'] for p in mine] == ['PENDING']

    # Owner cannot approve their own listing, by either route
    assert client.put(f'/api/admin/properties/{prop_id}/approve', headers={'Authorization': f'Bearer {owner_token}'}).status_code == 403
    assert client.put(f'/api/properties/{prop_id}/status', json={'status': 'APPROVED'},
                      headers={'Authorization': f'Bearer {owner_token}'}).status_code == 400

    pending = client.get('/api/admin/properties/pending', headers={'Authorization': f'Bearer {admin}'}).get_json()['properties']
    assert [p['id'] for p in pending] == [prop_id]

    approved = client.put(f'/api/admin/properties/{prop_id}/approve', headers={'Authorization': f'Bearer {admin}'})
    assert approved.status_code == 200
    assert approved.get_json()['property']['approved_at']

    # Now everyone finds it
    for token in (user_b, user_c, None):
        headers = {'Authorization': f'Bearer {token}'} if token else {}
        listed = client.get('/api/properties?search=Sea Breeze', headers=headers).get_json()['properties']
        assert [p['id'] for p in listed] == [prop_id]

    # User B cannot edit or delete User A's listing
    assert client.delete(f'/api/properties/{prop_id}', headers={'Authorization': f'Bearer {user_b}'}).status_code == 403


def test_image_upload_accepts_jpeg_png_webp_and_rejects_invalid_or_oversized(client, app):
    token, _ = register_and_get_token(client, 'images@test.com')
    for image_format, filename in [('JPEG', 'photo.jpg'), ('PNG', 'photo.png'), ('WEBP', 'photo.webp')]:
        response = _create_sample_property(client, token, title=f'Valid {image_format}', with_images=False)
        assert response.status_code == 201
        payload = {
            'title': f'Image {image_format}', 'property_type': 'Villa', 'listing_type': 'Buy',
            'price': '25000000', 'city': 'Hyderabad', 'locality': 'Jubilee Hills',
            'address': 'Road 45', 'bedrooms': '4', 'bathrooms': '4', 'area_sqft': '3500',
            'furnishing': 'Furnished', 'description': 'A valid image test property description.',
            'owner_name': 'Image Owner', 'owner_phone': '+91 98765 11111',
            'owner_email': 'images@test.com', 'amenities': '[]',
            'images': [(io.BytesIO(_image_bytes(image_format)), filename)],
        }
        uploaded = client.post('/api/properties', headers={'Authorization': f'Bearer {token}'},
                               data=payload, content_type='multipart/form-data')
        assert uploaded.status_code == 201, uploaded.get_json()
        image_path = uploaded.get_json()['property']['images'][0]['image_url']
        with app.app_context():
            with Image.open(app.config['UPLOAD_FOLDER'] + image_path.replace('/uploads', '')) as saved:
                assert saved.format == image_format

    invalid = {
        'title': 'Invalid Image', 'property_type': 'Villa', 'listing_type': 'Buy',
        'price': '25000000', 'city': 'Hyderabad', 'locality': 'Jubilee Hills',
        'address': 'Road 45', 'bedrooms': '4', 'bathrooms': '4', 'area_sqft': '3500',
        'furnishing': 'Furnished', 'description': 'A valid image test property description.',
        'owner_name': 'Image Owner', 'owner_phone': '+91 98765 11111',
        'owner_email': 'images@test.com', 'amenities': '[]',
        'images': [(io.BytesIO(b'not an image'), 'fake.jpg')],
    }
    rejected = client.post('/api/properties', headers={'Authorization': f'Bearer {token}'},
                           data=invalid, content_type='multipart/form-data')
    assert rejected.status_code == 400
    assert 'valid supported image' in rejected.get_json()['message']

    oversized = dict(invalid)
    oversized['title'] = 'Oversized Image'
    oversized['images'] = [(io.BytesIO(_image_bytes('JPEG')), 'large.jpg')]
    app.config['MAX_IMAGE_SIZE'] = 8
    too_large = client.post('/api/properties', headers={'Authorization': f'Bearer {token}'},
                            data=oversized, content_type='multipart/form-data')
    assert too_large.status_code == 400
    assert too_large.get_json()['message'].startswith('Each image must be ')


def test_cloudinary_upload_and_delete_failures_return_safe_errors(app, monkeypatch):
    class BrokenCloudinary:
        def upload(self, *_args, **_kwargs):
            raise RuntimeError('private host path and credential details')

        def destroy(self, *_args, **_kwargs):
            raise RuntimeError('private host path and credential details')

    provider = CloudinaryStorageProvider()
    monkeypatch.setattr(provider, '_client', lambda: BrokenCloudinary())
    with app.app_context():
        with pytest.raises(CloudinaryStorageError) as upload_error:
            provider.save_property_image(FileStorage(stream=io.BytesIO(_image_bytes()), filename='safe.jpg'))
        assert str(upload_error.value) == 'The image could not be saved to Cloudinary.'
        assert 'private' not in str(upload_error.value)
        with pytest.raises(CloudinaryStorageError) as delete_error:
            provider.delete_property_image('https://example.test/photo.jpg', 'estateaura/photo')
        assert str(delete_error.value) == 'The image could not be deleted from Cloudinary.'
        assert 'private' not in str(delete_error.value)


def test_cloudinary_provider_upload_and_delete_use_safe_image_and_public_id(app, monkeypatch):
    class CloudinaryDouble:
        def __init__(self):
            self.deleted = []

        def upload(self, image_stream, **options):
            assert image_stream.read().startswith(b'\xff\xd8')
            assert options['resource_type'] == 'image'
            assert options['allowed_formats'] == ['jpeg', 'jpg', 'png', 'webp']
            return {'secure_url': 'https://res.cloudinary.com/demo/image/upload/photo.jpg',
                    'public_id': 'estateaura/properties/example'}

        def destroy(self, public_id, **_options):
            self.deleted.append(public_id)
            return {'result': 'ok'}

    client = CloudinaryDouble()
    provider = CloudinaryStorageProvider()
    monkeypatch.setattr(provider, '_client', lambda: client)
    with app.app_context():
        saved = provider.save_property_image(FileStorage(stream=io.BytesIO(_image_bytes()), filename='house.jpg'))
        assert saved == {
            'file_path': 'https://res.cloudinary.com/demo/image/upload/photo.jpg',
            'storage_provider': 'cloudinary',
            'public_id': 'estateaura/properties/example',
        }
        provider.delete_property_image(saved['file_path'], saved['public_id'])
        assert client.deleted == ['estateaura/properties/example']


def test_local_property_images_remain_deletable_after_cloudinary_is_enabled(client, app):
    token, _ = register_and_get_token(client, 'mixed-storage@test.com')
    created = _create_sample_property(client, token, title='Existing Local Images', with_images=True)
    assert created.status_code == 201
    prop = created.get_json()['property']
    local_file = app.config['UPLOAD_FOLDER'] + prop['images'][0]['image_url'].replace('/uploads', '')
    with app.app_context():
        app.config['STORAGE_BACKEND'] = 'cloudinary'
        assert isinstance(get_storage_provider('local'), LocalStorageProvider)
    removed = client.delete(f"/api/properties/{prop['id']}", headers={'Authorization': f'Bearer {token}'})
    assert removed.status_code == 200
    assert not __import__('pathlib').Path(local_file).exists()


def test_tidb_mysql_url_and_tls_settings_use_pymysql(monkeypatch):
    monkeypatch.setenv('DATABASE_URL', 'mysql://tidb_user:example@tidb.example:4000/estateaura_db')
    assert _build_mysql_uri().startswith('mysql+pymysql://')
    monkeypatch.delenv('DATABASE_URL')
    monkeypatch.setenv('MYSQL_SSL', 'true')
    monkeypatch.setenv('MYSQL_SSL_CA', '/etc/ssl/certs/ca-certificates.crt')
    connect_args = _build_engine_options()['connect_args']
    assert connect_args['ssl_verify_cert'] is True
    assert connect_args['ssl_verify_identity'] is True
    assert connect_args['ssl_ca'] == '/etc/ssl/certs/ca-certificates.crt'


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
