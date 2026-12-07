import json
from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from marshmallow import ValidationError
from sqlalchemy import or_
from app.models import db, utcnow
from app.models.property import Amenity, Property, PropertyImage
from app.schemas.validation import PropertyInputSchema
from app.services.storage_service import CloudinaryStorageError, StorageOperationError, get_storage_provider
from app.utils.auth_helpers import get_current_user, get_optional_user

property_bp = Blueprint('properties', __name__, url_prefix='/api/properties')

# Search only shows listings that are still available. A sold or rented
# listing keeps its own page (with a badge) so shared links don't break.
PUBLIC_DETAIL_STATUSES = {'APPROVED', 'SOLD', 'RENTED'}
OWNER_SETTABLE_STATUSES = {'APPROVED', 'SOLD', 'RENTED'}
CLOSED_STATUSES = {'SOLD', 'RENTED'}


def _extract_property_payload():
    """Support both multipart/form-data (with images) and application/json."""
    if request.content_type and 'multipart/form-data' in request.content_type:
        form = request.form.to_dict()
        raw_amenities = form.pop('amenities', '[]')
        try:
            amenities = json.loads(raw_amenities) if isinstance(raw_amenities, str) else raw_amenities
        except json.JSONDecodeError:
            amenities = [a.strip() for a in raw_amenities.split(',') if a.strip()]
        files = request.files.getlist('images')
        return form, amenities, files

    body = request.get_json(silent=True) or {}
    amenities = body.pop('amenities', [])
    return body, amenities, []


def _sync_amenities(prop: Property, amenity_names: list[str]):
    resolved = []
    for name in amenity_names or []:
        clean = str(name).strip()
        if not clean:
            continue
        amenity = Amenity.query.filter_by(name=clean).first()
        if not amenity:
            amenity = Amenity(name=clean)
            db.session.add(amenity)
            db.session.flush()
        resolved.append(amenity)
    prop.amenities = resolved


@property_bp.route('/amenities', methods=['GET'])
def list_amenities():
    items = Amenity.query.order_by(Amenity.name.asc()).all()
    return jsonify({'amenities': [a.to_dict() for a in items]}), 200


@property_bp.route('', methods=['GET'])
def list_properties():
    query = Property.query.filter(Property.status == 'APPROVED')

    search = (request.args.get('search') or '').strip()
    if search:
        pattern = f'%{search}%'
        query = query.filter(
            or_(
                Property.title.ilike(pattern),
                Property.city.ilike(pattern),
                Property.locality.ilike(pattern),
                Property.address.ilike(pattern),
            )
        )

    city = (request.args.get('city') or '').strip()
    if city:
        query = query.filter(Property.city.ilike(f'%{city}%'))

    locality = (request.args.get('locality') or '').strip()
    if locality:
        query = query.filter(Property.locality.ilike(f'%{locality}%'))

    listing_type = (request.args.get('listing_type') or '').strip()
    if listing_type:
        query = query.filter(Property.listing_type == listing_type)

    property_type = (request.args.get('property_type') or '').strip()
    if property_type:
        query = query.filter(Property.property_type == property_type)

    furnishing = (request.args.get('furnishing') or '').strip()
    if furnishing:
        query = query.filter(Property.furnishing == furnishing)

    featured = (request.args.get('featured') or '').strip().lower()
    if featured in ('true', '1', 'yes'):
        query = query.filter(Property.is_featured.is_(True))

    for param, column, op in (
        ('min_price', Property.price, '>='),
        ('max_price', Property.price, '<='),
        ('bedrooms', Property.bedrooms, '>='),
        ('bathrooms', Property.bathrooms, '>='),
        ('min_area', Property.area_sqft, '>='),
        ('max_area', Property.area_sqft, '<='),
    ):
        raw = request.args.get(param)
        if raw is not None and str(raw).strip() != '':
            try:
                val = int(raw)
                query = query.filter(column >= val if op == '>=' else column <= val)
            except ValueError:
                pass

    sort = request.args.get('sort', 'latest')
    if sort == 'price_asc':
        query = query.order_by(Property.price.asc(), Property.id.desc())
    elif sort == 'price_desc':
        query = query.order_by(Property.price.desc(), Property.id.desc())
    else:
        query = query.order_by(Property.created_at.desc(), Property.id.desc())

    page = max(request.args.get('page', default=1, type=int), 1)
    per_page = min(max(request.args.get('per_page', default=9, type=int), 1), 50)
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    return jsonify({
        'properties': [p.to_dict(include_details=False) for p in pagination.items],
        'pagination': {
            'total': pagination.total,
            'page': pagination.page,
            'per_page': pagination.per_page,
            'pages': pagination.pages,
        },
    }), 200


@property_bp.route('/my', methods=['GET'])
@property_bp.route('/my-listings', methods=['GET'])
@jwt_required()
def my_listings():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    items = (
        Property.query.filter_by(user_id=user.id)
        .order_by(Property.created_at.desc(), Property.id.desc())
        .all()
    )
    return jsonify({'properties': [p.to_dict(include_details=True) for p in items]}), 200


