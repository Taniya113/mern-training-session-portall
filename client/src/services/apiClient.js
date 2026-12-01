import { API_ROUTES } from './endpoints';

export const SERVER_URL =
  import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';

export async function apiRequest(endpoint, options = {}) {
  const url = `${SERVER_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const response = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    if (response.status === 401 && endpoint !== API_ROUTES.AUTH.LOGIN) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    throw new Error(data?.message || `Request failed (${response.status})`);
  }

  return data;
}
