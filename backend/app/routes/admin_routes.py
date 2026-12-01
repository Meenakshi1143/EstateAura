from flask import Blueprint, jsonify, request
from app.models import db
from app.models.interaction import ContactMessage, Enquiry
from app.models.property import Property
from app.models.user import User
from app.utils.auth_helpers import get_current_user, role_required

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')


@admin_bp.route('/dashboard', methods=['GET'])
@role_required('ADMIN')
def dashboard():
    stats = {
        'total_users': User.query.filter_by(role='USER').count(),
        'total_agents': User.query.filter_by(role='AGENT').count(),
        'total_properties': Property.query.count(),
        'pending_properties': Property.query.filter_by(status='PENDING').count(),
        'approved_properties': Property.query.filter_by(status='APPROVED').count(),
        'rejected_properties': Property.query.filter_by(status='REJECTED').count(),
        'total_enquiries': Enquiry.query.count(),
        'total_contact_messages': ContactMessage.query.count(),
    }
    recent_enquiries = (
        Enquiry.query.order_by(Enquiry.created_at.desc()).limit(10).all()
    )
    return jsonify({
        'stats': stats,
        'recent_enquiries': [e.to_dict() for e in recent_enquiries],
    }), 200


@admin_bp.route('/users', methods=['GET'])
@role_required('ADMIN')
def list_users():
    role = (request.args.get('role') or '').strip().upper()
    query = User.query
    if role in ('USER', 'AGENT', 'ADMIN'):
        query = query.filter_by(role=role)
    users = query.order_by(User.created_at.desc()).all()
    return jsonify({'users': [u.to_dict() for u in users]}), 200


@admin_bp.route('/users/<int:user_id>', methods=['DELETE'])
@role_required('ADMIN')
def delete_user(user_id: int):
    current = get_current_user()
    if current and current.id == user_id:
        return jsonify({'message': 'Admin cannot delete their own active account.'}), 400

    target = db.session.get(User, user_id)
    if not target:
        return jsonify({'message': 'User not found.'}), 404

    db.session.delete(target)
    db.session.commit()
    return jsonify({'message': 'User deleted successfully.'}), 200


@admin_bp.route('/properties', methods=['GET'])
@role_required('ADMIN')
def list_all_properties():
    status = (request.args.get('status') or '').strip().upper()
    query = Property.query
    if status in ('PENDING', 'APPROVED', 'REJECTED'):
        query = query.filter_by(status=status)
    props = query.order_by(Property.created_at.desc(), Property.id.desc()).all()
    return jsonify({'properties': [p.to_dict(include_details=True) for p in props]}), 200


@admin_bp.route('/properties/<int:property_id>/approve', methods=['PUT'])
@role_required('ADMIN')
def approve_property(property_id: int):
    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    prop.status = 'APPROVED'
    prop.rejection_reason = None
    db.session.commit()
    return jsonify({
        'message': 'Property approved successfully.',
        'property': prop.to_dict(include_details=True),
    }), 200


@admin_bp.route('/properties/<int:property_id>/reject', methods=['PUT'])
@role_required('ADMIN')
def reject_property(property_id: int):
    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    payload = request.get_json(silent=True) or {}
    prop.status = 'REJECTED'
    prop.rejection_reason = (payload.get('reason') or 'Does not meet listing guidelines.').strip()
    db.session.commit()
    return jsonify({
        'message': 'Property rejected.',
        'property': prop.to_dict(include_details=True),
    }), 200
