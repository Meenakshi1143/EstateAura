"""Add nullable password reset token storage to users.

Revision ID: 20261203_02
Revises:
Create Date: 2026-12-03
"""
from alembic import op
import sqlalchemy as sa


revision = '20261203_02'
down_revision = None
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('users', sa.Column('password_reset_token_hash', sa.String(length=64), nullable=True))
    op.add_column('users', sa.Column('password_reset_expires_at', sa.DateTime(), nullable=True))
    op.create_index(
        'uq_users_password_reset_token_hash',
        'users',
        ['password_reset_token_hash'],
        unique=True,
    )


def downgrade():
    op.drop_index('uq_users_password_reset_token_hash', table_name='users')
    op.drop_column('users', 'password_reset_expires_at')
    op.drop_column('users', 'password_reset_token_hash')
