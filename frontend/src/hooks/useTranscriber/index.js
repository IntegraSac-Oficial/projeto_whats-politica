import { useState } from 'react';
import api from '../../services/api';

export default function useTranscriber() {
  const [isTranscribing, setIsTranscribing] = useState(false);

  const transcribe = async (messageId) => {
    setIsTranscribing(true);

    try {
      const { data } = await api.post('/transcribe', {
        messageId,
      });
      return data.transcription;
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
    } finally {
      setIsTranscribing(false);
    }
  };

  return { transcribe, transcribeFromMe, isTranscribing };
}


