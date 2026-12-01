from flask import Blueprint, jsonify, request
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    jwt_required,
)
from marshmallow import ValidationError
from app.models import db
from app.models.user import User
from app.schemas.validation import LoginSchema, ProfileUpdateSchema, RegisterSchema
from app.utils.auth_helpers import get_current_user

auth_bp = Blueprint('auth', __name__, url_prefix='/api/auth')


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
