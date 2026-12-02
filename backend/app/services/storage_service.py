import os
import uuid
import io
import warnings
from pathlib import Path
from flask import current_app
from PIL import Image, ImageOps, UnidentifiedImageError
from werkzeug.utils import secure_filename


class StorageProvider:
    """Base storage interface so local storage can be swapped for Cloudinary later."""

    def save_property_image(self, file_storage) -> dict:
        raise NotImplementedError

    def delete_property_image(self, file_path: str, public_id: str | None = None) -> None:
        raise NotImplementedError


class CloudinaryStorageError(RuntimeError):
    """Raised when Cloudinary is unavailable or rejects an image operation."""


class StorageOperationError(RuntimeError):
    """Safe error raised when a storage provider operation fails."""


class ImageUploadError(ValueError):
    """Safe validation error for an uploaded image."""


def _validated_image(file_storage):
    """Validate bytes and re-encode an image to strip metadata and hidden payloads."""
    filename = secure_filename(file_storage.filename or 'property.jpg')
    ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
    allowed = current_app.config.get('ALLOWED_IMAGE_EXTENSIONS', {'png', 'jpg', 'jpeg', 'webp'})
    if ext not in allowed:
        raise ImageUploadError('Choose a JPG, PNG, or WebP image.')

    file_storage.stream.seek(0, os.SEEK_END)
    size = file_storage.stream.tell()
    file_storage.stream.seek(0)
    if size <= 0:
        raise ImageUploadError('The selected image is empty.')
    max_size = current_app.config.get('MAX_IMAGE_SIZE', 10 * 1024 * 1024)
    if size > max_size:
        max_mb = max_size / (1024 * 1024)
        limit = f'{max_mb:g}'
        raise ImageUploadError(f'Each image must be {limit} MB or smaller.')

    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(file_storage.stream) as source:
                detected = source.format
                expected = {'jpg': 'JPEG', 'jpeg': 'JPEG', 'png': 'PNG', 'webp': 'WEBP'}[ext]
                if detected != expected:
                    raise ImageUploadError('The file extension does not match its image content.')
                if source.width > 10000 or source.height > 10000 or source.width * source.height > 25_000_000:
                    raise ImageUploadError('The image dimensions are too large (maximum 25 megapixels).')
                if getattr(source, 'n_frames', 1) != 1:
                    raise ImageUploadError('Animated images are not supported.')
                source.verify()
            file_storage.stream.seek(0)
            with Image.open(file_storage.stream) as source:
                source.load()
                image = ImageOps.exif_transpose(source)
                if detected == 'JPEG':
                    image = image.convert('RGB')
                output = io.BytesIO()
                image.save(output, format=detected, optimize=True)
                if output.tell() > max_size:
                    raise ImageUploadError('The processed image exceeds the allowed file size.')
                output.seek(0)
                output.name = f'property.{ext}'
                return output, ext
    except ImageUploadError:
        raise
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError,
            Image.DecompressionBombWarning) as err:
        raise ImageUploadError('The uploaded file is not a valid supported image.') from err


class LocalStorageProvider(StorageProvider):
    def save_property_image(self, file_storage) -> dict:
        validated, ext = _validated_image(file_storage)

        unique_name = f'{uuid.uuid4().hex}.{ext}'
        upload_root = Path(current_app.config['UPLOAD_FOLDER']) / 'properties'
        upload_root.mkdir(parents=True, exist_ok=True)
        destination = upload_root / unique_name
        try:
            with destination.open('wb') as output:
                output.write(validated.getvalue())
        except OSError as err:
            raise StorageOperationError('The image could not be saved.') from err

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
        try:
            if target.exists() and target.is_file():
                os.remove(target)
        except OSError as err:
            raise StorageOperationError('The image could not be deleted.') from err


class CloudinaryStorageProvider(StorageProvider):
    """Store uploaded property images in Cloudinary and return their HTTPS URLs."""

    @staticmethod
    def _client():
        from cloudinary import config, uploader

        cloud_name = current_app.config.get('CLOUDINARY_CLOUD_NAME', '').strip()
        api_key = current_app.config.get('CLOUDINARY_API_KEY', '').strip()
        api_secret = current_app.config.get('CLOUDINARY_API_SECRET', '').strip()
        if not all((cloud_name, api_key, api_secret)):
            raise CloudinaryStorageError('Cloudinary storage is not fully configured.')

        config(cloud_name=cloud_name, api_key=api_key, api_secret=api_secret, secure=True)
        return uploader

    def save_property_image(self, file_storage) -> dict:
        validated, ext = _validated_image(file_storage)
        allowed = current_app.config.get('ALLOWED_IMAGE_EXTENSIONS', {'png', 'jpg', 'jpeg', 'webp'})

        try:
            result = self._client().upload(
                validated,
                folder='estateaura/properties',
                public_id=uuid.uuid4().hex,
                resource_type='image',
                allowed_formats=sorted(allowed),
            )
        except CloudinaryStorageError:
            raise
        except Exception as err:
            raise CloudinaryStorageError('The image could not be saved to Cloudinary.') from err

        return {
            'file_path': result['secure_url'],
            'storage_provider': 'cloudinary',
            'public_id': result['public_id'],
        }

    def delete_property_image(self, file_path: str, public_id: str | None = None) -> None:
        if not public_id:
            return
        try:
            self._client().destroy(public_id, resource_type='image', invalidate=True)
        except CloudinaryStorageError:
            raise
        except Exception as err:
            raise CloudinaryStorageError('The image could not be deleted from Cloudinary.') from err


def get_storage_provider(backend: str | None = None) -> StorageProvider:
    backend = (backend or current_app.config.get('STORAGE_BACKEND', 'local')).lower()
    if backend == 'cloudinary':
        return CloudinaryStorageProvider()
    return LocalStorageProvider()
