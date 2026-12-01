from pathlib import Path
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from app.config import Config
from app.models import db, migrate

jwt = JWTManager()


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    upload_dir = Path(app.config['UPLOAD_FOLDER']) / 'properties'
    upload_dir.mkdir(parents=True, exist_ok=True)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)
    CORS(
        app,
        resources={r'/api/*': {'origins': app.config.get('CORS_ORIGINS', '*')}, r'/uploads/*': {'origins': '*'}},
        supports_credentials=True,
    )

    from app.routes.auth_routes import auth_bp
    from app.routes.property_routes import property_bp
    from app.routes.favourite_routes import favourite_bp
    from app.routes.enquiry_routes import enquiry_bp
    from app.routes.admin_routes import admin_bp
    from app.routes.contact_routes import contact_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(property_bp)
    app.register_blueprint(favourite_bp)
    app.register_blueprint(enquiry_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(contact_bp)

    @app.route('/api/health', methods=['GET'])
    def health():
        return jsonify({'status': 'ok', 'service': 'EstateAura API'}), 200

    @app.route('/uploads/<path:filename>', methods=['GET'])
    def serve_upload(filename):
        return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

    @jwt.unauthorized_loader
    def handle_missing_jwt(reason):
        return jsonify({'message': 'Authentication required.', 'detail': reason}), 401

    @jwt.invalid_token_loader
    def handle_invalid_jwt(reason):
        return jsonify({'message': 'Invalid authentication token.', 'detail': reason}), 401

    @jwt.expired_token_loader
    def handle_expired_jwt(jwt_header, jwt_payload):
        return jsonify({'message': 'Authentication token has expired.'}), 401

    @app.errorhandler(413)
    def handle_file_too_large(_err):
        return jsonify({'message': 'Uploaded files exceed the maximum allowed size.'}), 413

    return app
