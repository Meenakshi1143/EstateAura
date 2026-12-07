import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bath,
  BedDouble,
  Building2,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Home,
  House,
  ImagePlus,
  IndianRupee,
  LandPlot,
  Lightbulb,
  MapPin,
  Maximize2,
  Minus,
  Plus,
  Star,
  Store,
  Trash2,
  UploadCloud,
  WandSparkles,
} from 'lucide-react';
import {
  FURNISHING_OPTIONS,
  PROPERTY_AGES,
  POPULAR_CITIES,
  formatArea,
  formatExactINR,
  formatINR,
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

const TYPE_TILES = [
  { value: 'Apartment', icon: Building2, hint: 'Flats & condos' },
  { value: 'Villa', icon: Home, hint: 'Gated & standalone' },
  { value: 'Independent House', icon: House, hint: 'Own plot & house' },
  { value: 'Plot', icon: LandPlot, hint: 'Open land' },
  { value: 'Commercial', icon: Store, hint: 'Offices & retail' },
];

const STEPS = [
  { key: 'basics', label: 'Basics' },
  { key: 'place', label: 'Location & Size' },
  { key: 'photos', label: 'Photos & Amenities' },
  { key: 'story', label: 'Price & Story' },
];

const MIN_PHOTO_WIDTH = 1000;
const MIN_PHOTO_HEIGHT = 650;

function hasRooms(type) {
  return type !== 'Plot' && type !== 'Commercial';
}

function placeLabel(form) {
  return [form.locality, form.city].filter((v) => String(v || '').trim()).join(', ');
}

export function suggestTitle(form) {
  const place = placeLabel(form);
  const deal = form.listing_type === 'Rent' ? 'for Rent' : 'for Sale';
  const rooms = hasRooms(form.property_type) && Number(form.bedrooms) > 0 ? `${form.bedrooms} BHK ` : '';
  const furnish = form.property_type !== 'Plot' && form.furnishing === 'Furnished' ? 'Furnished ' : '';
  return `${furnish}${rooms}${form.property_type} ${deal}${place ? ` in ${place}` : ''}`.trim();
}

export function suggestDescription(form) {
  const place = placeLabel(form) || 'a prime neighbourhood';
  const size = Number(form.area_sqft) > 0
    ? ` spread across ${new Intl.NumberFormat('en-IN').format(Number(form.area_sqft))} sq.ft`
    : '';
  const plural = (n, word) => `${n} ${word}${Number(n) === 1 ? '' : 's'}`;
  const rooms = hasRooms(form.property_type)
    ? ` It offers ${plural(form.bedrooms, 'bedroom')} and ${plural(form.bathrooms, 'bathroom')}, and comes ${String(form.furnishing).toLowerCase()}.`
    : '';
  const amenities = form.amenities.length
    ? ` Residents enjoy ${form.amenities.slice(0, 4).join(', ').toLowerCase()}${form.amenities.length > 4 ? ' and more' : ''}.`
    : '';
  const intent = form.listing_type === 'Rent'
    ? ' Ideal for families and professionals looking for a well-connected home.'
    : ' A great opportunity for end-users and investors alike.';
  return `A well-maintained ${String(form.property_type).toLowerCase()} in ${place}${size}.${rooms}${amenities}${intent} Get in touch to schedule a visit.`;
}

export function computeListingStrength(form, photoCount) {
  const descLength = form.description.trim().length;
  const missingPhotos = Math.max(5 - photoCount, 0);
  const checks = [
    { label: 'Clear title (15+ characters)', points: 10, done: form.title.trim().length >= 15 },
    { label: 'Price and area added', points: 15, done: Number(form.price) > 0 && Number(form.area_sqft) > 0 },
    { label: 'Locality and full address', points: 15, done: Boolean(form.locality.trim() && form.address.trim()) },
    {
      label: missingPhotos === 0 ? '5+ photos' : `Add ${missingPhotos} more photo${missingPhotos === 1 ? '' : 's'} (5+ is best)`,
      points: 25,
      earned: photoCount >= 5 ? 25 : photoCount >= 3 ? 20 : photoCount >= 1 ? 10 : 0,
      done: photoCount >= 5,
    },
    {
      label: 'Description of 120+ characters',
      points: 15,
      earned: descLength >= 120 ? 15 : descLength >= 40 ? 7 : 0,
      done: descLength >= 120,
    },
    { label: 'At least 3 amenities', points: 10, done: form.amenities.length >= 3 },
    {
      label: 'Contact name, phone and email',
      points: 10,
      done: Boolean(form.owner_name.trim() && form.owner_phone.trim() && form.owner_email.trim()),
    },
  ];
  const score = checks.reduce((sum, c) => sum + (c.earned ?? (c.done ? c.points : 0)), 0);
  let level = 'Getting started';
  if (score >= 90) level = 'Aura Ready';
  else if (score >= 75) level = 'Strong';
  else if (score >= 50) level = 'Good';
  return { score, level, checks };
}

function readImageSize(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function Stepper({ label, value, onChange, min = 0, max = 20 }) {
  const num = Number(value) || 0;
  return (
    <div>
      <span className="form-label fw-semibold small d-block">{label}</span>
      <div className="ea-stepper">
        <button type="button" aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(min, num - 1))}>
          <Minus size={15} />
        </button>
        <span aria-live="polite">{num}</span>
        <button type="button" aria-label={`Increase ${label}`} onClick={() => onChange(Math.min(max, num + 1))}>
          <Plus size={15} />
        </button>
      </div>
    </div>
  );
}

