import { useState } from 'react';
import api from '../../services/api';
import toastError from '../../errors/toastError';

export default function useTextCorrector() {
  const [isLoading, setIsLoading] = useState(false);

  async function correct(text) {
    if (!text || !text.trim()) {
      return null;
    }

    setIsLoading(true);

    try {
      const { data } = await api.post('/text-corrector', {
        text: text,
      });
      
      return data;
    } catch (err) {
      console.error('Error correcting text:', err);
      toastError(err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }

  return { correct, isLoading };
}

