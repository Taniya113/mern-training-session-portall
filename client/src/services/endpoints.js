export const API_ROUTES = {
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    FORGOT_OTP: '/api/auth/forgot-otp',
    VERIFY_OTP: '/api/auth/verify-otp',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    PROFILE: '/api/auth/profile',
  },
  USERS: {
    INSTRUCTORS: '/api/users/instructors',
    INSTRUCTOR_BY_ID: (id) => `/api/users/instructors/${id}`,
    INSTRUCTOR_STATUS: (id) => `/api/users/instructors/${id}/status`,
  },
  SESSIONS: {
    PUBLIC_OVERVIEW: '/api/sessions/public-overview',
    DASHBOARD: '/api/sessions/dashboard',
    BASE: '/api/sessions',
    BY_ID: (id) => `/api/sessions/${id}`,
    ENROL: (id) => `/api/sessions/${id}/enrol`,
    UNENROL: (id, traineeId) => `/api/sessions/${id}/enrol/${traineeId}`,
  },
  TRAINEES: {
    BASE: '/api/trainees',
    BY_ID: (id) => `/api/trainees/${id}`,
    STATUS: (id) => `/api/trainees/${id}/status`,
  },
};
