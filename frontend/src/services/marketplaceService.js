import api from './api';

export const favouriteService = {
  async list() {
    const { data } = await api.get('/favourites');
    return data;
  },
  async add(propertyId) {
    const { data } = await api.post(`/favourites/${propertyId}`);
    return data;
  },
  async remove(propertyId) {
    const { data } = await api.delete(`/favourites/${propertyId}`);
    return data;
  },
};

export const enquiryService = {
  async create(payload) {
    const { data } = await api.post('/enquiries', payload);
    return data;
  },
  async getMyEnquiries() {
    const { data } = await api.get('/enquiries/my');
    return data;
  },
  async getReceivedEnquiries() {
    const { data } = await api.get('/enquiries/received');
    return data;
  },
  async updateStatus(id, status) {
    const { data } = await api.put(`/enquiries/${id}/status`, { status });
    return data;
  },
};

export const contactService = {
  async submit(payload) {
    const { data } = await api.post('/contact', payload);
    return data;
  },
  async listAdmin(params = {}) {
    const { data } = await api.get('/contact', { params });
    return data;
  },
};

export const adminService = {
  async getDashboard() {
    const { data } = await api.get('/admin/dashboard');
    return data;
  },
  async getEnquiries(params = {}) {
    const { data } = await api.get('/admin/enquiries', { params });
    return data;
  },
  async updateEnquiryStatus(id, status) {
    const { data } = await api.put(`/admin/enquiries/${id}/status`, { status });
    return data;
  },
  async getUsers(params = {}) {
    const { data } = await api.get('/admin/users', { params });
    return data;
  },
  async deleteUser(id) {
    const { data } = await api.delete(`/admin/users/${id}`);
    return data;
  },
  async getProperties(params = {}) {
    const { data } = await api.get('/admin/properties', { params });
    return data;
  },
  async approveProperty(id) {
    const { data } = await api.put(`/admin/properties/${id}/approve`);
    return data;
  },
  async getPendingProperties() {
    const { data } = await api.get('/admin/properties/pending');
    return data;
  },
  async loadSampleListings() {
    const { data } = await api.post('/admin/sample-listings');
    return data;
  },
  async removeSampleListings() {
    const { data } = await api.delete('/admin/sample-listings');
    return data;
  },
  async rejectProperty(id, reason = '') {
    const { data } = await api.put(`/admin/properties/${id}/reject`, { reason });
    return data;
  },
};

export const notificationService = {
  async list(params = {}) {
    const { data } = await api.get('/notifications', { params });
    return data;
  },
  async unreadCount() {
    const { data } = await api.get('/notifications/unread-count');
    return data;
  },
  async markRead(id) {
    const { data } = await api.put(`/notifications/${id}/read`);
    return data;
  },
  async markAllRead() {
    const { data } = await api.put('/notifications/read-all');
    return data;
  },
};
