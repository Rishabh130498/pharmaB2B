import { MMKV } from 'react-native-mmkv';

export const storage = new MMKV();

export const storageKeys = {
  TOKEN: 'auth_token',
  REFRESH_TOKEN: 'refresh_token',
  USER: 'auth_user',
  ROLE: 'auth_role',
  LANGUAGE: 'selected_language',
};

export const storageService = {
  // Tokens
  setToken: (token: string) => {
    storage.set(storageKeys.TOKEN, token);
  },
  getToken: (): string | undefined => {
    return storage.getString(storageKeys.TOKEN);
  },

  setRefreshToken: (token: string) => {
    storage.set(storageKeys.REFRESH_TOKEN, token);
  },
  getRefreshToken: (): string | undefined => {
    return storage.getString(storageKeys.REFRESH_TOKEN);
  },

  // Role
  setRole: (role: string) => {
    storage.set(storageKeys.ROLE, role);
  },
  getRole: (): string | undefined => {
    return storage.getString(storageKeys.ROLE);
  },

  // User details
  setUser: (user: any) => {
    storage.set(storageKeys.USER, JSON.stringify(user));
  },
  getUser: (): any | null => {
    const raw = storage.getString(storageKeys.USER);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  // Language selection
  setLanguage: (lang: string) => {
    storage.set(storageKeys.LANGUAGE, lang);
  },
  getLanguage: (): string => {
    return storage.getString(storageKeys.LANGUAGE) || 'en';
  },

  // Clear
  clearStorage: () => {
    storage.delete(storageKeys.TOKEN);
    storage.delete(storageKeys.REFRESH_TOKEN);
    storage.delete(storageKeys.USER);
    storage.delete(storageKeys.ROLE);
  },
};
