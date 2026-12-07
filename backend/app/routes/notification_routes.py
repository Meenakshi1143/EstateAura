from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from app.models import db
from app.models.notification import Notification
from app.utils.auth_helpers import get_current_user

notification_bp = Blueprint('notifications', __name__, url_prefix='/api/notifications')


def _unread_count(user_id: int) -> int:
    return Notification.query.filter_by(user_id=user_id, is_read=False).count()


@notification_bp.route('', methods=['GET'])
@jwt_required()
def list_notifications():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401
    limit = min(max(request.args.get('limit', default=50, type=int), 1), 100)
    query = Notification.query.filter_by(user_id=user.id)
    if (request.args.get('unread') or '').lower() in ('1', 'true', 'yes'):
        query = query.filter_by(is_read=False)
    rows = query.order_by(Notification.created_at.desc(), Notification.id.desc()).limit(limit).all()
    return jsonify({'notifications': [n.to_dict() for n in rows], 'unread_count': _unread_count(user.id)}), 200


@notification_bp.route('/unread-count', methods=['GET'])
@jwt_required()
def unread_count():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401
    return jsonify({'unread_count': _unread_count(user.id)}), 200


@notification_bp.route('/<int:notification_id>/read', methods=['PUT'])
@jwt_required()
def mark_read(notification_id: int):
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401
    note = Notification.query.filter_by(id=notification_id, user_id=user.id).first()
    if not note:
        return jsonify({'message': 'Notification not found.'}), 404
    note.is_read = True
    db.session.commit()
    return jsonify({'notification': note.to_dict(), 'unread_count': _unread_count(user.id)}), 200


@notification_bp.route('/read-all', methods=['PUT'])
@jwt_required()
def mark_all_read():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401
    updated = Notification.query.filter_by(user_id=user.id, is_read=False).update({'is_read': True})
    db.session.commit()
    return jsonify({'updated': updated, 'unread_count': 0}), 200
