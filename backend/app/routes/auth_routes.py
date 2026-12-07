import hashlib
import logging
import secrets
from datetime import datetime, timedelta, timezone
from time import monotonic, sleep

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    jwt_required,
)
from marshmallow import ValidationError
from app.models import db
from app.models.user import User
from app.schemas.validation import (
    ForgotPasswordSchema,
    LoginSchema,
    ProfileUpdateSchema,
    RegisterSchema,
    ResetPasswordSchema,
)
from app.services.email_service import is_password_reset_email_configured, send_password_reset_email
from app.utils.auth_helpers import get_current_user

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')
logger = logging.getLogger(__name__)
RESET_LINK_MESSAGE = 'If an account exists for that email, password reset instructions will be sent.'
INVALID_RESET_MESSAGE = 'This password reset link is invalid or has expired. Request a new link and try again.'


@auth_bp.route('/register', methods=['POST'])
def register():
    payload = request.get_json(silent=True) or {}
    if payload.get('role') == 'ADMIN':
        return jsonify({'message': 'Public registration as ADMIN is forbidden.'}), 403

    try:
        data = RegisterSchema().load(payload)
    except ValidationError as err:
        return jsonify({'message': 'Validation error.', 'errors': err.messages}), 400

    email = data['email'].strip().lower()
    if User.query.filter_by(email=email).first():
        return jsonify({'message': 'An account with this email already exists.'}), 409

    user = User(
        full_name=data['full_name'].strip(),
        email=email,
        phone=data['phone'].strip(),
        role=data['role'],
        city=(data.get('city') or '').strip(),
        company_name=(data.get('company_name') or '').strip() if data['role'] == 'AGENT' else '',
    )
    user.set_password(data['password'])

    db.session.add(user)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))

    return jsonify({
        'message': 'Registration successful.',
        'user': user.to_dict(),
        'access_token': access_token,
        'refresh_token': refresh_token,
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    payload = request.get_json(silent=True) or {}
    try:
        data = LoginSchema().load(payload)
    except ValidationError as err:
        return jsonify({'message': 'Validation error.', 'errors': err.messages}), 400

    email = data['email'].strip().lower()
    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(data['password']):
        return jsonify({'message': 'Invalid email or password.'}), 401

    access_token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))

    return jsonify({
        'message': 'Login successful.',
        'user': user.to_dict(),
        'access_token': access_token,
        'refresh_token': refresh_token,
    }), 200


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    payload = request.get_json(silent=True) or {}
    try:
        data = ForgotPasswordSchema().load(payload)
    except ValidationError as err:
        return jsonify({'message': 'Enter a valid email address.', 'errors': err.messages}), 400

    email = data['email'].strip().lower()
    limiter = current_app.extensions['password_reset_rate_limiter']
    if not limiter.allow(
        request.remote_addr or 'unknown',
        email,
        current_app.config['SECRET_KEY'],
        window=current_app.config['PASSWORD_RESET_RATE_WINDOW_SECONDS'],
        ip_limit=current_app.config['PASSWORD_RESET_IP_MAX_REQUESTS'],
        account_limit=current_app.config['PASSWORD_RESET_ACCOUNT_MAX_REQUESTS'],
    ):
        return jsonify({'message': 'Too many reset requests. Please try again later.'}), 429

    # Check this global service condition before looking up the submitted email.
    # The same status and message are returned for every address if unconfigured.
    if not is_password_reset_email_configured():
        return jsonify({
            'message': 'Password reset email is temporarily unavailable. Please contact support if this continues.'
        }), 503

    # Use the provider timeout as a minimum response window. Unknown accounts
    # wait for the same window as a normal API attempt, reducing timing-based
    # account discovery while keeping all valid-email outcomes identical.
    request_started = monotonic()
    response_window = int(current_app.config['EMAIL_API_TIMEOUT_SECONDS'])

    def generic_response():
        remaining = response_window - (monotonic() - request_started)
        if remaining > 0:
            sleep(remaining)
        return jsonify({'message': RESET_LINK_MESSAGE}), 202

    user = User.query.filter_by(email=email).first()
    if not user:
        return generic_response()

    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(token.encode('utf-8')).hexdigest()
    ttl_minutes = current_app.config['PASSWORD_RESET_TOKEN_TTL_MINUTES']
    # MySQL/TiDB DATETIME is timezone-naive; store UTC-naive values consistently.
    expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=ttl_minutes)
    user.password_reset_token_hash = token_hash
    user.password_reset_expires_at = expires_at
    db.session.commit()

    frontend_url = current_app.config['FRONTEND_URL']
    reset_url = f"{frontend_url}/reset-password#token={token}"
    try:
        # Send synchronously: Render Free can terminate an in-process worker
        # before it delivers. All valid requests still receive the same response.
        send_password_reset_email(user.email, reset_url)
    except Exception:
        # Keep provider errors, recipient, token and reset URL out of logs and
        # return the same generic response as an unknown email address.
        logger.warning('Password reset email delivery failed; details withheld.')
        try:
            (User.query.filter_by(id=user.id, password_reset_token_hash=token_hash)
             .update({User.password_reset_token_hash: None, User.password_reset_expires_at: None},
                     synchronize_session=False))
            db.session.commit()
        except Exception:
            db.session.rollback()
            logger.warning('Password reset token cleanup failed; details withheld.')

    return generic_response()


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    payload = request.get_json(silent=True) or {}
    try:
        data = ResetPasswordSchema().load(payload)
    except ValidationError as err:
        return jsonify({'message': 'Check the new password and confirmation.', 'errors': err.messages}), 400

    token_hash = hashlib.sha256(data['token'].encode('utf-8')).hexdigest()
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    user = User.query.filter(
        User.password_reset_token_hash == token_hash,
        User.password_reset_expires_at > now,
    ).first()
    if not user:
        return jsonify({'message': INVALID_RESET_MESSAGE}), 400

    # Consume atomically so two concurrent requests cannot reuse the same token.
    password_holder = User()
    password_holder.set_password(data['password'])
    result = User.query.filter(
        User.id == user.id,
        User.password_reset_token_hash == token_hash,
        User.password_reset_expires_at > now,
    ).update({
        User.password_hash: password_holder.password_hash,
        User.password_reset_token_hash: None,
        User.password_reset_expires_at: None,
    }, synchronize_session=False)
    if result != 1:
        db.session.rollback()
        return jsonify({'message': INVALID_RESET_MESSAGE}), 400

    db.session.commit()
    return jsonify({'message': 'Password reset successful. Please log in with your new password.'}), 200


@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'User not found.'}), 404
    return jsonify({'user': user.to_dict()}), 200


@auth_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'User not found.'}), 404

    payload = request.get_json(silent=True) or {}
    try:
        data = ProfileUpdateSchema().load(payload)
    except ValidationError as err:
        return jsonify({'message': 'Validation error.', 'errors': err.messages}), 400

    if 'full_name' in data:
        user.full_name = data['full_name'].strip()
    if 'phone' in data:
        user.phone = data['phone'].strip()
    if 'city' in data:
        user.city = (data['city'] or '').strip()
    if 'company_name' in data and user.role in ('AGENT', 'ADMIN'):
        user.company_name = (data['company_name'] or '').strip()
    if 'bio' in data:
        user.bio = (data['bio'] or '').strip()
    if data.get('password'):
        user.set_password(data['password'])

    db.session.commit()
    return jsonify({'message': 'Profile updated successfully.', 'user': user.to_dict()}), 200


@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'User not found.'}), 404
    access_token = create_access_token(identity=str(user.id))
    return jsonify({'access_token': access_token}), 200
