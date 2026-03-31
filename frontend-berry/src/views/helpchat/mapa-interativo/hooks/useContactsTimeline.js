import { useState, useCallback, useMemo } from 'react';
import { enqueueSnackbar } from 'notistack';
import api from 'services/api';

export default function useContactsTimeline() {
  const [snapshots, setSnapshots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(-1); // -1 means "last" (current month)

  const fetchTimeline = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/geo-kpis/contacts-timeline');
      const data = res.data || {};
      const snaps = data.snapshots || [];
      setSnapshots(snaps);
      // Initial position = last snapshot (current month)
      setCurrentIndex(snaps.length > 0 ? snaps.length - 1 : 0);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Erro ao buscar timeline de contatos';
      setError(msg);
      enqueueSnackbar(msg, { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  const currentSnapshot = useMemo(() => {
    if (snapshots.length === 0) return null;
    const idx = Math.min(Math.max(currentIndex, 0), snapshots.length - 1);
    return snapshots[idx] || null;
  }, [snapshots, currentIndex]);

  const totalContacts = useMemo(() => {
    if (!currentSnapshot) return 0;
    return currentSnapshot.cumulativeCount || 0;
  }, [currentSnapshot]);

  return {
    snapshots,
    loading,
    error,
    currentIndex,
    setCurrentIndex,
    currentSnapshot,
    totalContacts,
    fetchTimeline
  };
}
