import { useState, useEffect, useCallback, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import FormControlLabel from '@mui/material/FormControlLabel';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// third-party
import { enqueueSnackbar } from 'notistack';

// assets
import { IconX } from '@tabler/icons-react';

// project imports
import useFieldTracking from '../hooks/useFieldTracking';

// ==============================|| FIELD TRACKING PANEL ||============================== //

const DRAWER_WIDTH = 360;

export default function FieldTrackingPanel({ open, onClose, mapRef }) {
  const theme = useTheme();
  const {
    records, users, trails,
    loading, error,
    fetchRecords,
    selectedUserId, setSelectedUserId,
    startDate, setStartDate,
    endDate, setEndDate
  } = useFieldTracking();

  const [coverageMode, setCoverageMode] = useState(false);
  const layersAdded = useRef(false);

  const handleSearch = useCallback(() => {
    if (!startDate || !endDate) {
      enqueueSnackbar('Selecione o período para buscar registros', { variant: 'warning' });
      return;
    }
    fetchRecords({ startDate, endDate, userId: selectedUserId });
  }, [startDate, endDate, selectedUserId, fetchRecords]);

  // Render trails as line layers on the map
  useEffect(() => {
    const map = mapRef?.current;
    if (!map) return;

    // Remove previous layers
    removeMapLayers(map);

    if (!trails || trails.length === 0) return;

    if (coverageMode) {
      // Heatmap mode: render all records as a heatmap
      const heatPoints = {
        type: 'FeatureCollection',
        features: records.map((r) => ({
          type: 'Feature',
          properties: { weight: 1 },
          geometry: { type: 'Point', coordinates: [r.longitude, r.latitude] }
        }))
      };

      try {
        map.addSource('field-tracking-heatmap-source', { type: 'geojson', data: heatPoints });
        map.addLayer({
          id: 'field-tracking-heatmap',
          type: 'heatmap',
          source: 'field-tracking-heatmap-source',
          paint: {
            'heatmap-weight': 1,
            'heatmap-intensity': 1,
            'heatmap-radius': 30,
            'heatmap-color': [
              'interpolate', ['linear'], ['heatmap-density'],
              0, 'rgba(244,67,54,0)',
              0.2, 'rgba(244,67,54,0.4)',
              0.4, 'rgba(255,152,0,0.6)',
              0.6, 'rgba(255,235,59,0.7)',
              0.8, 'rgba(76,175,80,0.8)',
              1, 'rgba(76,175,80,1)'
            ],
            'heatmap-opacity': 0.7
          }
        });
        layersAdded.current = true;
      } catch (e) {
        // Map may not be ready
      }
    } else {
      // Trail mode: render colored lines per leader
      try {
        trails.forEach((trail) => {
          const sourceId = `field-trail-${trail.userId}`;
          const layerId = `field-trail-line-${trail.userId}`;

          if (trail.geojson.geometry.coordinates.length < 2) return;

          map.addSource(sourceId, { type: 'geojson', data: trail.geojson });
          map.addLayer({
            id: layerId,
            type: 'line',
            source: sourceId,
            paint: {
              'line-color': trail.color,
              'line-width': 3,
              'line-opacity': 0.8
            },
            layout: {
              'line-cap': 'round',
              'line-join': 'round'
            }
          });
        });
        layersAdded.current = true;
      } catch (e) {
        // Map may not be ready
      }
    }
  }, [trails, records, coverageMode, mapRef]);

  // Cleanup on close
  useEffect(() => {
    if (!open) {
      const map = mapRef?.current;
      removeMapLayers(map);
    }
  }, [open, mapRef]);

  function removeMapLayers(map) {
    if (!map || !layersAdded.current) return;
    try {
      // Remove heatmap
      if (map.getLayer('field-tracking-heatmap')) map.removeLayer('field-tracking-heatmap');
      if (map.getSource('field-tracking-heatmap-source')) map.removeSource('field-tracking-heatmap-source');

      // Remove trail layers
      if (trails) {
        trails.forEach((trail) => {
          const layerId = `field-trail-line-${trail.userId}`;
          const sourceId = `field-trail-${trail.userId}`;
          if (map.getLayer(layerId)) map.removeLayer(layerId);
          if (map.getSource(sourceId)) map.removeSource(sourceId);
        });
      }
      layersAdded.current = false;
    } catch (e) {
      // ignore
    }
  }

  const handleClose = () => {
    onClose();
  };

  const noRecords = !loading && records.length === 0 && startDate && endDate;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={handleClose}
      variant="persistent"
      sx={{
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          p: 2,
          boxSizing: 'border-box'
        }
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="h5">Equipes de Campo</Typography>
        <IconButton onClick={handleClose} size="small">
          <IconX size={18} />
        </IconButton>
      </Stack>

      <Stack spacing={2}>
        <TextField
          label="Data Início"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          size="small"
          fullWidth
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          label="Data Fim"
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          size="small"
          fullWidth
          InputLabelProps={{ shrink: true }}
        />

        <TextField
          select
          label="Líder"
          value={selectedUserId || ''}
          onChange={(e) => setSelectedUserId(e.target.value || null)}
          size="small"
          fullWidth
        >
          <MenuItem value="">Todos</MenuItem>
          {users.map((u) => (
            <MenuItem key={u.userId} value={u.userId}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: u.color }} />
                <span>{u.userName}</span>
              </Stack>
            </MenuItem>
          ))}
        </TextField>

        <Button
          variant="contained"
          onClick={handleSearch}
          disabled={loading || !startDate || !endDate}
          fullWidth
        >
          {loading ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
          Buscar Registros
        </Button>

        <Divider />

        <FormControlLabel
          control={
            <Switch
              checked={coverageMode}
              onChange={(e) => setCoverageMode(e.target.checked)}
              disabled={records.length === 0}
            />
          }
          label="Modo Cobertura (Heatmap)"
        />

        {noRecords && (
          <Box sx={{ p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
            <Typography variant="body2" color="info.dark">
              Nenhum registro de campo encontrado para o período selecionado.
            </Typography>
          </Box>
        )}

        {records.length > 0 && (
          <Typography variant="body2" color="text.secondary">
            {records.length} registro(s) de {users.length} líder(es)
          </Typography>
        )}

        {/* Legend for trail colors */}
        {!coverageMode && users.length > 0 && records.length > 0 && (
          <>
            <Divider />
            <Typography variant="subtitle2">Legenda</Typography>
            <Stack spacing={0.5}>
              {users.map((u) => (
                <Stack key={u.userId} direction="row" alignItems="center" spacing={1}>
                  <Box sx={{ width: 16, height: 4, bgcolor: u.color, borderRadius: 1 }} />
                  <Typography variant="caption">{u.userName}</Typography>
                </Stack>
              ))}
            </Stack>
          </>
        )}
      </Stack>
    </Drawer>
  );
}
