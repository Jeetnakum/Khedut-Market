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
export const getPublicPlatformStats = () => API.get('/crops/public-stats');
export const getCrops = (params) => API.get('/crops', { params });
export const getMyCrops = (params) => API.get('/crops/my', { params });
export const getFarmerDashboard = () => API.get('/crops/farmer/dashboard');
export const getCropById = (id) => API.get(`/crops/${id}`);
export const createCrop = (data) => API.post('/crops', data);
export const updateCrop = (id, data) => API.put(`/crops/${id}`, data);
export const updateCropStatus = (id, status) => API.patch(`/crops/${id}/status`, { status });
export const deleteCrop = (id) => API.delete(`/crops/${id}`);

// Offers & Deals
export const createOffer = (data) => API.post('/offers', data);
export const getFarmerOffers = (params) => API.get('/offers/farmer', { params });
export const getTraderOffers = () => API.get('/offers/trader');
export const getTraderDashboard = () => API.get('/offers/trader/dashboard');
export const respondToOffer = (offerId, data) => API.put(`/offers/${offerId}/respond`, data);
export const uploadWeighbridgeSlip = (offerId, data) => API.put(`/offers/${offerId}/weighbridge`, data);
export const settleOfferRtgs = (offerId, data) => API.put(`/offers/${offerId}/settle`, data);
export const cancelOffer = (offerId) => API.put(`/offers/${offerId}/cancel`);

// Saved Crops / Watchlist
export const getSavedCrops = () => API.get('/saved-crops');
export const toggleSavedCrop = (cropId) => API.post('/saved-crops/toggle', { cropId });
export const toggleSavedAlert = (id, alertOnPriceChange) =>
  API.patch(`/saved-crops/${id}/alert`, { alertOnPriceChange });
export const removeSavedCrop = (id) => API.delete(`/saved-crops/${id}`);

// File & Photo Uploads
export const uploadSingleFile = (file, folder = 'crops') => {
  const formData = new FormData();
  formData.append('file', file);
  return API.post(`/uploads/single?folder=${folder}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const uploadMultipleFiles = (files, folder = 'crops') => {
  const formData = new FormData();
  files.forEach((f) => formData.append('files', f));
  return API.post(`/uploads/multiple?folder=${folder}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};
export const uploadAndParse712 = (file) => {
  const formData = new FormData();
  formData.append('file', file);
  return API.post('/uploads/parse-712?folder=docs', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// Prices
export const getPrices = (params) => API.get('/prices', { params });
export const getPriceHighlights = (params) => API.get('/prices/highlights', { params });
export const syncLivePrices = () => API.post('/prices/sync');
export const addPrice = (data) => API.post('/prices', data);
export const updatePrice = (id, data) => API.put(`/prices/${id}`, data);

// Messages
export const getConversations = () => API.get('/messages/conversations');
export const createConversation = (data) => API.post('/messages/conversations', data);
export const getMessages = (id) => API.get(`/messages/conversations/${id}/messages`);
export const sendMessage = (id, data) => API.post(`/messages/conversations/${id}/send`, data);
export const respondToDealMessage = (messageId, data) => API.put(`/messages/deal/${messageId}/respond`, data);

// Demands
export const getDemands = (params) => API.get('/demands', { params });
export const getMyDemands = () => API.get('/demands/my');
export const createDemand = (data) => API.post('/demands', data);
export const updateDemand = (id, data) => API.put(`/demands/${id}`, data);
export const deleteDemand = (id) => API.delete(`/demands/${id}`);

// Gujarat Administrative Locations (33 Districts, 250 Talukas, 18,259+ Villages)
export const getLocationsDistricts = (params) => API.get('/locations/districts', { params });
export const getLocationsTalukas = (district) => API.get('/locations/talukas', { params: { district } });
export const getLocationsVillages = (district, taluka, q) =>
  API.get('/locations/villages', { params: { district, taluka, ...(q ? { q } : {}) } });
export const locateFarmBySurvey = (params) => API.get('/locations/farm-locate', { params });
export const saveFarmParcel = (data) => API.post('/locations/farm-parcel', data);
export const reverseGeocodeFarm = (params) => API.get('/locations/reverse-geocode', { params });
export const searchMapPlace = (q) => API.get('/locations/map-search', { params: { q } });

export default API;
