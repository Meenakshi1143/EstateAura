import api from './api';

export const propertyService = {
  async list(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/properties', { params: cleanParams });
    return data;
  },
  async getById(id) {
    const { data } = await api.get(`/properties/${id}`);
    return data;
  },
  async getMyListings(params = {}) {
    const { data } = await api.get('/properties/my-listings', { params });
    return data;
  },
  async create(formData) {
    const { data } = await api.post('/properties', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async update(id, formData) {
    const { data } = await api.put(`/properties/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },
  async remove(id) {
    const { data } = await api.delete(`/properties/${id}`);
    return data;
  },
  async deleteImage(propertyId, imageId) {
    const { data } = await api.delete(`/properties/${propertyId}/images/${imageId}`);
    return data;
  },
  async updateStatus(id, status) {
    const { data } = await api.put(`/properties/${id}/status`, { status });
    return data;
  },
  async getAmenities() {
    const { data } = await api.get('/properties/amenities');
    return data;
  },
};
