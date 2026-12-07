from datetime import date, datetime, time
from flask import Blueprint, jsonify, request
from sqlalchemy import or_
from app.models import db, utcnow
from app.models.notification import notify
from app.models.interaction import ContactMessage, Enquiry
from app.models.property import Property
from app.models.user import User
from app.utils.auth_helpers import get_current_user, role_required

admin_bp = Blueprint('admin', __name__, url_prefix='/api/admin')
ENQUIRY_STATUSES = {'NEW', 'CONTACTED', 'IN_PROGRESS', 'CLOSED'}


def _page_values():
    page = max(request.args.get('page', default=1, type=int) or 1, 1)
    per_page = min(max(request.args.get('per_page', default=10, type=int) or 10, 1), 50)
    return page, per_page


def _date_bound(name, end=False):
    raw = (request.args.get(name) or '').strip()
    if not raw:
        return None
    try:
        parsed = date.fromisoformat(raw)
        return datetime.combine(parsed, time.max if end else time.min)
    except ValueError:
        return False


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
        'sold_properties': Property.query.filter_by(status='SOLD').count(),
        'rented_properties': Property.query.filter_by(status='RENTED').count(),
        'new_enquiries': Enquiry.query.filter_by(status='NEW').count(),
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


@admin_bp.route('/enquiries', methods=['GET'])
@role_required('ADMIN')
def list_enquiries():
    query = Enquiry.query.join(Property, Enquiry.property_id == Property.id)
    term = (request.args.get('q') or '').strip()
    status = (request.args.get('status') or '').strip().upper()
    start = _date_bound('date_from')
    end = _date_bound('date_to', end=True)
    if start is False or end is False:
        return jsonify({'message': 'Dates must use YYYY-MM-DD format.'}), 400
    if term:
        pattern = f'%{term}%'
        query = query.filter(or_(
            Enquiry.name.ilike(pattern), Enquiry.email.ilike(pattern),
            Enquiry.phone.ilike(pattern), Enquiry.message.ilike(pattern),
            Property.title.ilike(pattern), Property.city.ilike(pattern),
        ))
    if status:
        query = query.filter(Enquiry.status == status)
    if start:
        query = query.filter(Enquiry.created_at >= start)
    if end:
        query = query.filter(Enquiry.created_at <= end)
    page, per_page = _page_values()
    result = query.order_by(Enquiry.created_at.desc(), Enquiry.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify({
        'enquiries': [item.to_dict() for item in result.items],
        'statuses': sorted(ENQUIRY_STATUSES),
        'pagination': {'total': result.total, 'page': result.page,
                       'per_page': result.per_page, 'pages': result.pages},
    }), 200


@admin_bp.route('/enquiries/<int:enquiry_id>/status', methods=['PUT'])
@role_required('ADMIN')
def update_enquiry_status(enquiry_id: int):
    enquiry = db.session.get(Enquiry, enquiry_id)
    if not enquiry:
        return jsonify({'message': 'Enquiry not found.'}), 404
    payload = request.get_json(silent=True) or {}
    status = str(payload.get('status', '')).strip().upper()
    if status not in ENQUIRY_STATUSES:
        return jsonify({'message': 'Choose a valid enquiry status.'}), 400
    enquiry.status = status
    db.session.commit()
    return jsonify({'message': 'Enquiry status updated.', 'enquiry': enquiry.to_dict()}), 200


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
    if status in ('PENDING', 'APPROVED', 'REJECTED', 'SOLD', 'RENTED'):
        query = query.filter_by(status=status)
    props = query.order_by(Property.created_at.desc(), Property.id.desc()).all()
    return jsonify({'properties': [p.to_dict(include_details=True) for p in props]}), 200


@admin_bp.route('/properties/pending', methods=['GET'])
@role_required('ADMIN')
def list_pending_properties():
    props = (
        Property.query.filter_by(status='PENDING')
        .order_by(Property.created_at.desc(), Property.id.desc())
        .all()
    )
    return jsonify({'properties': [p.to_dict(include_details=True) for p in props]}), 200


@admin_bp.route('/properties/<int:property_id>/approve', methods=['PUT'])
@role_required('ADMIN')
def approve_property(property_id: int):
    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    prop.status = 'APPROVED'
    prop.rejection_reason = None
    prop.approved_by = get_current_user().id
    prop.approved_at = utcnow()
    notify(
        prop.user_id,
        'Property approved',
        'Your property has been approved! Your listing is now visible to all users on EstateAura.',
        property_id=prop.id,
        kind='APPROVED',
    )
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
    reason = str(payload.get('reason') or '').strip()[:300] or 'Does not meet listing guidelines.'
    prop.status = 'REJECTED'
    prop.rejection_reason = reason
    prop.approved_by = None
    prop.approved_at = None
    notify(
        prop.user_id,
        'Property rejected',
        'Your property submission was rejected. Please review the rejection reason and update your listing.',
        property_id=prop.id,
        kind='REJECTED',
    )
    db.session.commit()
    return jsonify({
        'message': 'Property rejected.',
        'property': prop.to_dict(include_details=True),
    }), 200


@admin_bp.route('/sample-listings', methods=['POST'])
@role_required('ADMIN')
def load_sample_listings():
    from app.services.sample_listings import add_sample_listings

    added = add_sample_listings()
    return jsonify({'message': f'Added {added} sample listing(s).', 'added': added}), 200


@admin_bp.route('/sample-listings', methods=['DELETE'])
@role_required('ADMIN')
def clear_sample_listings():
    from app.services.sample_listings import remove_sample_listings

    removed = remove_sample_listings()
    return jsonify({'message': f'Removed {removed} sample listing(s).', 'removed': removed}), 200