function LivePreview({ form, coverUrl, photoCount }) {
  return (
    <article className="ea-property-card ea-studio-preview">
      <div className="ea-card-img-wrap">
        {coverUrl ? (
          <img src={coverUrl} alt="Cover preview" />
        ) : (
          <div className="ea-studio-preview-empty">
            <Camera size={30} />
            <span>Your cover photo appears here</span>
          </div>
        )}
        <div className="position-absolute top-0 start-0 end-0 p-3 d-flex gap-2 flex-wrap">
          <span className="ea-badge-listing">{form.listing_type}</span>
          <span className="ea-badge-type">{form.property_type}</span>
        </div>
        {photoCount > 0 && (
          <span className="ea-studio-photo-count">
            <Camera size={12} /> {photoCount}
          </span>
        )}
      </div>
      <div className="p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-baseline mb-1">
          <span className="ea-price-tag">{formatINR(form.price, form.listing_type)}</span>
          {form.property_type !== 'Plot' && <small className="text-muted-luxury">{form.furnishing}</small>}
        </div>
        <h3 className="h6 fw-bold mb-1 ea-heading-inherit">{form.title.trim() || 'Your property title'}</h3>
        <div className="small text-muted-luxury d-flex align-items-center gap-1 mb-3">
          <MapPin size={13} className="text-gold" />
          {placeLabel(form) || 'Locality, City'}
        </div>
        <div className="d-flex gap-3 small border-top pt-3">
          {hasRooms(form.property_type) && (
            <>
              <span className="d-flex align-items-center gap-1"><BedDouble size={14} className="text-gold" />{form.bedrooms} Beds</span>
              <span className="d-flex align-items-center gap-1"><Bath size={14} className="text-gold" />{form.bathrooms} Baths</span>
            </>
          )}
          <span className="d-flex align-items-center gap-1"><Maximize2 size={13} className="text-gold" />{formatArea(form.area_sqft)}</span>
        </div>
      </div>
    </article>
  );
}

