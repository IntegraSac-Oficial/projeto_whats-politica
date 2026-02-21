import { useState, useEffect, useCallback, useRef, useContext } from 'react';
import api from 'services/api';
import { getHelpCache } from 'utils/help/helpCache';
import HelpContext from 'contexts/HelpContext';

// ==============================|| USE HELP DRAWER ||============================== //

export const useHelpDrawer = () => {
  const context = useContext(HelpContext);
  if (!context) throw new Error('useHelpDrawer deve ser usado dentro de HelpProvider');
  return context;
};

// ==============================|| USE HELP CONTENT ||============================== //

export const useHelpContent = (pageKey) => {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const cache = getHelpCache();
  const abortRef = useRef(null);
  const lastKeyRef = useRef(null);

  useEffect(() => {
    if (lastKeyRef.current !== pageKey) {
      lastKeyRef.current = pageKey;
      setContent(null);
      setError(null);
      setLoading(false);
    }
  }, [pageKey]);

  const fetchContent = useCallback(async () => {
    if (!pageKey) {
      setContent(null);
      setLoading(false);
      return;
    }

    const cached = cache.get(pageKey);
    if (cached !== null && cached !== undefined) {
      setContent(cached);
      setLoading(false);
      setError(null);
      return;
    }

    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    try {
      const { data } = await api.get(`/helps/contextual/${pageKey}`, {
        signal: abortRef.current.signal,
      });
      cache.set(pageKey, data);
      setContent(data);
      setError(null);
    } catch (err) {
      if (err.name === 'AbortError' || err.name === 'CanceledError') return;
      if (err.response?.status === 404) {
        setContent(null);
        setError(null);
        cache.set(pageKey, null, 300000);
      } else {
        setError(err);
        setContent(null);
      }
    } finally {
      setLoading(false);
    }
  }, [pageKey, cache]);

  const refetch = useCallback(() => {
    if (pageKey) {
      cache.delete(pageKey);
      fetchContent();
    }
  }, [pageKey, cache, fetchContent]);

  const hasContent = useCallback(() => {
    if (!content) return false;
    if (content.contentBlocks?.length > 0) return true;
    return !!(content.textContent || content.imageUrl || content.video ||
      content.textItems?.length > 0 || content.imageItems?.length > 0 || content.videoItems?.length > 0);
  }, [content]);

  useEffect(() => () => { if (abortRef.current) abortRef.current.abort(); }, []);

  return { content, loading, error, hasContent: hasContent(), refetch, fetchContent };
};
