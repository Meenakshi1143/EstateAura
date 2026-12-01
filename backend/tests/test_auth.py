from tests.conftest import login_and_get_token, register_and_get_token


def test_register_user_and_agent_success(client):
    token_user, user = register_and_get_token(client, 'buyer@test.com', role='USER')
    assert token_user
    assert user['role'] == 'USER'

    token_agent, agent = register_and_get_token(client, 'agent@test.com', role='AGENT')
    assert token_agent
    assert agent['role'] == 'AGENT'


def test_register_as_admin_is_blocked(client):
    resp = client.post(
        '/api/auth/register',
        json={
            'full_name': 'Rogue Admin',
            'email': 'rogue@test.com',
            'phone': '+91 98765 43210',
            'role': 'ADMIN',
            'password': 'Password123',
        },
    )
    assert resp.status_code == 403


def test_login_profile_update_and_refresh(client):
    register_and_get_token(client, 'member@test.com', role='USER', password='Secret123')
    login_resp = client.post(
        '/api/auth/login',
        json={'email': 'member@test.com', 'password': 'Secret123'},
    )
    assert login_resp.status_code == 200
    body = login_resp.get_json()
    access = body['access_token']
    refresh = body['refresh_token']

    # Profile GET
    prof = client.get('/api/auth/profile', headers={'Authorization': f'Bearer {access}'})
    assert prof.status_code == 200
    assert prof.get_json()['user']['email'] == 'member@test.com'

    # Profile PUT
    upd = client.put(
        '/api/auth/profile',
        headers={'Authorization': f'Bearer {access}'},
        json={'full_name': 'Updated Name', 'city': 'Visakhapatnam'},
    )
    assert upd.status_code == 200
    assert upd.get_json()['user']['full_name'] == 'Updated Name'
    assert upd.get_json()['user']['city'] == 'Visakhapatnam'

    # Refresh token
    ref = client.post('/api/auth/refresh', headers={'Authorization': f'Bearer {refresh}'})
    assert ref.status_code == 200
    assert ref.get_json()['access_token']


def test_unauthenticated_profile_returns_401(client):
    resp = client.get('/api/auth/profile')
    assert resp.status_code == 401
