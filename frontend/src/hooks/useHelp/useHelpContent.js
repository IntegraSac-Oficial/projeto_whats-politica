import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../../services/api';
import { getHelpCache } from '../../utils/help/helpCache';

/**
 * Hook para gerenciar conteúdo de ajuda com cache inteligente
 * 
 * @param {string} pageKey - Chave da página para buscar ajuda
 * @returns {object} - { content, loading, error, refetch, fetchContent }
 */
const useHelpContent = (pageKey) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const cache = getHelpCache();
  const abortControllerRef = useRef(null);
  const lastPageKeyRef = useRef(null);

  // IMPORTANTE: Reseta o content quando pageKey muda
  useEffect(() => {
    if (lastPageKeyRef.current !== pageKey) {
      lastPageKeyRef.current = pageKey;
      // Limpa o conteúdo anterior quando muda de página
      setContent(null);
      setError(null);
      setLoading(false);
    }
  }, [pageKey]);

  /**
   * Busca conteúdo de ajuda da API
   * Só faz requisição quando explicitamente chamado (lazy loading)
   */
  const fetchContent = useCallback(async () => {
    if (!pageKey) {
      setContent(null);
      setLoading(false);
      return;
    }

    // Verifica cache primeiro
    const cachedContent = cache.get(pageKey);
    if (cachedContent !== null && cachedContent !== undefined) {
      setContent(cachedContent);
      setLoading(false);
      setError(null);
      return;
    }

    // Cancela requisição anterior se existir
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Cria novo AbortController
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      const { data } = await api.request({
        url: `/helps/contextual/${pageKey}`,
        method: 'GET',
        signal: abortControllerRef.current.signal,
      });

      // Armazena no cache
      cache.set(pageKey, data);

      setContent(data);
      setError(null);
    } catch (err) {
      // Ignora erros de abort
      if (err.name === 'AbortError') {
        return;
      }

      // 404 significa que não há conteúdo para essa página (não é erro)
      if (err.response?.status === 404) {
        setContent(null);
        setError(null);
        // Armazena null no cache para evitar requisições repetidas
        cache.set(pageKey, null, 300000); // 5 minutos para null
      } else {
        setError(err);
        setContent(null);
      }
    } finally {
      setLoading(false);
    }
  }, [pageKey, cache]);

  /**
   * Força nova busca (ignora cache)
   */
  const refetch = useCallback(() => {
    if (pageKey) {
      cache.delete(pageKey);
      fetchContent();
    }
  }, [pageKey, cache, fetchContent]);

  /**
   * Verifica se há conteúdo disponível
   */
  const hasContent = useCallback(() => {
    if (!content) return false;

    // Verifica se tem contentBlocks
    if (content.contentBlocks && content.contentBlocks.length > 0) {
      return true;
    }

    // Verifica campos legados
    return !!(
      content.textContent ||
      content.imageUrl ||
      content.video ||
      (content.textItems && content.textItems.length > 0) ||
      (content.imageItems && content.imageItems.length > 0) ||
      (content.videoItems && content.videoItems.length > 0)
    );
  }, [content]);

  // Limpa ao desmontar
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    content,
    loading,
    error,
    hasContent: hasContent(),
    refetch,
    fetchContent,
  };
};

export default useHelpContent;