export default function PropertyForm({
  initialData = null,
  availableAmenities = DEFAULT_AMENITIES,
  onSubmit,
  onDeleteExistingImage,
  submitting = false,
  submitLabel = 'Publish Property',
}) {
  const { user } = useAuth();
  const isEdit = Boolean(initialData);
  const [step, setStep] = useState(0);
  const [maxVisited, setMaxVisited] = useState(0);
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
    property_age: '',
    description: '',
    owner_name: user?.full_name || '',
    owner_phone: user?.phone || '',
    owner_email: user?.email || '',
    amenities: [],
  });
  // Each new photo is { file, url, warning }. The first one becomes the cover.
  const [photos, setPhotos] = useState([]);
  const [existingImages, setExistingImages] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const photosRef = useRef(photos);
  photosRef.current = photos;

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
        property_age: initialData.property_age || '',
        description: initialData.description || '',
        owner_name: initialData.owner_name || user?.full_name || '',
        owner_phone: initialData.owner_phone || user?.phone || '',
        owner_email: initialData.owner_email || user?.email || '',
        amenities: initialData.amenities || [],
      });
      setExistingImages(initialData.images || []);
      setMaxVisited(STEPS.length - 1);
    }
  }, [initialData, user]);

  useEffect(() => () => {
    photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
  }, []);

  const setField = (name, value) => setForm((prev) => ({ ...prev, [name]: value }));
  const handleChange = (e) => setField(e.target.name, e.target.value);

  const toggleAmenity = (amenityName) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenityName)
        ? prev.amenities.filter((a) => a !== amenityName)
        : [...prev.amenities, amenityName],
    }));
  };

  const addFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    const valid = files.filter((f) => f.type.startsWith('image/'));
    setError(valid.length !== files.length ? 'Only image files (PNG, JPG, JPEG, WEBP) are allowed.' : '');
    const added = await Promise.all(
      valid.map(async (file) => {
        const url = URL.createObjectURL(file);
        const size = await readImageSize(url);
        let warning = '';
        if (size && (size.width < MIN_PHOTO_WIDTH || size.height < MIN_PHOTO_HEIGHT)) {
          warning = `Low resolution (${size.width}×${size.height}). Sharper photos get more attention.`;
        }
        const duplicate = photosRef.current.some((p) => p.file.name === file.name && p.file.size === file.size);
        if (duplicate) warning = 'Looks like a duplicate of a photo you already added.';
        return { file, url, warning };
      })
    );
    setPhotos((prev) => [...prev, ...added]);
  };

  const removePhoto = (idx) => {
    setPhotos((prev) => {
      URL.revokeObjectURL(prev[idx].url);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const makeCover = (idx) => {
    setPhotos((prev) => [prev[idx], ...prev.filter((_, i) => i !== idx)]);
  };

  const handleRemoveExisting = async (imgId) => {
    if (!onDeleteExistingImage) return;
    await onDeleteExistingImage(imgId);
    setExistingImages((prev) => prev.filter((img) => img.id !== imgId));
  };

  const photoCount = existingImages.length + photos.length;
  const coverUrl = existingImages.length
    ? resolveImageUrl(existingImages[0].image_url || existingImages[0].file_path)
    : photos[0]?.url || '';
  const strength = useMemo(() => computeListingStrength(form, photoCount), [form, photoCount]);
  const pricePerSqft = Number(form.price) > 0 && Number(form.area_sqft) > 0
    ? Math.round(Number(form.price) / Number(form.area_sqft))
    : 0;

  // The title is only required at publish time, so people can fill the location first and use "Suggest a title".
  const validateStep = (idx, publishing = false) => {
    if (idx === 0 && publishing && form.title.trim().length < 5) return 'Give your property a title, or tap "Suggest a title".';
    if (idx === 1) {
      if (!form.city.trim() || !form.locality.trim() || !form.address.trim()) return 'Please add the city, locality and full address.';
      if (Number(form.area_sqft) <= 0) return 'Area in sq.ft. must be a positive number.';
    }
    if (idx === 3) {
      if (Number(form.price) <= 0) return 'Price must be a positive number.';
      if (!form.description.trim()) return 'Add a short description, or tap "Write it for me".';
      if (!form.owner_name.trim() || !form.owner_phone.trim() || !form.owner_email.trim()) return 'Please complete the contact details.';
    }
    return '';
  };

  const goTo = (target) => {
    if (target < 0 || target >= STEPS.length) return;
    if (target > step) {
      for (let i = step; i < target; i += 1) {
        const problem = validateStep(i);
        if (problem) {
          setError(problem);
          setStep(i);
          return;
        }
      }
    }
    setError('');
    setStep(target);
    setMaxVisited((prev) => Math.max(prev, target));
    try {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      /* not available in tests */
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < STEPS.length - 1) {
      goTo(step + 1);
      return;
    }
    for (let i = 0; i < STEPS.length; i += 1) {
      const problem = validateStep(i, true);
      if (problem) {
        setError(problem);
        setStep(i);
        return;
      }
    }
    setError('');
    const fd = new FormData();
    Object.entries(form).forEach(([key, val]) => {
      if (key === 'property_age' && (!val || form.property_type === 'Plot')) return;
      fd.append(key, key === 'amenities' ? JSON.stringify(val) : val);
    });
    photos.forEach((p) => fd.append('images', p.file));
    await onSubmit(fd);
  };

  const amenityList = availableAmenities.length > 0 ? availableAmenities : DEFAULT_AMENITIES;
  const isLast = step === STEPS.length - 1;

  return (
    <div className="row g-4 align-items-start">
      <div className="col-lg-8">
        <form onSubmit={handleSubmit} className="ea-surface p-4 p-md-5" noValidate>
          <ol className="ea-studio-steps" aria-label="Listing steps">
            {STEPS.map((s, idx) => {
              const state = idx === step ? 'current' : idx <= maxVisited ? 'done' : 'todo';
              return (
                <li key={s.key} className={`ea-studio-step is-${state}`}>
                  <button type="button" onClick={() => goTo(idx)} aria-current={idx === step ? 'step' : undefined}>
                    <span className="ea-studio-step-dot">{state === 'done' ? <Check size={14} /> : idx + 1}</span>
                    <span className="ea-studio-step-label">{s.label}</span>
                  </button>
                </li>
              );
            })}
          </ol>

          {error && (
            <div className="alert alert-danger py-2 small" role="alert">
              {error}
            </div>
          )}

          {step === 0 && (
            <section aria-labelledby="studio-basics">
              <h2 id="studio-basics" className="h5 fw-bold ea-heading-inherit mb-1">What are you listing?</h2>
              <p className="small text-muted-luxury mb-3">Pick the deal and the kind of property. You can change it any time.</p>

              <div className="ea-segment mb-4" role="radiogroup" aria-label="Listing type">
                {[
                  { value: 'Buy', label: 'Sell it' },
                  { value: 'Rent', label: 'Rent it out' },
                ].map((opt) => (
                  <button
                    type="button"
                    key={opt.value}
                    role="radio"
                    aria-checked={form.listing_type === opt.value}
                    className={form.listing_type === opt.value ? 'active' : ''}
                    onClick={() => setField('listing_type', opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="ea-type-grid mb-4" role="radiogroup" aria-label="Property type">
                {TYPE_TILES.map(({ value, icon: Icon, hint }) => (
                  <button
                    type="button"
                    key={value}
                    role="radio"
                    aria-checked={form.property_type === value}
                    className={`ea-type-tile ${form.property_type === value ? 'active' : ''}`}
                    onClick={() => setField('property_type', value)}
                  >
                    <Icon size={24} />
                    <strong>{value}</strong>
                    <small>{hint}</small>
                  </button>
                ))}
              </div>

              <label className="form-label fw-semibold small" htmlFor="studio-title">Property Title *</label>
              <div className="input-group">
                <input
                  id="studio-title"
                  type="text"
                  name="title"
                  className="form-control"
                  placeholder="e.g., Skyview 4 BHK Residence in Jubilee Hills"
                  value={form.title}
                  onChange={handleChange}
                  maxLength={200}
                />
                <button type="button" className="btn btn-outline-gold d-inline-flex align-items-center gap-1" onClick={() => setField('title', suggestTitle(form))}>
                  <WandSparkles size={15} /> Suggest a title
                </button>
              </div>
              <small className="text-muted-luxury">Tip: add the location on the next step, then come back for a sharper suggestion.</small>
            </section>
          )}

          {step === 1 && (
            <section aria-labelledby="studio-place">
              <h2 id="studio-place" className="h5 fw-bold ea-heading-inherit mb-1">Where is it, and how big?</h2>
              <p className="small text-muted-luxury mb-3">Tap a city or type your own.</p>

              <div className="d-flex flex-wrap gap-2 mb-3">
                {POPULAR_CITIES.map((c) => (
                  <button type="button" key={c} className={`ea-chip ${form.city === c ? 'active' : ''}`} onClick={() => setField('city', c)}>
                    {c}
                  </button>
                ))}
              </div>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold small" htmlFor="studio-city">City *</label>
                  <input id="studio-city" type="text" name="city" className="form-control" value={form.city} onChange={handleChange} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold small" htmlFor="studio-locality">Locality *</label>
                  <input id="studio-locality" type="text" name="locality" className="form-control" placeholder="e.g., Banjara Hills" value={form.locality} onChange={handleChange} />
                </div>
                <div className="col-12">
                  <label className="form-label fw-semibold small" htmlFor="studio-address">Full Address *</label>
                  <input id="studio-address" type="text" name="address" className="form-control" placeholder="Plot / Tower No., Street, Landmark, PIN" value={form.address} onChange={handleChange} />
                </div>
                <div className="col-md-6">
                  <label className="form-label fw-semibold small" htmlFor="studio-area">Built-up / Plot Area (sq.ft.) *</label>
                  <input id="studio-area" type="number" min="1" name="area_sqft" className="form-control" placeholder="e.g., 2450" value={form.area_sqft} onChange={handleChange} />
                </div>
              </div>

              {hasRooms(form.property_type) && (
                <div className="d-flex flex-wrap gap-4 mb-3">
                  <Stepper label="Bedrooms" value={form.bedrooms} onChange={(v) => setField('bedrooms', v)} />
                  <Stepper label="Bathrooms" value={form.bathrooms} onChange={(v) => setField('bathrooms', v)} />
                </div>
              )}

              {form.property_type !== 'Plot' && (
                <>
                  <span className="form-label fw-semibold small d-block">Furnishing</span>
                  <div className="ea-segment" role="radiogroup" aria-label="Furnishing">
                    {FURNISHING_OPTIONS.map((f) => (
                      <button
                        type="button"
                        key={f}
                        role="radio"
                        aria-checked={form.furnishing === f}
                        className={form.furnishing === f ? 'active' : ''}
                        onClick={() => setField('furnishing', f)}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {form.property_type !== 'Plot' && (
                <div className="mt-3">
                  <span className="form-label fw-semibold small d-block">Property Age</span>
                  <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Property Age">
                    {PROPERTY_AGES.map((age) => (
                      <button
                        type="button"
                        key={age}
                        role="radio"
                        aria-checked={form.property_age === age}
                        className={`ea-chip ${form.property_age === age ? 'active' : ''}`}
                        onClick={() => setField('property_age', form.property_age === age ? '' : age)}
                      >
                        {age}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="studio-photos">
              <h2 id="studio-photos" className="h5 fw-bold ea-heading-inherit mb-1">Show it off</h2>
              <p className="small text-muted-luxury mb-3">
                Drop your photos in and tap the star to choose the cover. We'll flag low-resolution or duplicate shots.
              </p>

              <label
                htmlFor="property-images-input"
                className={`ea-dropzone ${dragging ? 'is-dragging' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  addFiles(e.dataTransfer.files);
                }}
              >
                <UploadCloud size={34} className="text-gold mb-2" />
                <span className="fw-semibold">Drag photos here or click to browse</span>
                <small className="text-muted-luxury">JPG, PNG or WEBP. Landscape photos of 1000px or wider look best.</small>
                <input
                  id="property-images-input"
                  type="file"
                  multiple
                  accept="image/*"
                  className="d-none"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>

              {photoCount > 0 && (
                <div className="ea-photo-grid mt-3">
                  {existingImages.map((img, idx) => (
                    <figure className="ea-photo-tile" key={`existing-${img.id}`}>
                      <img src={resolveImageUrl(img.image_url || img.file_path)} alt={`Uploaded ${idx + 1}`} />
                      {idx === 0 && <span className="ea-photo-cover">Cover</span>}
                      {onDeleteExistingImage && (
                        <button type="button" className="ea-photo-action end" onClick={() => handleRemoveExisting(img.id)} title="Remove photo" aria-label="Remove photo">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </figure>
                  ))}
                  {photos.map((p, idx) => {
                    const isCover = existingImages.length === 0 && idx === 0;
                    return (
                      <figure className={`ea-photo-tile ${p.warning ? 'has-warning' : ''}`} key={p.url}>
                        <img src={p.url} alt={`New ${idx + 1}`} />
                        {isCover && <span className="ea-photo-cover">Cover</span>}
                        {!isCover && existingImages.length === 0 && (
                          <button type="button" className="ea-photo-action start" onClick={() => makeCover(idx)} title="Make cover photo" aria-label="Make cover photo">
                            <Star size={13} />
                          </button>
                        )}
                        <button type="button" className="ea-photo-action end" onClick={() => removePhoto(idx)} title="Remove photo" aria-label="Remove photo">
                          <Trash2 size={13} />
                        </button>
                        {p.warning && <figcaption>{p.warning}</figcaption>}
                      </figure>
                    );
                  })}
                </div>
              )}

              <h3 className="h6 fw-bold ea-heading-inherit mt-4 mb-2">Amenities</h3>
              <div className="d-flex flex-wrap gap-2">
                {amenityList.map((amenity) => {
                  const name = typeof amenity === 'string' ? amenity : amenity.name;
                  const active = form.amenities.includes(name);
                  return (
                    <button type="button" key={name} className={`ea-chip ${active ? 'active' : ''}`} aria-pressed={active} onClick={() => toggleAmenity(name)}>
                      {active && <Check size={13} />} {name}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="studio-story">
              <h2 id="studio-story" className="h5 fw-bold ea-heading-inherit mb-1">Set the price and tell its story</h2>
              <p className="small text-muted-luxury mb-3">We show the price the way buyers read it, in Lakhs and Crores.</p>

              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label fw-semibold small" htmlFor="studio-price">
                    Price (₹){form.listing_type === 'Rent' ? ' per month' : ''} *
                  </label>
                  <div className="input-group">
                    <span className="input-group-text"><IndianRupee size={15} /></span>
                    <input id="studio-price" type="number" min="1" name="price" className="form-control" placeholder="e.g., 25000000" value={form.price} onChange={handleChange} />
                  </div>
                </div>
                <div className="col-md-6 d-flex align-items-end">
                  {Number(form.price) > 0 && (
                    <div className="ea-price-readout">
                      <strong>{formatINR(form.price, form.listing_type)}</strong>
                      <span>
                        {formatExactINR(form.price)}
                        {pricePerSqft > 0 && ` · ${formatExactINR(pricePerSqft)}/sq.ft.`}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="d-flex justify-content-between align-items-end mb-1">
                <label className="form-label fw-semibold small mb-0" htmlFor="studio-description">Description *</label>
                <button type="button" className="btn btn-link btn-sm p-0 text-gold text-decoration-none d-inline-flex align-items-center gap-1" onClick={() => setField('description', suggestDescription(form))}>
                  <WandSparkles size={14} /> Write it for me
                </button>
              </div>
              <textarea
                id="studio-description"
                name="description"
                rows="5"
                className="form-control"
                placeholder="Views, light, connectivity, what makes it special..."
                value={form.description}
                onChange={handleChange}
              />
              <small className={form.description.trim().length >= 120 ? 'text-success' : 'text-muted-luxury'}>
                {form.description.trim().length} characters{form.description.trim().length < 120 ? ' · 120+ reads best' : ' · great length'}
              </small>

              <h3 className="h6 fw-bold ea-heading-inherit mt-4 mb-2">Who should buyers contact?</h3>
              <div className="row g-3">
                <div className="col-md-4">
                  <label className="form-label fw-semibold small" htmlFor="studio-owner-name">Contact Name *</label>
                  <input id="studio-owner-name" type="text" name="owner_name" className="form-control" value={form.owner_name} onChange={handleChange} />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold small" htmlFor="studio-owner-phone">Phone Number *</label>
                  <input id="studio-owner-phone" type="tel" name="owner_phone" className="form-control" placeholder="+91 98765 43210" value={form.owner_phone} onChange={handleChange} />
                </div>
                <div className="col-md-4">
                  <label className="form-label fw-semibold small" htmlFor="studio-owner-email">Contact Email *</label>
                  <input id="studio-owner-email" type="email" name="owner_email" className="form-control" value={form.owner_email} onChange={handleChange} />
                </div>
              </div>
            </section>
          )}

          <div className="d-flex justify-content-between align-items-center mt-4 pt-3 border-top">
            <button type="button" className="btn btn-outline-dark-luxury d-inline-flex align-items-center gap-1" onClick={() => goTo(step - 1)} disabled={step === 0}>
              <ChevronLeft size={16} /> Back
            </button>
            <small className="text-muted-luxury d-none d-sm-inline">Step {step + 1} of {STEPS.length}</small>
            {isLast ? (
              <button type="submit" className="btn btn-gold px-4 d-inline-flex align-items-center gap-1" disabled={submitting}>
                {submitting ? 'Saving Property...' : (<><Check size={16} /> {submitLabel}</>)}
              </button>
            ) : (
              <button type="submit" className="btn btn-obsidian px-4 d-inline-flex align-items-center gap-1">
                Next <ChevronRight size={16} />
              </button>
            )}
          </div>
        </form>
      </div>

      <aside className="col-lg-4">
        <div className="ea-studio-side">
          <span className="ea-eyebrow d-block mb-2">Live preview</span>
          <LivePreview form={form} coverUrl={coverUrl} photoCount={photoCount} />

          <div className="ea-surface p-4 mt-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold d-flex align-items-center gap-2"><Gauge size={17} className="text-gold" /> Listing Strength</span>
              <span className="ea-strength-level">{strength.level}</span>
            </div>
            <div className="ea-strength-bar" role="progressbar" aria-label="Listing strength" aria-valuenow={strength.score} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${strength.score}%` }} />
            </div>
            <div className="small text-muted-luxury mt-1 mb-3">{strength.score} / 100</div>
            <ul className="ea-strength-list">
              {strength.checks.map((c) => (
                <li key={c.label} className={c.done ? 'done' : ''}>
                  {c.done ? <Check size={14} /> : <Lightbulb size={14} />}
                  <span>{c.label}</span>
                </li>
              ))}
            </ul>
            {!isEdit && photoCount === 0 && (
              <div className="small mt-2 d-flex gap-2 text-muted-luxury">
                <ImagePlus size={15} className="text-gold flex-shrink-0" />
                Listings with 5 or more photos get noticed far more.
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
