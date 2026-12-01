import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import PropertyForm from '../components/PropertyForm';
import { useAuth, useToast } from '../hooks/useAuth';
import { propertyService } from '../services/propertyService';

export default function PostPropertyPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { getDashboardPath } = useAuth();
  const { showToast } = useToast();

  const [initialData, setInitialData] = useState(null);
  const [amenities, setAmenities] = useState([]);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    propertyService
      .getAmenities()
      .then((res) => setAmenities(res.amenities || []))
      .catch(() => {});

    if (isEdit) {
      propertyService
        .getById(id)
        .then((res) => setInitialData(res.property))
        .catch(() => {
          showToast('Unable to load property for editing.', 'error');
          navigate(getDashboardPath());
        })
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, navigate, getDashboardPath, showToast]);

  const handleSubmit = async (formData) => {
    setSubmitting(true);
    try {
      if (isEdit) {
        await propertyService.update(id, formData);
        showToast('Property updated successfully.');
      } else {
        await propertyService.create(formData);
        showToast('Property submitted! It is now PENDING admin approval.');
      }
      navigate(getDashboardPath());
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save property.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExistingImage = async (imageId) => {
    try {
      await propertyService.deleteImage(id, imageId);
      showToast('Image deleted.');
    } catch {
      showToast('Could not delete image.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-warning" role="status" />
      </div>
    );
  }

  return (
    <div className="ea-section-cream py-5">
      <div className="container">
        <div className="mb-4">
          <span className="ea-eyebrow">Seller &amp; Agent Studio</span>
          <h1 className="ea-section-title mb-1">
            {isEdit ? 'Edit Property Listing' : 'Post a Luxury Property'}
          </h1>
          <p className="text-muted-luxury small mb-0">
            {isEdit
              ? 'Update details, pricing, amenities, or upload additional photographs.'
              : 'All new submissions enter PENDING review and go live publicly upon Admin approval.'}
          </p>
        </div>

        <PropertyForm
          initialData={initialData}
          availableAmenities={amenities}
          onSubmit={handleSubmit}
          onDeleteExistingImage={isEdit ? handleDeleteExistingImage : undefined}
          submitting={submitting}
          submitLabel={isEdit ? 'Save Changes' : 'Submit Property for Approval'}
        />
      </div>
    </div>
  );
}
