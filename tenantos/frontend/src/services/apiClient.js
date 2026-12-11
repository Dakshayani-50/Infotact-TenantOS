import axios from 'axios';
import { API_BASE_URL } from '../constants';
import { getToken, clearSession } from './tokenStorage';

// One configured Axios instance for the whole app.
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT to every request.
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says the token is invalid/expired, sign the user out.
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.startsWith('/login')) {
      clearSession();
      window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

export default apiClient;
