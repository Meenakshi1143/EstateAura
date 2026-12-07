import os
from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from werkzeug.middleware.proxy_fix import ProxyFix
from app.config import Config
from app.models import db, migrate
from app.services.password_reset_limiter import PasswordResetRateLimiter

jwt = JWTManager()


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    # Render terminates public traffic at one trusted reverse proxy. Normalize
    # its forwarded client address so per-IP limits see the visitor, not proxy.
    app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1)
    app.extensions['password_reset_rate_limiter'] = PasswordResetRateLimiter()

    if os.getenv('APP_ENV', '').strip().lower() == 'production':
        short_secrets = [
            name for name in ('SECRET_KEY', 'JWT_SECRET_KEY')
            if len(os.getenv(name, '').strip()) < 32
        ]
        if short_secrets:
            raise RuntimeError(
                'Production requires SECRET_KEY and JWT_SECRET_KEY environment variables '
                'with at least 32 characters.'
            )
        origins = app.config['CORS_ORIGINS']
        if not origins or any(origin == '*' or not origin.startswith('https://') for origin in origins):
            raise RuntimeError('Production CORS_ORIGINS must contain only HTTPS website origins.')
        if not os.getenv('DATABASE_URL') and not all(
            os.getenv(name) for name in ('MYSQL_HOST', 'MYSQL_USER', 'MYSQL_PASSWORD')
        ):
            raise RuntimeError('Production requires DATABASE_URL or hosted MySQL environment variables.')
        if app.config['STORAGE_BACKEND'].lower() == 'cloudinary' and not all(
            app.config.get(name) for name in (
                'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'
            )
        ):
            raise RuntimeError('Cloudinary storage requires all three CLOUDINARY_* environment variables.')

    upload_dir = Path(app.config['UPLOAD_FOLDER']) / 'properties'
    upload_dir.mkdir(parents=True, exist_ok=True)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    CORS(
        app,
        resources={
            r'/api/*': {'origins': app.config['CORS_ORIGINS']},
            r'/uploads/*': {'origins': app.config['CORS_ORIGINS']},
        },
        supports_credentials=False,
    )

    from app.routes.auth_routes import auth_bp
    from app.routes.property_routes import property_bp
    from app.routes.favourite_routes import favourite_bp
    from app.routes.enquiry_routes import enquiry_bp
    from app.routes.admin_routes import admin_bp
    from app.routes.contact_routes import contact_bp
    from app.routes.notification_routes import notification_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(property_bp)
    app.register_blueprint(favourite_bp)
    app.register_blueprint(enquiry_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(contact_bp)
    app.register_blueprint(notification_bp)

    from app.services.schema_guard import (
        ensure_marketplace_columns,
        ensure_password_reset_columns,
    )

    if not app.config.get('TESTING'):
        ensure_password_reset_columns(app, db)
        ensure_marketplace_columns(app, db)

    @app.route('/api/health', methods=['GET'])
    def health():
        return jsonify({'status': 'ok', 'service': 'EstateAura API'}), 200

    @app.route('/uploads/<path:filename>', methods=['GET'])
    def serve_upload(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    @jwt.unauthorized_loader
    def handle_missing_jwt(_reason):
        return jsonify({'message': 'Authentication required.'}), 401

    @jwt.invalid_token_loader
    def handle_invalid_jwt(_reason):
        return jsonify({'message': 'Invalid authentication token.'}), 401

    @jwt.expired_token_loader
    def handle_expired_jwt(jwt_header, jwt_payload):
        return jsonify({'message': 'Authentication token has expired.'}), 401

    @app.errorhandler(413)
    def handle_file_too_large(_err):
        return jsonify({'message': 'Uploaded files exceed the maximum allowed size.'}), 413

    @app.errorhandler(500)
    def handle_server_error(_err):
        return jsonify({'message': 'An unexpected server error occurred.'}), 500

    return app
