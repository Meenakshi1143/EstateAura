from flask import Blueprint, jsonify, request
from marshmallow import ValidationError
from app.models import db
from app.models.interaction import ContactMessage
from app.schemas.validation import ContactSchema
from app.utils.auth_helpers import role_required

contact_bp = Blueprint('contact', __name__, url_prefix='/api/contact')


@contact_bp.route('', methods=['POST'])
def submit_contact():
    payload = request.get_json(silent=True) or {}
    try:
        data = ContactSchema().load(payload)
    except ValidationError as err:
        return jsonify({'message': 'Validation error.', 'errors': err.messages}), 400

    msg = ContactMessage(
        name=data['name'].strip(),
        email=data['email'].strip(),
        phone=data['phone'].strip(),
        subject=data['subject'].strip(),
        message=data['message'].strip(),
    )
    db.session.add(msg)
    db.session.commit()
    return jsonify({
        'message': 'Contact message received successfully.',
        'contact_message': msg.to_dict(),
    }), 201


@contact_bp.route('', methods=['GET'])
@role_required('ADMIN')
def list_contact_messages():
    rows = ContactMessage.query.order_by(ContactMessage.created_at.desc()).all()
    return jsonify({'messages': [m.to_dict() for m in rows]}), 200
