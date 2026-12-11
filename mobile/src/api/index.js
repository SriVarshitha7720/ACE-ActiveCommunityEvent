import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL as DEFAULT_API_URL } from '../config';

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

export default api;
