from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from marshmallow import ValidationError
from app.models import db
from app.models.interaction import Enquiry
from app.models.notification import notify
from app.models.property import Property
from app.schemas.validation import EnquirySchema
from app.utils.auth_helpers import get_current_user

enquiry_bp = Blueprint('enquiries', __name__, url_prefix='/api/enquiries')

ENQUIRY_STATUSES = {'NEW', 'CONTACTED', 'IN_PROGRESS', 'CLOSED'}


@enquiry_bp.route('', methods=['POST'])
@jwt_required()
def create_enquiry():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    payload = request.get_json(silent=True) or {}
    try:
        data = EnquirySchema().load(payload)
    except ValidationError as err:
        return jsonify({'message': 'Validation error.', 'errors': err.messages}), 400

    prop = db.session.get(Property, data['property_id'])
    if not prop or prop.status != 'APPROVED':
        return jsonify({'message': 'Property not found.'}), 404
    if prop.user_id == user.id:
        return jsonify({'message': 'You cannot send an enquiry to your own listing.'}), 400

    enquiry = Enquiry(
        property_id=prop.id,
        user_id=user.id,
        name=data['name'].strip(),
        email=data['email'].strip(),
        phone=data['phone'].strip(),
        message=data['message'].strip(),
    )
    db.session.add(enquiry)
    notify(
        prop.user_id,
        'New enquiry',
        f'{enquiry.name} sent an enquiry about "{prop.title[:120]}".',
        property_id=prop.id,
        kind='ENQUIRY',
    )
    db.session.commit()
    return jsonify({'message': 'Enquiry submitted successfully.', 'enquiry': enquiry.to_dict()}), 201


@enquiry_bp.route('/my', methods=['GET'])
@enquiry_bp.route('/my-enquiries', methods=['GET'])
@jwt_required()
def my_enquiries():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    rows = (
        Enquiry.query.filter_by(user_id=user.id)
        .order_by(Enquiry.created_at.desc())
        .all()
    )
    return jsonify({'enquiries': [e.to_dict() for e in rows]}), 200


@enquiry_bp.route('/received', methods=['GET'])
@jwt_required()
def received_enquiries():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    rows = (
        Enquiry.query.join(Property, Enquiry.property_id == Property.id)
        .filter(Property.user_id == user.id)
        .order_by(Enquiry.created_at.desc())
        .all()
    )
    return jsonify({'enquiries': [e.to_dict() for e in rows]}), 200


@enquiry_bp.route('/<int:enquiry_id>/status', methods=['PUT'])
@jwt_required()
def update_received_enquiry_status(enquiry_id: int):
    """The listing owner (or an admin) moves an enquiry along. Changing an
    enquiry never changes the listing itself, so nothing is auto-sold."""
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    enquiry = db.session.get(Enquiry, enquiry_id)
    if not enquiry:
        return jsonify({'message': 'Enquiry not found.'}), 404
    owner_id = enquiry.property.user_id if enquiry.property else None
    if owner_id != user.id and user.role != 'ADMIN':
        return jsonify({'message': 'Only the listing owner can update this enquiry.'}), 403

    status = str((request.get_json(silent=True) or {}).get('status', '')).strip().upper()
    if status not in ENQUIRY_STATUSES:
        return jsonify({'message': 'Invalid enquiry status.', 'statuses': sorted(ENQUIRY_STATUSES)}), 400

    enquiry.status = status
    db.session.commit()
    return jsonify({'message': 'Enquiry status updated.', 'enquiry': enquiry.to_dict()}), 200
