from datetime import date, datetime, time
from flask import Blueprint, jsonify, request
from sqlalchemy import or_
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
    query = ContactMessage.query
    term = (request.args.get('q') or '').strip()
    if term:
        pattern = f'%{term}%'
        query = query.filter(or_(ContactMessage.name.ilike(pattern),
                                 ContactMessage.email.ilike(pattern),
                                 ContactMessage.phone.ilike(pattern),
                                 ContactMessage.subject.ilike(pattern),
                                 ContactMessage.message.ilike(pattern)))
    bounds = []
    for key, at_end in (('date_from', False), ('date_to', True)):
        raw = (request.args.get(key) or '').strip()
        if raw:
            try:
                parsed = date.fromisoformat(raw)
                bounds.append(datetime.combine(parsed, time.max if at_end else time.min))
            except ValueError:
                return jsonify({'message': 'Dates must use YYYY-MM-DD format.'}), 400
    if bounds:
        if request.args.get('date_from'):
            query = query.filter(ContactMessage.created_at >= bounds[0])
        if request.args.get('date_to'):
            query = query.filter(ContactMessage.created_at <= bounds[-1])
    page = max(request.args.get('page', default=1, type=int) or 1, 1)
    per_page = min(max(request.args.get('per_page', default=10, type=int) or 10, 1), 50)
    result = query.order_by(ContactMessage.created_at.desc(), ContactMessage.id.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    return jsonify({'messages': [m.to_dict() for m in result.items], 'pagination': {
        'total': result.total, 'page': result.page,
        'per_page': result.per_page, 'pages': result.pages,
    }}), 200
