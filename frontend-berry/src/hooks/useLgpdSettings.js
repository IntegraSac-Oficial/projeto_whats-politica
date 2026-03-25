import { useState, useEffect } from 'react';
import api from 'services/api';
import useAuth from 'hooks/useAuth';

// Cache global para evitar múltiplas requisições
let cachedSettings = null;
let cachePromise = null;

/**
 * Mascara um número de telefone para LGPD.
 * Ex: "557592314744" → "5575****4744"
 */
export function maskPhone(number) {
  if (!number) return '';
  const str = String(number);
  if (str.length <= 6) return '****';
  return str.slice(0, 4) + '****' + str.slice(-4);
}

/**
 * Hook que retorna se o número deve ser ocultado por LGPD.
 * Retorna { hideNumber, maskPhone } onde hideNumber é boolean.
 */
export default function useLgpdSettings() {
  const [hideNumber, setHideNumber] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    if (!user?.companyId) return;

    const fetchSettings = async () => {
      try {
        if (cachedSettings !== null) {
          setHideNumber(cachedSettings);
          return;
        }
        if (!cachePromise) {
          cachePromise = api.get(`/companySettings/${user.companyId}`).then(({ data }) => {
            const arr = Array.isArray(data) ? data : [];
            const enableLGPD = arr.find(s => s.key === 'enableLGPD')?.value === 'enabled';
            const lgpdHide = arr.find(s => s.key === 'lgpdHideNumber')?.value === 'enabled';
            cachedSettings = enableLGPD && lgpdHide;
            return cachedSettings;
          }).catch(() => {
            cachedSettings = false;
            return false;
          });
        }
        const result = await cachePromise;
        setHideNumber(result);
      } catch {
        setHideNumber(false);
      }
    };

    fetchSettings();
  }, [user?.companyId]);

  return { hideNumber, maskPhone };
}

/** Invalida o cache (chamar quando settings mudam) */
export function invalidateLgpdCache() {
  cachedSettings = null;
  cachePromise = null;
}
