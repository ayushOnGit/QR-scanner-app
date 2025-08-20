import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth API
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me'),
};

// Tickets API
export const ticketsAPI = {
  uploadFile: (formData) => api.post('/working/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  generateTickets: (batchId) => api.post(`/tickets/generate/${batchId}`),
  getTickets: (params = {}) => api.get('/tickets', { params }),
  getTicket: (ticketId) => api.get(`/tickets/${ticketId}`),
  getBatchSummary: (batchId) => api.get(`/tickets/batch/${batchId}`),
  retryBatch: (batchId) => api.post(`/tickets/retry/${batchId}`),
  deleteTicket: (ticketId) => api.delete(`/tickets/${ticketId}`),
  getQRCode: (ticketId) => `${API_BASE_URL}/tickets/${ticketId}/qr`,
};

// Health check
export const healthAPI = {
  check: () => api.get('/health'),
};

export default api; 