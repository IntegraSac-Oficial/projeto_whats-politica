import axios from "axios";
import { getBackendUrl, getEnvToken } from "../config";

const api = axios.create({
  baseURL: getBackendUrl(),
  withCredentials: true,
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
