from app.models import db
from app.models.interaction import ContactMessage, Enquiry
from tests.conftest import login_and_get_token, register_and_get_token
from tests.test_properties_and_permissions import _create_sample_property


def test_admin_enquiries_are_searchable_paginated_and_status_is_admin_only(client):
    owner_token, _ = register_and_get_token(client, 'enquiry-owner@test.com')
    sender_token, sender = register_and_get_token(client, 'sender@test.com')
    agent_token, _ = register_and_get_token(client, 'agent-enquiry@test.com', role='AGENT')
    admin_token = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')
    prop = _create_sample_property(client, owner_token, title='Harbor View Villa').get_json()['property']
    client.put(f"/api/admin/properties/{prop['id']}/approve", headers={'Authorization': f'Bearer {admin_token}'})
    created = client.post('/api/enquiries', headers={'Authorization': f'Bearer {sender_token}'}, json={
        'property_id': prop['id'], 'name': sender['full_name'], 'email': sender['email'],
        'phone': sender['phone'], 'message': 'Please arrange a property viewing.',
    })
    assert created.status_code == 201
    enquiry_id = created.get_json()['enquiry']['id']

    assert client.get('/api/admin/enquiries').status_code == 401
    assert client.get('/api/admin/enquiries', headers={'Authorization': f'Bearer {agent_token}'}).status_code == 403
    listing = client.get('/api/admin/enquiries?q=Harbor&status=NEW&page=1&per_page=1',
                         headers={'Authorization': f'Bearer {admin_token}'})
    assert listing.status_code == 200
    payload = listing.get_json()
    assert payload['pagination']['total'] == 1
    assert payload['enquiries'][0]['property_title'] == 'Harbor View Villa'
    assert payload['enquiries'][0]['email'] == 'sender@test.com'

    changed = client.put(f'/api/admin/enquiries/{enquiry_id}/status',
                         headers={'Authorization': f'Bearer {admin_token}'}, json={'status': 'CONTACTED'})
    assert changed.status_code == 200
    assert changed.get_json()['enquiry']['status'] == 'CONTACTED'
    bad_status = client.put(f'/api/admin/enquiries/{enquiry_id}/status',
                            headers={'Authorization': f'Bearer {admin_token}'}, json={'status': 'DELETE'})
    assert bad_status.status_code == 400
    assert client.put(f'/api/admin/enquiries/{enquiry_id}/status',
                      headers={'Authorization': f'Bearer {agent_token}'}, json={'status': 'CLOSED'}).status_code == 403


def test_admin_contact_messages_search_filter_and_pagination(client, app):
    admin_token = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')
    with app.app_context():
        db.session.add_all([
            ContactMessage(name=f'Visitor {index}', email=f'visitor{index}@example.com', phone='1234567890',
                           subject='Viewing request' if index == 0 else f'Question {index}',
                           message='Please contact me about a listing.')
            for index in range(12)
        ])
        db.session.commit()

    assert client.get('/api/contact').status_code == 401
    listing = client.get('/api/contact?q=Viewing&per_page=1&page=1',
                         headers={'Authorization': f'Bearer {admin_token}'})
    assert listing.status_code == 200
    payload = listing.get_json()
    assert payload['pagination']['total'] == 1
    assert payload['messages'][0]['subject'] == 'Viewing request'

    all_messages = client.get('/api/contact?per_page=5&page=2',
                              headers={'Authorization': f'Bearer {admin_token}'})
    assert all_messages.get_json()['pagination'] == {'total': 12, 'page': 2, 'per_page': 5, 'pages': 3}
    assert len(all_messages.get_json()['messages']) == 5
