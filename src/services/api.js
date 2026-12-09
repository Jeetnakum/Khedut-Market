import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'http://localhost:5000/api');

const API = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('km_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      localStorage.removeItem('km_token');
      localStorage.removeItem('km_user');
    }
    return Promise.reject(error);
  }
);

// Auth
export const sendOtp = (mobile) => API.post('/auth/send-otp', { mobile });
export const verifyOtp = (mobile, otp) => API.post('/auth/verify-otp', { mobile, otp });
export const registerUser = (data) => API.post('/auth/register', data);
export const register = registerUser;
export const demoLogin = (role) => API.post('/auth/demo-login', { role });
export const getMe = () => API.get('/auth/me');

// Users & Profiles
export const getUserProfile = () => API.get('/users/profile');
export const updateProfile = (data) => API.put('/users/profile', data);
export const depositEscrow = (amount) => API.post('/users/profile/escrow', { amount });

// Public Buyer Delivery Addresses
export const getAddresses = () => API.get('/users/addresses');
export const addAddress = (data) => API.post('/users/addresses', data);
export const setDefaultAddress = (addrId) => API.put(`/users/addresses/${addrId}/default`);
export const deleteAddress = (addrId) => API.delete(`/users/addresses/${addrId}`);

// Traders Directory (for Farmers & Public)
export const getTraders = (params) => API.get('/users/traders', { params });
export const getTraderById = (id) => API.get(`/users/traders/${id}`);

// Admin Users
export const getAllUsers = (params) => API.get('/users', { params });
export const verifyUser = (id, data) => API.put(`/users/${id}/verify`, data);

// Crops
export const getCrops = (params) => API.get('/crops', { params });
export const getCropById = (id) => API.get(`/crops/${id}`);
export const createCrop = (data) => API.post('/crops', data);
export const updateCrop = (id, data) => API.put(`/crops/${id}`, data);
export const deleteCrop = (id) => API.delete(`/crops/${id}`);

// Prices
export const getPrices = (params) => API.get('/prices', { params });
export const addPrice = (data) => API.post('/prices', data);
export const updatePrice = (id, data) => API.put(`/prices/${id}`, data);

// Messages
export const getConversations = () => API.get('/messages/conversations');
export const createConversation = (data) => API.post('/messages/conversations', data);
export const getMessages = (id) => API.get(`/messages/conversations/${id}/messages`);
export const sendMessage = (id, data) => API.post(`/messages/conversations/${id}/send`, data);

// Demands
export const getDemands = () => API.get('/demands');
export const createDemand = (data) => API.post('/demands', data);

// Gujarat Administrative Locations (33 Districts, 250 Talukas, 18,259+ Villages)
export const getLocationsDistricts = (params) => API.get('/locations/districts', { params });
export const getLocationsTalukas = (district) => API.get('/locations/talukas', { params: { district } });
export const getLocationsVillages = (district, taluka, q) =>
  API.get('/locations/villages', { params: { district, taluka, ...(q ? { q } : {}) } });

export default API;
