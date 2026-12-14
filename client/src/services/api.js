import axios from 'axios';

export const sessionKey = 'ictu.session';
export const sessionExpired = 'ictu-session-expired';
const apiUrl = (import.meta.env.VITE_API_URL?.trim() || 'http://localhost:3000').replace(/\/+$/, '');
export const api = axios.create({ baseURL: apiUrl.endsWith('/api') ? apiUrl : apiUrl + '/api' });

export function readSession() {
  try {
    return JSON.parse(localStorage.getItem(sessionKey));
  } catch {
    return null;
  }
}

api.interceptors.request.use((config) => {
  const token = readSession()?.token;
  if (token && config.url !== '/auth/google') config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(undefined, (error) => {
  const token = readSession()?.token;
  if (token && error.response?.status === 401 && error.config?.headers?.Authorization === `Bearer ${token}`) {
    localStorage.removeItem(sessionKey);
    window.dispatchEvent(new Event(sessionExpired));
  }
  return Promise.reject(error);
});

export function errorMessage(error) {
  return error.response?.data?.message || 'Không thể kết nối máy chủ. Vui lòng thử lại.';
}
