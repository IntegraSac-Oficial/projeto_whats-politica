import { useState, useCallback, useMemo } from 'react';
import { enqueueSnackbar } from 'notistack';
import api from 'services/api';

export default function useElectoralComparison() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [candidateIds, setCandidateIds] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchComparison = useCallback(async (params = {}) => {
    const y = params.year || year;
    const ids = params.candidateIds || candidateIds;
    if (!y || !ids || ids.length === 0) {
      enqueueSnackbar('Selecione o ano e pelo menos um candidato', { variant: 'warning' });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/geo-kpis/electoral-comparison', {
        params: { year: y, candidateIds: ids.join(',') }
      });
      setData(res.data || null);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Erro ao buscar comparação eleitoral';
      setError(msg);
      enqueueSnackbar(msg, { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [year, candidateIds]);

  // Prepare GeoJSON FeatureCollection for rendering colored polygons by winner
  const zonesGeoJSON = useMemo(() => {
    if (!data || !data.zones || data.zones.length === 0) return null;
    const candidates = data.candidates || [];
    const features = data.zones
      .filter((z) => z.polygon)
      .map((zone) => {
        const winner = candidates.find((c) => c.id === zone.winnerId);
        return {
          type: 'Feature',
          properties: {
            zoneId: zone.zoneId,
            zoneName: zone.zoneName,
            winnerId: zone.winnerId,
            winnerName: winner?.candidateName || '',
            winnerColor: winner?.color || '#9e9e9e',
            results: zone.results
          },
          geometry: zone.polygon
        };
      });

    return {
      type: 'FeatureCollection',
      features
    };
  }, [data]);

  return {
    year,
    setYear,
    candidateIds,
    setCandidateIds,
    data,
    loading,
    error,
    fetchComparison,
    zonesGeoJSON
  };
}
