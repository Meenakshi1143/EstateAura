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
        const res = await propertyService.update(id, formData);
        showToast(res.message || 'Property updated successfully.');
      } else {
        const res = await propertyService.create(formData);
        showToast(res.message || 'Your property has been submitted successfully and is waiting for admin approval.');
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
          <span className="ea-eyebrow">Post a Property</span>
          <h1 className="ea-section-title mb-1">
            {isEdit ? 'Edit Property Listing' : 'Listing Studio'}
          </h1>
          <p className="text-muted-luxury small mb-0">
            {isEdit
              ? 'Update details, pricing, amenities, or upload additional photographs.'
              : 'Four quick steps with a live preview of your listing. Our admin team reviews every new listing, and you will get a notification as soon as it is approved.'}
          </p>
        </div>

        {isEdit && initialData?.status === 'REJECTED' && (
          <div className="ea-surface p-3 mb-4" style={{ background: 'var(--ea-danger-bg)' }}>
            <strong className="text-danger d-block">This listing was rejected.</strong>
            <span className="small">Reason: {initialData.rejection_reason || 'Not given.'}</span>
            <div className="small text-muted-luxury mt-1">Fix the details below and save. The listing goes back to the admin for approval.</div>
          </div>
        )}
        {isEdit && initialData?.status === 'PENDING' && (
          <div className="ea-surface p-3 mb-4 small" style={{ background: 'var(--ea-warning-bg)' }}>
            This listing is waiting for admin approval. You can still make changes.
          </div>
        )}

        <PropertyForm
          initialData={initialData}
          availableAmenities={amenities}
          onSubmit={handleSubmit}
          onDeleteExistingImage={isEdit ? handleDeleteExistingImage : undefined}
          submitting={submitting}
          submitLabel={isEdit ? (initialData?.status === 'REJECTED' ? 'Save and Resubmit' : 'Save Changes') : 'Submit for Approval'}
        />
      </div>
    </div>
  );
}
