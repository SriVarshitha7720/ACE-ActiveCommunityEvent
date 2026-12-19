import { Platform, NativeModules } from 'react-native';
import Constants from 'expo-constants';

const FALLBACK_LAN_IP = '192.168.1.12';

const extractHost = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/^https?:\/\//, '').replace(/^exp:\/\//, '');
  const host = cleaned.split(':')[0]?.split('/')[0];
  if (!host || host.endsWith('.exp.direct')) return null;
  return host;
};

const getDevHost = () => {
  // 1. Explicit env override
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }

  // 2. Expo Constants hostUri / debuggerHost (works reliably in Expo Go SDK 54-58+ & Bridgeless mode)
  const hostCandidates = [
    Constants.expoConfig?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    Constants.manifest2?.extra?.expoGo?.debuggerHost,
    Constants.manifest?.debuggerHost,
    NativeModules?.SourceCode?.getConstants?.()?.scriptURL,
    NativeModules?.SourceCode?.scriptURL,
  ];

  for (const candidate of hostCandidates) {
    const host = extractHost(candidate);
    if (host) {
      if (host === 'localhost' || host === '127.0.0.1') {
        if (Platform.OS === 'android') {
          return 'http://10.0.2.2:5000/api';
        }
        return 'http://localhost:5000/api';
      }
      return `http://${host}:5000/api`;
    }
  }

  // 3. Platform fallback
  if (Platform.OS === 'web') {
    return 'http://localhost:5000/api';
  }
  return `http://${FALLBACK_LAN_IP}:5000/api`;
};

export const API_URL = getDevHost();
export const SOCKET_URL = API_URL.replace('/api', '');

export default {
  API_URL,
  SOCKET_URL,
};
