import axios, { type InternalAxiosRequestConfig } from 'axios';

import { clearJwtTokenCache, getJwtToken } from './auth-client';
import { getApiBaseUrl } from './env';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retryWithFreshJwt?: boolean;
}

export const apiClient = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getJwtToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetryableRequestConfig;
    if (originalRequest._retryWithFreshJwt) {
      return Promise.reject(error);
    }

    originalRequest._retryWithFreshJwt = true;
    clearJwtTokenCache();
    const freshToken = await getJwtToken(true);
    if (!freshToken) {
      return Promise.reject(error);
    }

    originalRequest.headers.Authorization = `Bearer ${freshToken}`;
    return apiClient(originalRequest);
  },
);
