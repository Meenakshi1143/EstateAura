import os
from datetime import timedelta
from pathlib import Path
from urllib.parse import quote_plus
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
# Load backend/.env or project-root .env if present
load_dotenv(BASE_DIR / '.env')
load_dotenv(BASE_DIR.parent / '.env')


def _build_mysql_uri() -> str:
    direct_url = os.getenv('DATABASE_URL', '').strip()
    if direct_url:
        if direct_url.startswith('mysql://'):
            direct_url = direct_url.replace('mysql://', 'mysql+pymysql://', 1)
        return direct_url

    host = os.getenv('MYSQL_HOST', 'localhost')
    port = os.getenv('MYSQL_PORT', '3306')
    user = os.getenv('MYSQL_USER', 'root')
    password = quote_plus(os.getenv('MYSQL_PASSWORD', ''))
    database = os.getenv('MYSQL_DATABASE', 'estateaura_db')
    return f'mysql+pymysql://{user}:{password}@{host}:{port}/{database}?charset=utf8mb4'


def _build_engine_options() -> dict:
    opts = {
        'pool_pre_ping': True,
        'pool_recycle': 280,
    }
    if os.getenv('MYSQL_SSL', '').strip().lower() in ('1', 'true', 'yes'):
        ssl_ca = os.getenv('MYSQL_SSL_CA', '').strip()
        opts['connect_args'] = {'ssl_verify_cert': True, 'ssl_verify_identity': True}
        if ssl_ca:
            opts['connect_args']['ssl_ca'] = ssl_ca
    return opts


class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'estateaura-dev-secret-key-minimum-32-bytes-change-prod')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'estateaura-jwt-secret-key-minimum-32-bytes-change-prod')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        minutes=int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES_MINUTES', '60'))
    )
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(
        days=int(os.getenv('JWT_REFRESH_TOKEN_EXPIRES_DAYS', '7'))
    )

    SQLALCHEMY_DATABASE_URI = _build_mysql_uri()
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = _build_engine_options()

    STORAGE_BACKEND = os.getenv('STORAGE_BACKEND', 'local')
    UPLOAD_FOLDER = str(BASE_DIR / os.getenv('UPLOAD_FOLDER', 'uploads'))
    MAX_CONTENT_LENGTH = int(os.getenv('MAX_CONTENT_LENGTH_MB', '16')) * 1024 * 1024
    MAX_IMAGE_SIZE = int(os.getenv('MAX_IMAGE_SIZE_MB', '10')) * 1024 * 1024
    ALLOWED_IMAGE_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp'}

    # Cloudinary credentials are read from the backend environment only.
    CLOUDINARY_CLOUD_NAME = os.getenv('CLOUDINARY_CLOUD_NAME', '')
    CLOUDINARY_API_KEY = os.getenv('CLOUDINARY_API_KEY', '')
    CLOUDINARY_API_SECRET = os.getenv('CLOUDINARY_API_SECRET', '')

    CORS_ORIGINS = [
        origin.strip()
        for origin in os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173').split(',')
        if origin.strip()
    ]

    # Mailjet credentials belong only in the Flask host environment.
    MAILJET_API_KEY = os.getenv('MAILJET_API_KEY', '').strip()
    MAILJET_SECRET_KEY = os.getenv('MAILJET_SECRET_KEY', '').strip()
    EMAIL_FROM = os.getenv('EMAIL_FROM', '').strip()
    EMAIL_FROM_NAME = os.getenv('EMAIL_FROM_NAME', '').strip()
    EMAIL_API_TIMEOUT_SECONDS = int(os.getenv('EMAIL_API_TIMEOUT_SECONDS', '8'))
    FRONTEND_URL = os.getenv('FRONTEND_URL', '').strip().rstrip('/')
    PASSWORD_RESET_TOKEN_TTL_MINUTES = max(1, min(int(os.getenv('PASSWORD_RESET_TOKEN_TTL_MINUTES', '30')), 120))
    PASSWORD_RESET_RATE_WINDOW_SECONDS = 3600
    PASSWORD_RESET_IP_MAX_REQUESTS = 20
    PASSWORD_RESET_ACCOUNT_MAX_REQUESTS = 5


class TestingConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = os.getenv('TEST_DATABASE_URL', 'sqlite:///:memory:')
    SQLALCHEMY_ENGINE_OPTIONS = {}
    EMAIL_API_TIMEOUT_SECONDS = 0
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=30)
