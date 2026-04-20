import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    if (config.data && typeof config.data === 'object') {
      console.log('[API REQUEST]', config.method?.toUpperCase(), config.url, JSON.stringify(config.data, null, 2));
    }
    return config;
  },
  (error) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => {
    // Unwrap the { success: true, data: ... } envelope from TransformInterceptor
    if (response.data && typeof response.data === 'object' && 'success' in response.data && 'data' in response.data) {
      console.log('[API RESPONSE unwrap]', response.config.url, '->', JSON.stringify(response.data.data, (k, v) => k === 'slabs' ? v : undefined));
      response.data = response.data.data;
    }
    console.log('[API RESPONSE]', response.config.url, JSON.stringify(response.data, (k, v) => k === 'slabs' ? v : undefined));
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');
        const { data: refreshResponse } = await axios.post(`${API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });
        // Unwrap TransformInterceptor envelope (raw axios, not apiClient)
        const tokens = refreshResponse?.data ?? refreshResponse;
        localStorage.setItem('accessToken', tokens.accessToken);
        localStorage.setItem('refreshToken', tokens.refreshToken);
        originalRequest.headers.Authorization = `Bearer ${tokens.accessToken}`;
        return apiClient(originalRequest);
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
