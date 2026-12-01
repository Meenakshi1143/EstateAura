from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required
from app.models import db
from app.models.interaction import Favourite
from app.models.property import Property
from app.utils.auth_helpers import get_current_user

favourite_bp = Blueprint('favourites', __name__, url_prefix='/api/favourites')


@favourite_bp.route('', methods=['GET'])
@jwt_required()
def list_favourites():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    fav_rows = (
        Favourite.query.filter_by(user_id=user.id)
        .order_by(Favourite.created_at.desc())
        .all()
    )
    properties = [
        row.property.to_dict(include_details=False)
        for row in fav_rows
        if row.property and (row.property.status == 'APPROVED' or row.property.user_id == user.id or user.role == 'ADMIN')
    ]
    return jsonify({'favourites': properties}), 200


@favourite_bp.route('/<int:property_id>', methods=['POST'])
@jwt_required()
def add_favourite(property_id: int):
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    existing = Favourite.query.filter_by(user_id=user.id, property_id=property_id).first()
    if existing:
        return jsonify({'message': 'Property is already in favourites.'}), 200

    fav = Favourite(user_id=user.id, property_id=property_id)
    db.session.add(fav)
    db.session.commit()
    return jsonify({'message': 'Added to favourites.', 'property_id': property_id}), 201


@favourite_bp.route('/<int:property_id>', methods=['DELETE'])
@jwt_required()
def remove_favourite(property_id: int):
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    fav = Favourite.query.filter_by(user_id=user.id, property_id=property_id).first()
    if not fav:
        return jsonify({'message': 'Favourite not found.'}), 404

    db.session.delete(fav)
    db.session.commit()
    return jsonify({'message': 'Removed from favourites.', 'property_id': property_id}), 200
