import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const routeAPI = {
  calculateRoute: async (routeData) => {
    try {
      const response = await api.post('/calculate/', routeData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getRoutes: async () => {
    try {
      const response = await api.get('/routes/');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getRoute: async (routeId) => {
    try {
      const response = await api.get(`/routes/${routeId}/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getELDLogs: async () => {
    try {
      const response = await api.get('/logs/');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  getELDLog: async (logId) => {
    try {
      const response = await api.get(`/logs/${logId}/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  validateHOS: async (hosData) => {
    try {
      const response = await api.post('/validate-hos/', hosData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },

  healthCheck: async () => {
    try {
      const response = await api.get('/health/');
      return response.data;
    } catch (error) {
      throw error.response?.data || error.message;
    }
  },
};

export default api;
