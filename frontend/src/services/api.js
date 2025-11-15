import axios from "axios";
import { getBackendUrl, getEnvToken } from "../config";

const api = axios.create({
  baseURL: getBackendUrl(),
  withCredentials: true,
  timeout: 300000, // 5 minutos de timeout padrão
});

export const openApi = axios.create({
  baseURL: getBackendUrl(),
});

openApi.interceptors.request.use(
  (config) => {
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
