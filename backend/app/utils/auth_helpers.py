from functools import wraps
from flask import jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.models import db
from app.models.user import User


def get_current_user():
    identity = get_jwt_identity()
    if not identity:
        return None
    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        return None
    return db.session.get(User, user_id)


def get_optional_user():
    try:
        verify_jwt_in_request(optional=True)
        return get_current_user()
    except Exception:
        return None


def role_required(*roles):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = get_current_user()
            if not user:
                return jsonify({'message': 'Authentication required.'}), 401
            if roles and user.role not in roles:
                return jsonify({'message': 'You do not have permission to perform this action.'}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator
