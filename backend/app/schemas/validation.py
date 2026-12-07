import re
from marshmallow import Schema, ValidationError, fields, validates_schema, validate

ALLOWED_PROPERTY_TYPES = ('Apartment', 'Villa', 'Independent House', 'Plot', 'Commercial')
ALLOWED_LISTING_TYPES = ('Buy', 'Rent')
ALLOWED_FURNISHING = ('Furnished', 'Semi-Furnished', 'Unfurnished')


def validate_phone(value: str) -> None:
    cleaned = re.sub(r'[\s\-+()]', '', value or '')
    if not cleaned.isdigit() or len(cleaned) < 7 or len(cleaned) > 15:
        raise ValidationError('Phone number must contain between 7 and 15 digits.')


class RegisterSchema(Schema):
    full_name = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=6, max=128))
    phone = fields.Str(required=True, validate=validate_phone)
    role = fields.Str(
        load_default='USER',
        validate=validate.OneOf(('USER', 'AGENT'), error='Public registration only allows USER or AGENT roles.'),
    )
    city = fields.Str(load_default='', validate=validate.Length(max=100))
    company_name = fields.Str(load_default='', validate=validate.Length(max=150))


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=1))


class ForgotPasswordSchema(Schema):
    email = fields.Email(required=True)


class ResetPasswordSchema(Schema):
    token = fields.Str(required=True, validate=validate.Length(min=32, max=128))
    password = fields.Str(required=True, validate=validate.Length(min=6, max=128))
    confirm_password = fields.Str(required=True, validate=validate.Length(min=6, max=128))

    @validates_schema
    def validate_password_confirmation(self, data, **kwargs):
        if data.get('password') != data.get('confirm_password'):
            raise ValidationError({'confirm_password': ['Passwords do not match.']})


class ProfileUpdateSchema(Schema):
    full_name = fields.Str(validate=validate.Length(min=2, max=120))
    phone = fields.Str(validate=validate_phone)
    city = fields.Str(allow_none=True, validate=validate.Length(max=100))
    company_name = fields.Str(allow_none=True, validate=validate.Length(max=150))
    bio = fields.Str(allow_none=True, validate=validate.Length(max=1000))
    password = fields.Str(validate=validate.Length(min=6, max=128))


ALLOWED_PROPERTY_AGES = ['Under Construction', 'New (0-1 years)', '1-5 years', '5-10 years', '10+ years']


class PropertyInputSchema(Schema):
    title = fields.Str(required=True, validate=validate.Length(min=3, max=200))
    property_type = fields.Str(required=True, validate=validate.OneOf(ALLOWED_PROPERTY_TYPES))
    listing_type = fields.Str(required=True, validate=validate.OneOf(ALLOWED_LISTING_TYPES))
    price = fields.Int(required=True, validate=validate.Range(min=1))
    city = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    locality = fields.Str(required=True, validate=validate.Length(min=2, max=150))
    address = fields.Str(required=True, validate=validate.Length(min=4, max=300))
    bedrooms = fields.Int(load_default=0, validate=validate.Range(min=0, max=30))
    bathrooms = fields.Int(load_default=0, validate=validate.Range(min=0, max=30))
    area_sqft = fields.Int(required=True, validate=validate.Range(min=1))
    furnishing = fields.Str(load_default='Semi-Furnished', validate=validate.OneOf(ALLOWED_FURNISHING))
    description = fields.Str(required=True, validate=validate.Length(min=10, max=5000))
    owner_name = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    owner_phone = fields.Str(required=True, validate=validate_phone)
    owner_email = fields.Email(required=True)
    property_age = fields.Str(load_default=None, allow_none=True, validate=validate.OneOf(ALLOWED_PROPERTY_AGES + ['']))


class EnquirySchema(Schema):
    property_id = fields.Int(required=True)
    name = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    email = fields.Email(required=True)
    phone = fields.Str(required=True, validate=validate_phone)
    message = fields.Str(required=True, validate=validate.Length(min=5, max=2000))


class ContactSchema(Schema):
    name = fields.Str(required=True, validate=validate.Length(min=2, max=120))
    email = fields.Email(required=True)
    phone = fields.Str(required=True, validate=validate_phone)
    subject = fields.Str(required=True, validate=validate.Length(min=3, max=200))
    message = fields.Str(required=True, validate=validate.Length(min=5, max=3000))
