import shutil
import tempfile
from pathlib import Path
import pytest
from app import create_app
from app.config import TestingConfig
from app.models import db
from app.models.user import User


@pytest.fixture
def app():
    upload_tmp = Path(tempfile.mkdtemp(prefix='ea_test_uploads_'))

    class LocalTestConfig(TestingConfig):
        UPLOAD_FOLDER = str(upload_tmp)

    test_app = create_app(LocalTestConfig)

    with test_app.app_context():
        db.create_all()
        # Create one Admin for admin-permission tests
        admin = User(
            full_name='Test Admin',
            email='admin@estateaura.test',
            phone='+91 90000 00000',
            role='ADMIN',
            city='Hyderabad',
        )
        admin.set_password('Admin@123')
        db.session.add(admin)
        db.session.commit()

        yield test_app

        db.session.remove()
        db.drop_all()

    shutil.rmtree(upload_tmp, ignore_errors=True)


@pytest.fixture
def client(app):
    return app.test_client()


def register_and_get_token(client, email, role='USER', password='Password123', full_name='Test User'):
    resp = client.post(
        '/api/auth/register',
        json={
            'full_name': full_name,
            'email': email,
            'phone': '+91 98765 43210',
            'role': role,
            'city': 'Hyderabad',
            'company_name': 'Aura Realty' if role == 'AGENT' else '',
            'password': password,
        },
    )
    assert resp.status_code == 201, resp.get_json()
    data = resp.get_json()
    return data['access_token'], data['user']


def login_and_get_token(client, email, password):
    resp = client.post('/api/auth/login', json={'email': email, 'password': password})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()['access_token']
