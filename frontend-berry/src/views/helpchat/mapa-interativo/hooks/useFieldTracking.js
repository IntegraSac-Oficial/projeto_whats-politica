import { useState, useCallback, useMemo } from 'react';
import { enqueueSnackbar } from 'notistack';
import api from 'services/api';

const LEADER_COLORS = [
  '#1976d2', '#e91e63', '#4caf50', '#ff9800', '#9c27b0',
  '#00bcd4', '#795548', '#607d8b', '#f44336', '#3f51b5'
];

export default function useFieldTracking() {
  const [records, setRecords] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchRecords = useCallback(async (params = {}) => {
    const sd = params.startDate || startDate;
    const ed = params.endDate || endDate;
    if (!sd || !ed) {
      enqueueSnackbar('Selecione o período para buscar registros de campo', { variant: 'warning' });
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const query = { startDate: sd, endDate: ed };
      if (params.userId || selectedUserId) {
        query.userId = params.userId || selectedUserId;
      }
      const res = await api.get('/geo-kpis/field-tracking', { params: query });
      const data = res.data || {};
      setRecords(data.records || []);
      setUsers((data.users || []).map((u, i) => ({
        ...u,
        color: u.color || LEADER_COLORS[i % LEADER_COLORS.length]
      })));
    } catch (err) {
      const msg = err?.response?.data?.message || 'Erro ao buscar registros de campo';
      setError(msg);
      enqueueSnackbar(msg, { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, selectedUserId]);

  // Group records into trails (LineString GeoJSON) per user in chronological order
  const trails = useMemo(() => {
    const grouped = {};
    records.forEach((r) => {
      const uid = r.userId;
      if (!grouped[uid]) grouped[uid] = [];
      grouped[uid].push(r);
    });

    return Object.entries(grouped).map(([userId, recs]) => {
      const sorted = [...recs].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      const userInfo = users.find((u) => String(u.userId) === String(userId));
      const color = userInfo?.color || LEADER_COLORS[0];
      const coordinates = sorted.map((r) => [r.longitude, r.latitude]);

      return {
        userId: Number(userId),
        userName: userInfo?.userName || `Usuário ${userId}`,
        color,
        geojson: {
          type: 'Feature',
          properties: {
            userId: Number(userId),
            userName: userInfo?.userName || `Usuário ${userId}`,
            color
          },
          geometry: {
            type: 'LineString',
            coordinates
          }
        }
      };
    });
  }, [records, users]);

  return {
    records,
    users,
    trails,
    loading,
    error,
    fetchRecords,
    selectedUserId,
    setSelectedUserId,
    startDate,
    setStartDate,
    endDate,
    setEndDate
  };
}
