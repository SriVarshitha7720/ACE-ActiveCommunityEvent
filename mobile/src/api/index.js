import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL as DEFAULT_API_URL } from '../config';

let onUnauthorized = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

const api = axios.create({
  baseURL: DEFAULT_API_URL,
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  // Check if user set a custom backend IP in AsyncStorage
  const customHost = await AsyncStorage.getItem('custom_api_host');
  if (customHost) {
    config.baseURL = customHost.endsWith('/api') ? customHost : `${customHost}/api`;
  }

  const token = await AsyncStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthAttempt = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      await AsyncStorage.multiRemove(['userToken', 'userInfo']);
      if (onUnauthorized) {
        onUnauthorized();
      }
    }

    return Promise.reject(error);
  }
);

export default api;
