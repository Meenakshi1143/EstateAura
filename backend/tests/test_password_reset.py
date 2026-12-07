import base64
import json
from datetime import datetime, timedelta, timezone
from hashlib import sha256
from urllib.parse import parse_qs, urlparse

import pytest

from app.models import db
from app.models.user import User
from app.services.email_service import EmailDeliveryError, send_password_reset_email
from tests.conftest import register_and_get_token


def _configure_mail(monkeypatch, sender):
    monkeypatch.setattr('app.routes.auth_routes.is_password_reset_email_configured', lambda: True)
    monkeypatch.setattr('app.routes.auth_routes.send_password_reset_email', sender)


def _request_reset(client, email):
    response = client.post('/api/auth/forgot-password', json={'email': email})
    assert response.status_code == 202
    return response


def _token_from_url(reset_url):
    return parse_qs(urlparse(reset_url).fragment)['token'][0]


def test_forgot_password_response_does_not_reveal_account_existence(client, monkeypatch):
    sent = []
    _configure_mail(monkeypatch, lambda email, url: sent.append((email, url)))
    _, user = register_and_get_token(client, 'reset-existing@test.com', password='OldPassword123')

    known = _request_reset(client, user['email'])
    unknown = _request_reset(client, 'no-account@test.com')

    assert known.status_code == unknown.status_code
    assert known.get_json() == unknown.get_json()
    assert len(sent) == 1
    assert sent[0][0] == user['email']


def test_valid_reset_hashes_password_consumes_token_and_allows_new_password_login(client, app, monkeypatch):
    sent = []
    _configure_mail(monkeypatch, lambda email, url: sent.append((email, url)))
    _, user_data = register_and_get_token(client, 'reset-valid@test.com', password='OldPassword123')
    _request_reset(client, user_data['email'])
    token = _token_from_url(sent[0][1])
    raw_hash = sha256(token.encode('utf-8')).hexdigest()

    with app.app_context():
        user = User.query.filter_by(email=user_data['email']).one()
        assert user.password_reset_token_hash == raw_hash
        assert user.password_reset_token_hash != token
        assert user.password_reset_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)

    response = client.post('/api/auth/reset-password', json={
        'token': token,
        'password': 'NewPassword456',
        'confirm_password': 'NewPassword456',
    })
    assert response.status_code == 200

    with app.app_context():
        user = User.query.filter_by(email=user_data['email']).one()
        assert user.check_password('NewPassword456')
        assert user.password_hash != 'NewPassword456'
        assert user.password_reset_token_hash is None
        assert user.password_reset_expires_at is None

    assert client.post('/api/auth/login', json={
        'email': user_data['email'], 'password': 'NewPassword456'
    }).status_code == 200
    assert client.post('/api/auth/login', json={
        'email': user_data['email'], 'password': 'OldPassword123'
    }).status_code == 401

    reused = client.post('/api/auth/reset-password', json={
        'token': token,
        'password': 'AnotherPassword789',
        'confirm_password': 'AnotherPassword789',
    })
    assert reused.status_code == 400


def test_expired_and_invalid_tokens_are_rejected(client, app, monkeypatch):
    sent = []
    _configure_mail(monkeypatch, lambda email, url: sent.append((email, url)))
    _, user_data = register_and_get_token(client, 'reset-expired@test.com', password='OldPassword123')
    _request_reset(client, user_data['email'])
    token = _token_from_url(sent[0][1])
    with app.app_context():
        user = User.query.filter_by(email=user_data['email']).one()
        user.password_reset_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(seconds=1)
        db.session.commit()

    expired = client.post('/api/auth/reset-password', json={
        'token': token,
        'password': 'NewPassword456',
        'confirm_password': 'NewPassword456',
    })
    invalid = client.post('/api/auth/reset-password', json={
        'token': 'x' * 43,
        'password': 'NewPassword456',
        'confirm_password': 'NewPassword456',
    })
    assert expired.status_code == 400
    assert invalid.status_code == 400
    assert expired.get_json()['message'] == invalid.get_json()['message']
    assert client.post('/api/auth/login', json={
        'email': user_data['email'], 'password': 'OldPassword123'
    }).status_code == 200


