import { apiRequest, SERVER_URL } from './apiClient';
import { API_ROUTES } from './endpoints';

export const authService = {
  register: (payload) =>
    apiRequest(API_ROUTES.AUTH.REGISTER, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (credentials) =>
    apiRequest(API_ROUTES.AUTH.LOGIN, {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),
  requestForgotOtp: (email) =>
    apiRequest(API_ROUTES.AUTH.FORGOT_OTP, {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  verifyForgotOtp: (payload) =>
    apiRequest(API_ROUTES.AUTH.VERIFY_OTP, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () =>
    apiRequest(API_ROUTES.AUTH.LOGOUT, {
      method: 'POST',
    }),
  getMe: () => apiRequest(API_ROUTES.AUTH.ME),
  updateProfile: (payload) =>
    apiRequest(API_ROUTES.AUTH.PROFILE, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};

export const userService = {
  getInstructors: () => apiRequest(API_ROUTES.USERS.INSTRUCTORS),
  createInstructor: (payload) =>
    apiRequest(API_ROUTES.USERS.INSTRUCTORS, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateInstructor: (id, payload) =>
    apiRequest(API_ROUTES.USERS.INSTRUCTOR_BY_ID(id), {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateInstructorStatus: (id, status) =>
    apiRequest(API_ROUTES.USERS.INSTRUCTOR_STATUS(id), {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteInstructor: (id) =>
    apiRequest(API_ROUTES.USERS.INSTRUCTOR_BY_ID(id), {
      method: 'DELETE',
    }),
};

export const sessionService = {
  getPublicOverview: async () => {
    const res = await fetch(`${SERVER_URL}${API_ROUTES.SESSIONS.PUBLIC_OVERVIEW}`);
    if (!res.ok) {
      throw new Error(`Failed to load public overview (${res.status})`);
    }
    return res.json();
  },
  getDashboardStats: () => apiRequest(API_ROUTES.SESSIONS.DASHBOARD),
  getAll: (params = {}) => {
    const query = new URLSearchParams();
    if (params.search) query.set('search', params.search);
    if (params.instructor) query.set('instructor', params.instructor);
    if (params.status) query.set('status', params.status);
    const qs = query.toString();
    return apiRequest(`${API_ROUTES.SESSIONS.BASE}${qs ? `?${qs}` : ''}`);
  },
  create: (payload) =>
    apiRequest(API_ROUTES.SESSIONS.BASE, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiRequest(API_ROUTES.SESSIONS.BY_ID(id), {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    apiRequest(API_ROUTES.SESSIONS.BY_ID(id), {
      method: 'DELETE',
    }),
  enrolTrainee: (sessionId, traineeId) =>
    apiRequest(API_ROUTES.SESSIONS.ENROL(sessionId), {
      method: 'POST',
      body: JSON.stringify({ traineeId }),
    }),
  unenrolTrainee: (sessionId, traineeId) =>
    apiRequest(API_ROUTES.SESSIONS.UNENROL(sessionId, traineeId), {
      method: 'DELETE',
    }),
};

export const traineeService = {
  getAll: (search = '') => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return apiRequest(`${API_ROUTES.TRAINEES.BASE}${qs}`);
  },
  create: (payload) =>
    apiRequest(API_ROUTES.TRAINEES.BASE, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiRequest(API_ROUTES.TRAINEES.BY_ID(id), {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateStatus: (id, status) =>
    apiRequest(API_ROUTES.TRAINEES.STATUS(id), {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  remove: (id) =>
    apiRequest(API_ROUTES.TRAINEES.BY_ID(id), {
      method: 'DELETE',
    }),
};
