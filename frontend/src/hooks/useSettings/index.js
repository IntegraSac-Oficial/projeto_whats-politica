import api, { openApi } from "../../services/api";
import { useCallback } from 'react';

const useSettings = () => {
  const getAll = useCallback(async (params) => {
    const { data } = await api.request({
      url: "/settings",
      method: "GET",
      params,
    });
    return data;
  }, []);

  const update = useCallback(async (data) => {
    const { data: responseData } = await api.request({
      url: `/settings/${data.key}`,
      method: "PUT",
      data,
    });
    return responseData;
  }, []);

  const get = useCallback(async (param) => {
    const { data } = await api.request({
      url: `/setting/${param}`,
      method: "GET",
    });
    return data;
  }, []);

  const getPublicSetting = useCallback(async (key) => {
    try {
      const { data } = await openApi.request({
        url: `/public-settings/${key}`,
        method: 'GET'
      });
      console.log(`[useSettings.getPublicSetting] Key: ${key}, Response:`, data);
      // Se a API retornar null ou undefined, retornar null explicitamente
      return data !== undefined ? data : null;
    } catch (error) {
      console.error(`Erro ao obter configuração pública: ${key}`, error);
      return null;
    }
  }, []);

  return {
    getAll,
    update,
    get,
    getPublicSetting,
  };
};

export default useSettings;