@property_bp.route('/<int:property_id>', methods=['GET'])
def get_property(property_id: int):
    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    viewer = get_optional_user()
    if prop.status not in PUBLIC_DETAIL_STATUSES:
        if not viewer or (viewer.id != prop.user_id and viewer.role != 'ADMIN'):
            return jsonify({'message': 'Property not found or awaiting approval.'}), 404

    similar = (
        Property.query.filter(
            Property.id != prop.id,
            Property.status == 'APPROVED',
            or_(Property.city == prop.city, Property.property_type == prop.property_type),
        )
        .order_by(Property.created_at.desc())
        .limit(3)
        .all()
    )

    return jsonify({
        'property': prop.to_dict(include_details=True),
        'similar_properties': [s.to_dict(include_details=False) for s in similar],
    }), 200


@property_bp.route('', methods=['POST'])
@jwt_required()
def create_property():
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    raw_data, amenities, files = _extract_property_payload()
    try:
        data = PropertyInputSchema().load(raw_data)
    except ValidationError as err:
        return jsonify({'message': 'Validation error.', 'errors': err.messages}), 400

    # New listings wait for an admin. Listings an admin posts are approved at once.
    is_admin = user.role == 'ADMIN'
    prop = Property(
        user_id=user.id,
        title=data['title'].strip(),
        property_type=data['property_type'],
        listing_type=data['listing_type'],
        price=data['price'],
        city=data['city'].strip(),
        locality=data['locality'].strip(),
        address=data['address'].strip(),
        bedrooms=data['bedrooms'],
        bathrooms=data['bathrooms'],
        area_sqft=data['area_sqft'],
        furnishing=data['furnishing'],
        description=data['description'].strip(),
        owner_name=data['owner_name'].strip(),
        owner_phone=data['owner_phone'].strip(),
        owner_email=data['owner_email'].strip(),
        property_age=data.get('property_age') or None,
        status='APPROVED' if is_admin else 'PENDING',
        approved_by=user.id if is_admin else None,
        approved_at=utcnow() if is_admin else None,
    )
    _sync_amenities(prop, amenities)
    db.session.add(prop)
    db.session.flush()

    storage = get_storage_provider()
    saved_images = []
    try:
        for idx, file_storage in enumerate(files):
            if not file_storage or not file_storage.filename:
                continue
            saved = storage.save_property_image(file_storage)
            saved_images.append(saved)
            db.session.add(
                PropertyImage(
                    property_id=prop.id,
                    file_path=saved['file_path'],
                    storage_provider=saved['storage_provider'],
                    public_id=saved['public_id'],
                    is_primary=(idx == 0),
                    display_order=idx,
                )
            )
    except ValueError as err:
        db.session.rollback()
        for saved in saved_images:
            try:
                get_storage_provider(saved.get('storage_provider')).delete_property_image(
                    saved['file_path'], saved.get('public_id')
                )
            except Exception:
                pass
        return jsonify({'message': str(err)}), 400
    except CloudinaryStorageError as err:
        db.session.rollback()
        for saved in saved_images:
            try:
                get_storage_provider(saved.get('storage_provider')).delete_property_image(
                    saved['file_path'], saved.get('public_id')
                )
            except Exception:
                pass
        return jsonify({'message': str(err)}), 503
    except StorageOperationError as err:
        db.session.rollback()
        for saved in saved_images:
            try:
                get_storage_provider(saved.get('storage_provider')).delete_property_image(
                    saved['file_path'], saved.get('public_id')
                )
            except Exception:
                pass
        return jsonify({'message': str(err)}), 503

    db.session.commit()
    return jsonify({
        'message': (
            'Property published successfully. It is now live.'
            if is_admin
            else 'Your property has been submitted successfully and is waiting for admin approval.'
        ),
        'property': prop.to_dict(include_details=True),
    }), 201


