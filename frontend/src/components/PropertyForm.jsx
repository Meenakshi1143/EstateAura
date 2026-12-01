import { useEffect, useState } from 'react';
import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import {
  FURNISHING_OPTIONS,
  LISTING_TYPES,
  POPULAR_CITIES,
  PROPERTY_TYPES,
  resolveImageUrl,
} from '../utils/formatters';
import { useAuth } from '../hooks/useAuth';

const DEFAULT_AMENITIES = [
  'Swimming Pool',
  'Gymnasium',
  '24x7 Security',
  'Covered Parking',
  'Power Backup',
  'Clubhouse',
  'Landscaped Garden',
  'Elevator',
  'Children Play Area',
  'CCTV Surveillance',
  'Rainwater Harvesting',
  'Smart Home Automation',
];

export default function PropertyForm({
  initialData = null,
  availableAmenities = DEFAULT_AMENITIES,
  onSubmit,
  onDeleteExistingImage,
  submitting = false,
  submitLabel = 'Submit Property for Approval',
}) {
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: '',
    property_type: 'Apartment',
    listing_type: 'Buy',
    price: '',
    city: 'Hyderabad',
    locality: '',
    address: '',
    bedrooms: 3,
    bathrooms: 2,
    area_sqft: '',
    furnishing: 'Semi-Furnished',
    description: '',
    owner_name: user?.full_name || '',
    owner_phone: user?.phone || '',
    owner_email: user?.email || '',
    amenities: [],
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || '',
        property_type: initialData.property_type || 'Apartment',
        listing_type: initialData.listing_type || 'Buy',
        price: initialData.price || '',
        city: initialData.city || 'Hyderabad',
        locality: initialData.locality || '',
        address: initialData.address || '',
        bedrooms: initialData.bedrooms ?? 3,
        bathrooms: initialData.bathrooms ?? 2,
        area_sqft: initialData.area_sqft || '',
        furnishing: initialData.furnishing || 'Semi-Furnished',
        description: initialData.description || '',
        owner_name: initialData.owner_name || user?.full_name || '',
        owner_phone: initialData.owner_phone || user?.phone || '',
        owner_email: initialData.owner_email || user?.email || '',
        amenities: initialData.amenities || [],
      });
      setExistingImages(initialData.images || []);
    }
  }, [initialData, user]);

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const toggleAmenity = (amenityName) => {
    setForm((prev) => {
      const exists = prev.amenities.includes(amenityName);
      return {
        ...prev,
        amenities: exists
          ? prev.amenities.filter((a) => a !== amenityName)
          : [...prev.amenities, amenityName],
      };
    });
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const validFiles = files.filter((file) => file.type.startsWith('image/'));
    if (validFiles.length !== files.length) {
      setError('Only image files (PNG, JPG, JPEG, WEBP) are allowed.');
    } else {
      setError('');
    }
    setSelectedFiles((prev) => [...prev, ...validFiles]);
    const urls = validFiles.map((f) => URL.createObjectURL(f));
    setPreviewUrls((prev) => [...prev, ...urls]);
  };

  const removeNewFile = (idx) => {
    URL.revokeObjectURL(previewUrls[idx]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRemoveExisting = async (imgId) => {
    if (!onDeleteExistingImage) return;
    await onDeleteExistingImage(imgId);
    setExistingImages((prev) => prev.filter((img) => img.id !== imgId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim() || !form.city.trim() || !form.locality.trim() || !form.address.trim()) {
      setError('Please complete title, city, locality, and full address.');
      return;
    }
    if (Number(form.price) <= 0 || Number(form.area_sqft) <= 0) {
      setError('Price and area in sq.ft. must be positive numbers.');
      return;
    }

    const fd = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      if (key === 'amenities') {
        fd.append('amenities', JSON.stringify(val));
      } else {
        fd.append(key, val);
      }
    });
    selectedFiles.forEach((file) => {
      fd.append('images', file);
    });

    await onSubmit(fd);
  };

  const amenityList = availableAmenities.length > 0 ? availableAmenities : DEFAULT_AMENITIES;

  return (
    <form onSubmit={handleSubmit} className="ea-surface p-4 p-md-5">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <h5 className="fw-bold mb-3 border-bottom pb-2">Property Overview</h5>
      <div className="row g-3 mb-4">
        <div className="col-md-8">
          <label className="form-label fw-semibold small">Property Title *</label>
          <input
            type="text"
            name="title"
            className="form-control"
            placeholder="e.g., Skyview 4 BHK Luxury Residence in Jubilee Hills"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label fw-semibold small">Listing Type *</label>
          <select
            name="listing_type"
            className="form-select"
            value={form.listing_type}
            onChange={handleChange}
          >
            {LISTING_TYPES.map((lt) => (
              <option key={lt} value={lt}>
                {lt}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold small">Property Type *</label>
          <select
            name="property_type"
            className="form-select"
            value={form.property_type}
            onChange={handleChange}
          >
            {PROPERTY_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                {pt}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold small">
            Price (₹ INR) {form.listing_type === 'Rent' ? '/ month' : ''} *
          </label>
          <input
            type="number"
            name="price"
            min="1"
            className="form-control"
            placeholder="e.g., 25000000"
            value={form.price}
            onChange={handleChange}
            required
          />
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold small">Furnishing *</label>
          <select
            name="furnishing"
            className="form-select"
            value={form.furnishing}
            onChange={handleChange}
          >
            {FURNISHING_OPTIONS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h5 className="fw-bold mb-3 border-bottom pb-2">Location &amp; Dimensions</h5>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <label className="form-label fw-semibold small">City *</label>
          <input
            type="text"
            name="city"
            list="ea-cities-datalist"
            className="form-control"
            value={form.city}
            onChange={handleChange}
            required
          />
          <datalist id="ea-cities-datalist">
            {POPULAR_CITIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold small">Locality *</label>
          <input
            type="text"
            name="locality"
            className="form-control"
            placeholder="e.g., Banjara Hills"
            value={form.locality}
            onChange={handleChange}
            required
          />
        </div>

        <div className="col-md-4">
          <label className="form-label fw-semibold small">Built-up / Plot Area (sq.ft.) *</label>
          <input
            type="number"
            name="area_sqft"
            min="1"
            className="form-control"
            placeholder="e.g., 2450"
            value={form.area_sqft}
            onChange={handleChange}
            required
          />
        </div>

        <div className="col-md-8">
          <label className="form-label fw-semibold small">Full Address *</label>
          <input
            type="text"
            name="address"
            className="form-control"
            placeholder="Plot / Tower No., Street, Landmark, PIN"
            value={form.address}
            onChange={handleChange}
            required
          />
        </div>

        <div className="col-md-2 col-6">
          <label className="form-label fw-semibold small">Bedrooms</label>
          <input
            type="number"
            name="bedrooms"
            min="0"
            max="20"
            className="form-control"
            value={form.bedrooms}
            onChange={handleChange}
          />
        </div>

        <div className="col-md-2 col-6">
          <label className="form-label fw-semibold small">Bathrooms</label>
          <input
            type="number"
            name="bathrooms"
            min="0"
            max="20"
            className="form-control"
            value={form.bathrooms}
            onChange={handleChange}
          />
        </div>

        <div className="col-12">
          <label className="form-label fw-semibold small">Property Description *</label>
          <textarea
            name="description"
            rows="4"
            className="form-control"
            placeholder="Describe architectural highlights, views, connectivity, and interiors..."
            value={form.description}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <h5 className="fw-bold mb-3 border-bottom pb-2">Amenities</h5>
      <div className="row g-2 mb-4">
        {amenityList.map((amenity) => {
          const name = typeof amenity === 'string' ? amenity : amenity.name;
          const active = form.amenities.includes(name);
          return (
            <div className="col-sm-6 col-md-4 col-lg-3" key={name}>
              <label
                className={`d-flex align-items-center gap-2 p-2 rounded border cursor-pointer small ${
                  active ? 'border-warning bg-warning bg-opacity-10 fw-semibold' : 'border-light-subtle'
                }`}
                style={{ cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  className="form-check-input mt-0"
                  checked={active}
                  onChange={() => toggleAmenity(name)}
                />
                <span>{name}</span>
              </label>
            </div>
          );
        })}
      </div>

      <h5 className="fw-bold mb-3 border-bottom pb-2">Property Gallery (Multiple Images)</h5>
      <div className="mb-4">
        <label
          htmlFor="property-images-input"
          className="d-flex flex-column align-items-center justify-content-center p-4 border border-dashed rounded-3 bg-light text-center"
          style={{ cursor: 'pointer', borderColor: 'var(--ea-gold)' }}
        >
          <UploadCloud size={32} className="text-gold mb-2" />
          <span className="fw-semibold">Click to upload multiple property images</span>
          <small className="text-muted-luxury">
            Supports JPG, PNG, WEBP up to 16MB total. First image becomes cover photo.
          </small>
          <input
            id="property-images-input"
            type="file"
            multiple
            accept="image/*"
            className="d-none"
            onChange={handleFileChange}
          />
        </label>

        {existingImages.length > 0 && (
          <div className="mt-3">
            <small className="fw-semibold d-block mb-2">Current Uploaded Images</small>
            <div className="row g-2">
              {existingImages.map((img) => (
                <div className="col-6 col-md-3" key={img.id}>
                  <div className="position-relative border rounded overflow-hidden">
                    <img
                      src={resolveImageUrl(img.image_url || img.file_path)}
                      alt="Property"
                      className="w-100"
                      style={{ height: '110px', objectFit: 'cover' }}
                    />
                    {onDeleteExistingImage && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm position-absolute top-0 end-0 m-1 p-1"
                        onClick={() => handleRemoveExisting(img.id)}
                        title="Remove image"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {previewUrls.length > 0 && (
          <div className="mt-3">
            <small className="fw-semibold d-block mb-2 d-flex align-items-center gap-1">
              <ImagePlus size={14} className="text-gold" />
              New Images Ready to Upload ({previewUrls.length})
            </small>
            <div className="row g-2">
              {previewUrls.map((url, idx) => (
                <div className="col-6 col-md-3" key={url}>
                  <div className="position-relative border rounded overflow-hidden">
                    <img
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="w-100"
                      style={{ height: '110px', objectFit: 'cover' }}
                    />
                    <button
                      type="button"
                      className="btn btn-dark btn-sm position-absolute top-0 end-0 m-1 p-1"
                      onClick={() => removeNewFile(idx)}
                      title="Remove"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <h5 className="fw-bold mb-3 border-bottom pb-2">Owner / Agent Contact Details</h5>
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <label className="form-label fw-semibold small">Contact Name *</label>
          <input
            type="text"
            name="owner_name"
            className="form-control"
            value={form.owner_name}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label fw-semibold small">Phone Number *</label>
          <input
            type="tel"
            name="owner_phone"
            className="form-control"
            placeholder="+91 98765 43210"
            value={form.owner_phone}
            onChange={handleChange}
            required
          />
        </div>
        <div className="col-md-4">
          <label className="form-label fw-semibold small">Contact Email *</label>
          <input
            type="email"
            name="owner_email"
            className="form-control"
            value={form.owner_email}
            onChange={handleChange}
            required
          />
        </div>
      </div>

      <div className="d-flex justify-content-end gap-2">
        <button type="submit" className="btn btn-gold px-4 py-2" disabled={submitting}>
          {submitting ? 'Saving Property...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
