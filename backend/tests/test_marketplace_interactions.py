from tests.conftest import login_and_get_token, register_and_get_token
from tests.test_properties_and_permissions import _create_sample_property


def test_favourites_enquiries_contact_and_admin_dashboard(client):
    agent_token, _ = register_and_get_token(client, 'seller@test.com', role='AGENT', full_name='Seller Agent')
    buyer_token, _ = register_and_get_token(client, 'buyer@test.com', role='USER', full_name='Buyer User')
    admin_token = login_and_get_token(client, 'admin@estateaura.test', 'Admin@123')

    prop_id = _create_sample_property(client, agent_token, title='Bengaluru Luxury Home', city='Bengaluru').get_json()['property']['id']
    client.put(f'/api/admin/properties/{prop_id}/approve', headers={'Authorization': f'Bearer {admin_token}'})

    # Favourites flow
    add_fav = client.post(f'/api/favourites/{prop_id}', headers={'Authorization': f'Bearer {buyer_token}'})
    assert add_fav.status_code == 201

    list_fav = client.get('/api/favourites', headers={'Authorization': f'Bearer {buyer_token}'})
    assert list_fav.status_code == 200
    assert len(list_fav.get_json()['favourites']) == 1

    del_fav = client.delete(f'/api/favourites/{prop_id}', headers={'Authorization': f'Bearer {buyer_token}'})
    assert del_fav.status_code == 200
    assert len(client.get('/api/favourites', headers={'Authorization': f'Bearer {buyer_token}'}).get_json()['favourites']) == 0

    # Enquiries flow
    enq_resp = client.post(
        '/api/enquiries',
        headers={'Authorization': f'Bearer {buyer_token}'},
        json={
            'property_id': prop_id,
            'name': 'Buyer User',
            'email': 'buyer@test.com',
            'phone': '+91 98765 99999',
            'message': 'Interested in visiting this Saturday morning.',
        },
    )
    assert enq_resp.status_code == 201

    my_enq = client.get('/api/enquiries/my-enquiries', headers={'Authorization': f'Bearer {buyer_token}'})
    assert len(my_enq.get_json()['enquiries']) == 1

    rec_enq = client.get('/api/enquiries/received', headers={'Authorization': f'Bearer {agent_token}'})
    assert len(rec_enq.get_json()['enquiries']) == 1
    assert rec_enq.get_json()['enquiries'][0]['property_title'] == 'Bengaluru Luxury Home'

    # Contact message flow
    contact_resp = client.post(
        '/api/contact',
        json={
            'name': 'Visitor',
            'email': 'visitor@test.com',
            'phone': '+91 90000 12345',
            'subject': 'Commercial Advisory',
            'message': 'Please share office leasing options in Hyderabad.',
        },
    )
    assert contact_resp.status_code == 201

    # Admin dashboard stats
    dash = client.get('/api/admin/dashboard', headers={'Authorization': f'Bearer {admin_token}'})
    assert dash.status_code == 200
    stats = dash.get_json()['stats']
    assert stats['total_users'] == 1
    assert stats['total_agents'] == 1
    assert stats['approved_properties'] == 1
    assert stats['total_enquiries'] == 1
    assert stats['total_contact_messages'] == 1