def test_password_confirmation_is_validated_server_side(client, monkeypatch):
    sent = []
    _configure_mail(monkeypatch, lambda email, url: sent.append((email, url)))
    _, user_data = register_and_get_token(client, 'reset-mismatch@test.com')
    _request_reset(client, user_data['email'])
    token = _token_from_url(sent[0][1])
    response = client.post('/api/auth/reset-password', json={
        'token': token,
        'password': 'NewPassword456',
        'confirm_password': 'DifferentPassword789',
    })
    assert response.status_code == 400
    assert 'Passwords do not match.' in str(response.get_json())


def test_missing_mail_configuration_returns_same_safe_response_for_all_addresses(client, monkeypatch):
    monkeypatch.setattr('app.routes.auth_routes.is_password_reset_email_configured', lambda: False)
    known = client.post('/api/auth/forgot-password', json={'email': 'admin@estateaura.test'})
    unknown = client.post('/api/auth/forgot-password', json={'email': 'nobody@test.com'})
    assert known.status_code == 503
    assert known.status_code == unknown.status_code
    assert known.get_json() == unknown.get_json()


def test_email_api_failure_clears_token_without_exposing_account_status(client, app, monkeypatch, caplog):
    def fail_sending(_email, _url):
        raise OSError('private-mailjet-key-and-reset-token')

    _configure_mail(monkeypatch, fail_sending)
    _, user_data = register_and_get_token(client, 'reset-mailfail@test.com')
    response = _request_reset(client, user_data['email'])
    unknown = _request_reset(client, 'no-reset-account@test.com')
    assert response.status_code == unknown.status_code == 202
    assert response.get_json() == unknown.get_json()
    assert 'private-mailjet-key-and-reset-token' not in str(response.get_json())
    assert 'private-mailjet-key-and-reset-token' not in caplog.text
    with app.app_context():
        user = User.query.filter_by(email=user_data['email']).one()
        assert user.password_reset_token_hash is None
        assert user.password_reset_expires_at is None


def test_mailjet_service_sends_v31_basic_auth_payload_over_verified_https(app, monkeypatch):
    captured = {}

    class FakeResponse:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def read(self, _limit):
            return json.dumps({
                'Messages': [{
                    'Status': 'success',
                    'To': [{'Email': 'member@example.test', 'MessageUUID': 'fake-message-id'}],
                }],
            }).encode('utf-8')

    class FakeOpener:
        def open(self, request, timeout):
            captured['url'] = request.full_url
            captured['headers'] = dict(request.header_items())
            captured['payload'] = request.data
            captured['timeout'] = timeout
            return FakeResponse()

    def fake_build_opener(*handlers):
        captured['handlers'] = handlers
        return FakeOpener()

    monkeypatch.setattr('app.services.email_service.build_opener', fake_build_opener)
    with app.app_context():
        app.config.update({
            'APP_ENV': 'development',
            'MAILJET_API_KEY': 'test-mailjet-api-key',
            'MAILJET_SECRET_KEY': 'test-mailjet-secret-key',
            'EMAIL_FROM': 'no-reply@example.test',
            'EMAIL_FROM_NAME': 'EstateAura Test',
            'EMAIL_API_TIMEOUT_SECONDS': 7,
            'FRONTEND_URL': 'http://localhost:5173',
            'PASSWORD_RESET_TOKEN_TTL_MINUTES': 30,
        })
        send_password_reset_email('member@example.test', 'http://localhost:5173/reset-password#token=test-token')

    assert captured['url'] == 'https://api.mailjet.com/v3.1/send'
    scheme, encoded_auth = captured['headers']['Authorization'].split(' ', 1)
    assert scheme == 'Basic'
    assert base64.b64decode(encoded_auth).decode('utf-8') == 'test-mailjet-api-key:test-mailjet-secret-key'
    assert captured['timeout'] == 7
    https_handler = next(handler for handler in captured['handlers'] if hasattr(handler, '_context'))
    assert https_handler._context.check_hostname is True
    assert any(getattr(handler, '__name__', '') == '_NoRedirectHandler' for handler in captured['handlers'])
    payload = json.loads(captured['payload'])
    assert list(payload) == ['Messages']
    message = payload['Messages'][0]
    assert message['From'] == {'Email': 'no-reply@example.test', 'Name': 'EstateAura Test'}
    assert message['To'] == [{'Email': 'member@example.test'}]
    assert message['Subject'] == 'Reset your EstateAura password'
    assert 'reset-password#token=test-token' in message['TextPart']
    assert 'href="http://localhost:5173/reset-password#token=test-token"' in message['HTMLPart']


