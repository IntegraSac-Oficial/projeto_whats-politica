import axios from 'axios';
import { getBackendUrl, getEnvToken } from '../config';

// ==============================|| AXIOS - API INSTANCE ||============================== //
// Usa interceptor para resolver baseURL em runtime (lazy),
// garantindo que window.ENV já foi carregado pelo env-config.js

const api = axios.create({
  withCredentials: true,
  timeout: 300000 // 5 minutos de timeout padrão
});

// Interceptor que injeta baseURL em cada request (runtime resolution)
api.interceptors.request.use((config) => {
  if (!config.baseURL) {
    config.baseURL = getBackendUrl();
  }
  return config;
});

// ==============================|| OPEN API (sem auth) ||============================== //

export const openApi = axios.create();

openApi.interceptors.request.use(
  (config) => {
    if (!config.baseURL) {
      config.baseURL = getBackendUrl();
    }
    const token = getEnvToken();
    if (token) {
      config.params = { ...(config.params || {}), token };
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default api;
