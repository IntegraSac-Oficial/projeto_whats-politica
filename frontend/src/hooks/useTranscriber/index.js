import { useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';

export default function useTranscriber() {
  const [isTranscribing, setIsTranscribing] = useState(false);

  const handleTranscriptionError = (error) => {
    const errorMessage = error?.response?.data?.error || error?.message || 'Erro desconhecido';
    
    // Detecta erro de quota do Gemini
    if (errorMessage.includes('quota exceeded') || 
        errorMessage.includes('Quota exceeded') ||
        errorMessage.includes('free tier has no quota')) {
      toast.error(
        '⚠️ Quota do Gemini esgotada!\n\n' +
        'A API key do Gemini está sem quota disponível no plano gratuito.\n\n' +
        'Soluções:\n' +
        '• Use uma API key com plano pago do Gemini\n' +
        '• Ou altere para usar Groq/OpenAI nas configurações\n' +
        '• Ou aguarde o reset diário da quota',
        { autoClose: 10000 }
      );
    } else {
      // Erro genérico
      throw error;
    }
  };

  const transcribe = async (messageId) => {
    setIsTranscribing(true);

    try {
      const { data } = await api.post('/transcribe', {
        messageId,
      });
      return data.transcription;
    } catch (error) {
      handleTranscriptionError(error);
      throw error;
    } finally {
      setIsTranscribing(false);
    }
  };

  const transcribeFromMe = async (messageId, privateMode) => {
    setIsTranscribing(true);

    try {
      const { data } = await api.post('/transcribe/from-me', {
        messageId,
        privateMode,
      });
      return data.transcription;
    } catch (error) {
      handleTranscriptionError(error);
      throw error;
    } finally {
      setIsTranscribing(false);
    }
  };

  return { transcribe, transcribeFromMe, isTranscribing };
}