def test_mailjet_configuration_requires_both_credentials_and_sender_values(app):
    with app.app_context():
        app.config.update({
            'APP_ENV': 'production',
            'MAILJET_API_KEY': 'test-mailjet-api-key',
            'MAILJET_SECRET_KEY': 'test-mailjet-secret-key',
            'EMAIL_FROM': 'no-reply@example.test',
            'EMAIL_FROM_NAME': 'EstateAura',
            'EMAIL_API_TIMEOUT_SECONDS': 8,
            'FRONTEND_URL': 'https://estateaura.example',
        })
        from app.services.email_service import is_password_reset_email_configured
        assert is_password_reset_email_configured()
        app.config['MAILJET_SECRET_KEY'] = ''
        assert not is_password_reset_email_configured()


def test_mailjet_response_must_confirm_success_for_requested_recipient(app, monkeypatch):
    class FakeResponse:
        status = 200

        def __enter__(self):
            return self

        def __exit__(self, *_args):
            return False

        def read(self, _limit):
            return b'{"Messages":[{"Status":"error","To":[]}]}'

    class FakeOpener:
        def open(self, _request, timeout):
            assert timeout == 8
            return FakeResponse()

    monkeypatch.setattr('app.services.email_service.build_opener', lambda *_handlers: FakeOpener())
    with app.app_context():
        app.config.update({
            'APP_ENV': 'development',
            'MAILJET_API_KEY': 'test-key',
            'MAILJET_SECRET_KEY': 'test-secret',
            'EMAIL_FROM': 'no-reply@example.test',
            'EMAIL_FROM_NAME': 'EstateAura',
            'EMAIL_API_TIMEOUT_SECONDS': 8,
            'FRONTEND_URL': 'http://localhost:5173',
            'PASSWORD_RESET_TOKEN_TTL_MINUTES': 30,
        })
        with pytest.raises(EmailDeliveryError, match='Mailjet did not accept the message'):
            send_password_reset_email('member@example.test', 'http://localhost:5173/reset-password#token=fake')


def test_forgot_password_is_rate_limited_by_ip_and_submitted_account(client, app, monkeypatch):
    sent = []
    _configure_mail(monkeypatch, lambda email, url: sent.append((email, url)))
    app.config['PASSWORD_RESET_IP_MAX_REQUESTS'] = 20
    app.config['PASSWORD_RESET_ACCOUNT_MAX_REQUESTS'] = 2

    first = client.post('/api/auth/forgot-password', json={'email': 'rate-account@test.com'})
    second = client.post('/api/auth/forgot-password', json={'email': 'rate-account@test.com'})
    third = client.post('/api/auth/forgot-password', json={'email': 'rate-account@test.com'})
    assert first.status_code == second.status_code == 202
    assert third.status_code == 429

    # The same submitted address bucket applies whether an account exists or not.
    unknown_1 = client.post('/api/auth/forgot-password', json={'email': 'unknown-rate@test.com'})
    unknown_2 = client.post('/api/auth/forgot-password', json={'email': 'unknown-rate@test.com'})
    unknown_3 = client.post('/api/auth/forgot-password', json={'email': 'unknown-rate@test.com'})
    assert unknown_1.status_code == unknown_2.status_code == 202
    assert unknown_3.status_code == 429


def test_forgot_password_is_rate_limited_by_client_ip(client, app, monkeypatch):
    sent = []
    _configure_mail(monkeypatch, lambda email, url: sent.append((email, url)))
    app.config['PASSWORD_RESET_IP_MAX_REQUESTS'] = 2
    app.config['PASSWORD_RESET_ACCOUNT_MAX_REQUESTS'] = 10

    def request(email):
        return client.post(
            '/api/auth/forgot-password',
            json={'email': email},
            environ_base={'REMOTE_ADDR': '203.0.113.42'},
        )

    assert request('ip-limit-one@test.com').status_code == 202
    assert request('ip-limit-two@test.com').status_code == 202
    limited = request('ip-limit-three@test.com')
    assert limited.status_code == 429
    assert limited.get_json()['message'] == 'Too many reset requests. Please try again later.'
