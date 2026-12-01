import axios from 'axios';

const API = axios.create({
  baseURL: '/api', // Proxied to http://localhost/placement_ivilam/api in vite.config.js
  headers: {
    'Content-Type': 'application/json'
  }
});

// Attach Authorization Bearer token to requests
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('placement_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Intercept 401 unauthorized errors
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('placement_token');
      localStorage.removeItem('placement_user');
      if (!window.location.pathname.startsWith('/admin') && !window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/register')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default API;
