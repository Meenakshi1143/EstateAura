import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { resolveImageUrl } from '../utils/formatters';

export default function ImageLightbox({ images, currentIndex, onClose, onPrev, onNext, altBase = 'Property image' }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onPrev();
      if (e.key === 'ArrowRight') onNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onPrev, onNext]);

  if (!images || images.length === 0 || currentIndex === null) return null;

  const activeImage = images[currentIndex];
  const src = resolveImageUrl(activeImage?.image_url || activeImage?.file_path || activeImage);

  return (
    <div
      className="ea-lightbox-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Property image viewer"
      onClick={onClose}
    >
      <button
        type="button"
        className="btn btn-dark border border-secondary position-absolute top-0 end-0 m-4 rounded-circle p-2"
        onClick={onClose}
        aria-label="Close image viewer"
      >
        <X size={22} />
      </button>

      {images.length > 1 && (
        <button
          type="button"
          className="ea-lightbox-nav start-0 ms-3 ms-md-4"
          onClick={(e) => {
            e.stopPropagation();
            onPrev();
          }}
          aria-label="Previous image"
        >
          <ChevronLeft size={26} />
        </button>
      )}

      <div className="text-center" onClick={(e) => e.stopPropagation()}>
        <img
          src={src}
          alt={`${altBase} — photo ${currentIndex + 1}`}
          className="ea-lightbox-img"
          onError={(e) => {
            e.currentTarget.src = '/placeholder-property.svg';
            e.currentTarget.alt = 'Property image unavailable';
          }}
        />
        <div className="text-white-50 small mt-3">
          Image {currentIndex + 1} of {images.length}
        </div>
      </div>

      {images.length > 1 && (
        <button
          type="button"
          className="ea-lightbox-nav end-0 me-3 me-md-4"
          onClick={(e) => {
            e.stopPropagation();
            onNext();
          }}
          aria-label="Next image"
        >
          <ChevronRight size={26} />
        </button>
      )}
    </div>
  );
}
