import React, { createContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setUnauthorizedHandler } from '../api';
import { API_URL } from '../config';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove(['userToken', 'userInfo']);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });

    const checkUser = async () => {
      try {
        const [storedUser, storedToken] = await Promise.all([
          AsyncStorage.getItem('userInfo'),
          AsyncStorage.getItem('userToken')
        ]);

        if (storedUser && storedToken) {
          setUser(JSON.parse(storedUser));
          // Verify stored JWT with backend in background; 401 auto-clears session
          api.get('/auth/profile').catch(() => {});
        } else if (storedUser || storedToken) {
          await AsyncStorage.multiRemove(['userToken', 'userInfo']);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    checkUser();

    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const sendPushToken = async () => {
      if (user) {
        const token = await AsyncStorage.getItem('expoPushToken');
        if (token) {
          try {
            await api.post('/auth/push-token', { token });
          } catch (e) {
            console.error('Failed to send push token:', e);
          }
        }
      }
    };
    sendPushToken();
  }, [user]);

  const login = async (email, password) => {
    try {
      const { data } = await api.post('/auth/login', { email, password });
      await AsyncStorage.setItem('userToken', data.token);
      await AsyncStorage.setItem('userInfo', JSON.stringify(data));
      setUser(data);
    } catch (e) {
      if (!e.response) {
        alert(`Network Error: Cannot reach backend at ${API_URL}. Make sure the backend server is running and your phone is on the same Wi-Fi network.`);
      } else {
        alert(e.response.data?.message || 'Login failed');
      }
    }
  };

  const register = async (userData) => {
    try {
      const { data } = await api.post('/auth/register', userData);
      await AsyncStorage.setItem('userToken', data.token);
      await AsyncStorage.setItem('userInfo', JSON.stringify(data));
      setUser(data);
    } catch (e) {
      if (!e.response) {
        alert(`Network Error: Cannot reach backend at ${API_URL}. Make sure the backend server is running and your phone is on the same Wi-Fi network.`);
      } else {
        alert(e.response.data?.message || 'Registration failed');
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
