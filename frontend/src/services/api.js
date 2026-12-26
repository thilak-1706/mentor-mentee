import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8080';

// Create a shared Axios instance configured for our Go + Gin REST API.
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: automatically attach JWT Bearer token from localStorage.
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('mm_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle expired/invalid JWT globally (except on login attempt).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/auth/login')) {
      localStorage.removeItem('mm_token');
      localStorage.removeItem('mm_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (err, fallback = 'Something went wrong') => {
  return err?.response?.data?.error || err?.message || fallback;
};

export const resolvePhotoUrl = (photoUrl) => {
  if (!photoUrl) return null;
  if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) return photoUrl;
  return `${API_BASE_URL}${photoUrl}`;
};

// Authentication endpoints
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  googleLogin: (credential) => api.post('/auth/google', { credential }),
  me: () => api.get('/auth/me'),
};

// Mentor & Mentee endpoints
export const mentorAPI = {
  getProfile: () => api.get('/mentors/me'),
  updateProfile: (payload) => api.put('/mentors/me', payload),
  getDashboard: () => api.get('/mentor/dashboard'),
  getMentees: (params) => api.get('/mentor/mentees', { params }),
  getStudentProfile: (studentId) => api.get(`/mentor/mentees/${studentId}`),
  uploadStudentPhoto: (studentId, file) => {
    const formData = new FormData();
    formData.append('photo', file);
    return api.post(`/mentor/mentees/${studentId}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteStudentPhoto: (studentId) => api.delete(`/mentor/mentees/${studentId}/photo`),
};

// Admin mapping and dashboard endpoints
export const adminAPI = {
  getDashboard: () => api.get('/admin/dashboard'),
  getMappings: () => api.get('/admin/mentor-mentee'),
  createMapping: (payload) => api.post('/admin/mentor-mentee', payload),
  createBulkMapping: (payload) => api.post('/admin/mentor-mentee/bulk', payload),
  updateMapping: (id, payload) => api.put(`/admin/mentor-mentee/${id}`, payload),
  deleteMapping: (id) => api.delete(`/admin/mentor-mentee/${id}`),
  getMentors: () => api.get('/admin/mentors'),
  getStudents: (params) => api.get('/admin/students', { params }),
  getStudentFilters: () => api.get('/admin/students/filters'),
};

// Generic Dossier Section endpoints (works across all 18 sections)
export const dossierAPI = {
  list: (studentId, section) => api.get(`/mentor/mentees/${studentId}/${section}`),
  getOne: (studentId, section, id) => api.get(`/mentor/mentees/${studentId}/${section}/${id}`),
  create: (studentId, section, payload) => api.post(`/mentor/mentees/${studentId}/${section}`, payload),
  update: (studentId, section, id, payload) => api.put(`/mentor/mentees/${studentId}/${section}/${id}`, payload),
  remove: (studentId, section, id) => api.delete(`/mentor/mentees/${studentId}/${section}/${id}`),
};

// Read-Only Student Portal endpoints (identity derived strictly from JWT on backend)
export const studentAPI = {
  getDashboard: () => api.get('/student/dashboard'),
  getProfile: () => api.get('/student/me'),
  getAcademicProgress: () => api.get('/student/academic-progress'),
  getAchievements: () => api.get('/student/achievements'),
  getCareerGoals: () => api.get('/student/career-goals'),
  getDevelopmentPlan: () => api.get('/student/development-plan'),
  getMentor: () => api.get('/student/mentor'),
};

export default api;

