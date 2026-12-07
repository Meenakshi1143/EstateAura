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
