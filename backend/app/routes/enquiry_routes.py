from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from marshmallow import ValidationError
from app.models import db
from app.models.interaction import Enquiry
from app.models.property import Property
from app.schemas.validation import EnquirySchema
from app.utils.auth_helpers import get_current_user

enquiry_bp = Blueprint('enquiries', __name__, url_prefix='/api/enquiries')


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
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    enquiry = Enquiry(
        property_id=prop.id,
        user_id=user.id,
        name=data['name'].strip(),
        email=data['email'].strip(),
        phone=data['phone'].strip(),
        message=data['message'].strip(),
    )
    db.session.add(enquiry)
    db.session.commit()
    return jsonify({'message': 'Enquiry submitted successfully.', 'enquiry': enquiry.to_dict()}), 201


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
