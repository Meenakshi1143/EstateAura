"""Add columns that newer code expects to an older live database.

The production database was created before the password reset feature, and the
host has no step that runs migrations. This check runs once at start-up and only
adds what is missing, so it is safe to run on every boot.
"""

from sqlalchemy import inspect, text

PASSWORD_RESET_INDEX = 'uq_users_password_reset_token_hash'


def ensure_password_reset_columns(app, db) -> None:
    with app.app_context():
        try:
            inspector = inspect(db.engine)
            if 'users' not in inspector.get_table_names():
                return
            columns = {col['name'] for col in inspector.get_columns('users')}
            statements = []
            if 'password_reset_token_hash' not in columns:
                statements.append('ALTER TABLE users ADD COLUMN password_reset_token_hash VARCHAR(64) NULL')
            if 'password_reset_expires_at' not in columns:
                statements.append('ALTER TABLE users ADD COLUMN password_reset_expires_at DATETIME NULL')
            indexes = {idx['name'] for idx in inspector.get_indexes('users')}
            if PASSWORD_RESET_INDEX not in indexes:
                statements.append(
                    f'CREATE UNIQUE INDEX {PASSWORD_RESET_INDEX} ON users (password_reset_token_hash)'
                )
            if not statements:
                return
            with db.engine.begin() as conn:
                for statement in statements:
                    conn.execute(text(statement))
            app.logger.warning('Database updated for password reset: %s', '; '.join(statements))
        except Exception as exc:  # never block the API from starting
            app.logger.error('Could not verify password reset columns: %s', exc)
