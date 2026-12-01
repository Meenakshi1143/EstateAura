import os
import uuid
from pathlib import Path
from flask import current_app
from werkzeug.utils import secure_filename


class StorageProvider:
    """Base storage interface so local storage can be swapped for Cloudinary later."""

    def save_property_image(self, file_storage) -> dict:
        raise NotImplementedError

    def delete_property_image(self, file_path: str, public_id: str | None = None) -> None:
        raise NotImplementedError


class LocalStorageProvider(StorageProvider):
    def save_property_image(self, file_storage) -> dict:
        filename = secure_filename(file_storage.filename or 'property.jpg')
        ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else 'jpg'
        allowed = current_app.config.get('ALLOWED_IMAGE_EXTENSIONS', {'png', 'jpg', 'jpeg', 'webp'})
        if ext not in allowed:
            raise ValueError(f'Unsupported image format: .{ext}')

        unique_name = f'{uuid.uuid4().hex}.{ext}'
        upload_root = Path(current_app.config['UPLOAD_FOLDER']) / 'properties'
        upload_root.mkdir(parents=True, exist_ok=True)
        destination = upload_root / unique_name
        file_storage.save(str(destination))

        return {
            'file_path': f'/uploads/properties/{unique_name}',
            'storage_provider': 'local',
            'public_id': unique_name,
        }

    def delete_property_image(self, file_path: str, public_id: str | None = None) -> None:
        if not file_path or not file_path.startswith('/uploads/'):
            return
        # Never delete seeded showcase images used by sample properties
        protected_seed_files = {
            'hero-villa.jpg',
            'apt-exterior.jpg',
            'penthouse-living.jpg',
            'commercial-tower.jpg',
            'sea-view-villa.jpg',
            'luxury-bedroom.jpg',
        }
        name = Path(file_path).name
        if name in protected_seed_files:
            return
        target = Path(current_app.config['UPLOAD_FOLDER']) / file_path.replace('/uploads/', '', 1)
        if target.exists() and target.is_file():
            os.remove(target)


class CloudinaryStorageProvider(StorageProvider):
    """Ready-to-enable adapter for Cloudinary integration."""

    def save_property_image(self, file_storage) -> dict:
        raise NotImplementedError(
            'Install cloudinary SDK and configure CLOUDINARY_* env vars to enable Cloudinary.'
        )

    def delete_property_image(self, file_path: str, public_id: str | None = None) -> None:
        raise NotImplementedError('Cloudinary deletion not enabled in local mode.')


def get_storage_provider() -> StorageProvider:
    backend = current_app.config.get('STORAGE_BACKEND', 'local').lower()
    if backend == 'cloudinary':
        return CloudinaryStorageProvider()
    return LocalStorageProvider()