@property_bp.route('/<int:property_id>', methods=['PUT'])
@jwt_required()
def update_property(property_id: int):
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    if prop.user_id != user.id and user.role != 'ADMIN':
        return jsonify({'message': 'You are not authorized to edit this property.'}), 403

    raw_data, amenities, files = _extract_property_payload()
    try:
        data = PropertyInputSchema().load(raw_data)
    except ValidationError as err:
        return jsonify({'message': 'Validation error.', 'errors': err.messages}), 400

    prop.title = data['title'].strip()
    prop.property_type = data['property_type']
    prop.listing_type = data['listing_type']
    prop.price = data['price']
    prop.city = data['city'].strip()
    prop.locality = data['locality'].strip()
    prop.address = data['address'].strip()
    prop.bedrooms = data['bedrooms']
    prop.bathrooms = data['bathrooms']
    prop.area_sqft = data['area_sqft']
    prop.furnishing = data['furnishing']
    prop.description = data['description'].strip()
    prop.owner_name = data['owner_name'].strip()
    prop.owner_phone = data['owner_phone'].strip()
    prop.owner_email = data['owner_email'].strip()
    prop.property_age = data.get('property_age') or None
    resubmitted = False
    if prop.status == 'REJECTED' and user.role != 'ADMIN':
        # Fixing a rejected listing sends it back to the admin queue.
        prop.status = 'PENDING'
        prop.rejection_reason = None
        resubmitted = True

    _sync_amenities(prop, amenities)

    storage = get_storage_provider()
    existing_count = len(prop.images)
    saved_images = []
    try:
        for idx, file_storage in enumerate(files):
            if not file_storage or not file_storage.filename:
                continue
            saved = storage.save_property_image(file_storage)
            saved_images.append(saved)
            db.session.add(
                PropertyImage(
                    property_id=prop.id,
                    file_path=saved['file_path'],
                    storage_provider=saved['storage_provider'],
                    public_id=saved['public_id'],
                    is_primary=(existing_count == 0 and idx == 0),
                    display_order=existing_count + idx,
                )
            )
    except ValueError as err:
        db.session.rollback()
        for saved in saved_images:
            try:
                get_storage_provider(saved.get('storage_provider')).delete_property_image(
                    saved['file_path'], saved.get('public_id')
                )
            except Exception:
                pass
        return jsonify({'message': str(err)}), 400
    except CloudinaryStorageError as err:
        db.session.rollback()
        for saved in saved_images:
            try:
                storage.delete_property_image(saved['file_path'], saved.get('public_id'))
            except Exception:
                pass
        return jsonify({'message': str(err)}), 503
    except StorageOperationError as err:
        db.session.rollback()
        for saved in saved_images:
            try:
                storage.delete_property_image(saved['file_path'], saved.get('public_id'))
            except Exception:
                pass
        return jsonify({'message': str(err)}), 503

    db.session.commit()
    return jsonify({
        'message': (
            'Your changes were saved and the listing is waiting for admin approval again.'
            if resubmitted
            else 'Property updated successfully.'
        ),
        'property': prop.to_dict(include_details=True),
    }), 200


@property_bp.route('/<int:property_id>/status', methods=['PUT'])
@jwt_required()
def update_listing_status(property_id: int):
    """Owner marks a listing Sold / Rented, or back to available."""
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404
    if prop.user_id != user.id and user.role != 'ADMIN':
        return jsonify({'message': 'You are not authorized to change this property.'}), 403
    if prop.status not in ({'APPROVED'} | CLOSED_STATUSES) and user.role != 'ADMIN':
        return jsonify({'message': 'Only approved listings can be marked sold or rented.'}), 400

    status = str((request.get_json(silent=True) or {}).get('status', '')).strip().upper()
    if status not in OWNER_SETTABLE_STATUSES:
        return jsonify({'message': 'Status must be one of APPROVED, SOLD or RENTED.'}), 400
    if status == 'APPROVED' and prop.status not in CLOSED_STATUSES:
        return jsonify({'message': 'Only a sold or rented listing can be relisted.'}), 400
    if status == 'SOLD' and prop.listing_type != 'Buy':
        return jsonify({'message': 'Only sale listings can be marked as sold.'}), 400
    if status == 'RENTED' and prop.listing_type != 'Rent':
        return jsonify({'message': 'Only rental listings can be marked as rented.'}), 400

    prop.status = status
    db.session.commit()
    return jsonify({'message': 'Listing status updated.', 'property': prop.to_dict(include_details=True)}), 200


@property_bp.route('/<int:property_id>', methods=['DELETE'])
@jwt_required()
def delete_property(property_id: int):
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    if prop.user_id != user.id and user.role != 'ADMIN':
        return jsonify({'message': 'You are not authorized to delete this property.'}), 403

    try:
        for img in prop.images:
            get_storage_provider(img.storage_provider).delete_property_image(img.file_path, img.public_id)
    except (CloudinaryStorageError, StorageOperationError) as err:
        return jsonify({'message': str(err)}), 503

    db.session.delete(prop)
    db.session.commit()
    return jsonify({'message': 'Property deleted successfully.'}), 200


@property_bp.route('/<int:property_id>/images/<int:image_id>', methods=['DELETE'])
@jwt_required()
def delete_property_image(property_id: int, image_id: int):
    user = get_current_user()
    if not user:
        return jsonify({'message': 'Authentication required.'}), 401

    prop = db.session.get(Property, property_id)
    if not prop:
        return jsonify({'message': 'Property not found.'}), 404

    if prop.user_id != user.id and user.role != 'ADMIN':
        return jsonify({'message': 'You are not authorized to modify this property.'}), 403

    image = PropertyImage.query.filter_by(id=image_id, property_id=property_id).first()
    if not image:
        return jsonify({'message': 'Image not found.'}), 404

    try:
        get_storage_provider(image.storage_provider).delete_property_image(image.file_path, image.public_id)
    except (CloudinaryStorageError, StorageOperationError) as err:
        return jsonify({'message': str(err)}), 503

    was_primary = image.is_primary
    db.session.delete(image)
    db.session.flush()

    if was_primary:
        next_img = PropertyImage.query.filter_by(property_id=property_id).first()
        if next_img:
            next_img.is_primary = True

    db.session.commit()
    return jsonify({'message': 'Image deleted successfully.'}), 200
