import { useState, useEffect, useCallback, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// third-party
import { enqueueSnackbar } from 'notistack';

// project imports
import api from 'services/api';

// ==============================|| SIMULADOR ELEITORAL ||============================== //

/**
 * Returns a color based on deficit percentage:
 * - Red (>50%), Yellow (20-50%), Green (≤20%)
 */
function getDeficitColor(deficitPercentage) {
  if (deficitPercentage > 50) return '#f44336'; // red
  if (deficitPercentage > 20) return '#ff9800'; // yellow/orange
  return '#4caf50'; // green
}

export default function SimuladorEleitoral({ open, onClose, mapRef }) {
  const theme = useTheme();
  const [targetVotes, setTargetVotes] = useState('');
  const [seats, setSeats] = useState('');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const debounceRef = useRef(null);
  const layerAdded = useRef(false);

  // Fetch simulation data from backend
  const fetchSimulation = useCallback(async (tv, s) => {
    const numTarget = Number(tv);
    const numSeats = Number(s);
    if (!numTarget || !numSeats || numTarget <= 0 || numSeats <= 0) return;

    setLoading(true);
    try {
      const res = await api.get('/geo-kpis/electoral-simulation', {
        params: { targetVotes: numTarget, seats: numSeats }
      });
      setData(res.data || null);
    } catch (err) {
      const msg = err?.response?.data?.message || 'Erro ao buscar simulação eleitoral';
      enqueueSnackbar(msg, { variant: 'error' });
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced recalculation when inputs change
  useEffect(() => {
    if (!open) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSimulation(targetVotes, seats);
    }, 500);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [targetVotes, seats, open, fetchSimulation]);

  // Render fill layer on map with deficit colors
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || !data || !data.neighborhoods || data.neighborhoods.length === 0) {
      removeMapLayer(map);
      return;
    }

    // Build GeoJSON features from neighborhoods (using centroid-based circles as placeholder polygons)
    const features = data.neighborhoods
      .filter((n) => n.polygon)
      .map((n) => ({
        type: 'Feature',
        properties: {
          neighborhood: n.neighborhood,
          deficit: n.deficit,
          deficitPercentage: n.deficitPercentage,
          currentContacts: n.currentContacts,
          proportionalTarget: n.proportionalTarget,
          color: getDeficitColor(n.deficitPercentage)
        },
        geometry: n.polygon
      }));

    const geojson = { type: 'FeatureCollection', features };

    try {
      if (map.getSource('simulador-eleitoral-source')) {
        map.getSource('simulador-eleitoral-source').setData(geojson);
      } else {
        map.addSource('simulador-eleitoral-source', { type: 'geojson', data: geojson });
        map.addLayer({
          id: 'simulador-eleitoral-fill',
          type: 'fill',
          source: 'simulador-eleitoral-source',
          paint: {
            'fill-color': ['get', 'color'],
            'fill-opacity': 0.5
          }
        });
        map.addLayer({
          id: 'simulador-eleitoral-outline',
          type: 'line',
          source: 'simulador-eleitoral-source',
          paint: {
            'line-color': '#333',
            'line-width': 1
          }
        });
        layerAdded.current = true;
      }
    } catch (e) {
      // Map may not be ready
    }
  }, [data, mapRef]);

  // Cleanup map layers on close
  useEffect(() => {
    if (!open) {
      const map = mapRef?.current;
      removeMapLayer(map);
    }
  }, [open, mapRef]);

  function removeMapLayer(map) {
    if (!map) return;
    try {
      if (map.getLayer('simulador-eleitoral-fill')) map.removeLayer('simulador-eleitoral-fill');
      if (map.getLayer('simulador-eleitoral-outline')) map.removeLayer('simulador-eleitoral-outline');
      if (map.getSource('simulador-eleitoral-source')) map.removeSource('simulador-eleitoral-source');
      layerAdded.current = false;
    } catch (e) {
      // ignore
    }
  }

  const handleClose = () => {
    setData(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>Simulador Eleitoral</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Meta de Votos"
              type="number"
              value={targetVotes}
              onChange={(e) => setTargetVotes(e.target.value)}
              fullWidth
              size="small"
              inputProps={{ min: 1 }}
            />
            <TextField
              label="Cadeiras Disputadas"
              type="number"
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              fullWidth
              size="small"
              inputProps={{ min: 1 }}
            />
          </Stack>

          {loading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
              <CircularProgress size={28} />
            </Box>
          )}

          {data && !loading && (
            <>
              <Divider />
              <Typography variant="subtitle1" fontWeight={600}>Resumo</Typography>
              <Stack direction="row" spacing={3} flexWrap="wrap">
                <Box>
                  <Typography variant="caption" color="text.secondary">Meta Total</Typography>
                  <Typography variant="h6">{data.targetVotes?.toLocaleString('pt-BR')}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Contatos Atuais</Typography>
                  <Typography variant="h6">{data.totalContacts?.toLocaleString('pt-BR')}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Déficit Global</Typography>
                  <Typography variant="h6" color={data.globalDeficit > 0 ? 'error' : 'success.main'}>
                    {data.globalDeficit?.toLocaleString('pt-BR')}
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Quociente</Typography>
                  <Typography variant="h6">{data.quotient?.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}</Typography>
                </Box>
              </Stack>

              {data.top10Deficit && data.top10Deficit.length > 0 && (
                <>
                  <Divider />
                  <Typography variant="subtitle1" fontWeight={600}>Top 10 Bairros com Maior Déficit</Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>#</TableCell>
                          <TableCell>Bairro</TableCell>
                          <TableCell align="right">Déficit</TableCell>
                          <TableCell align="right">Déficit %</TableCell>
                          <TableCell align="center">Status</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {data.top10Deficit.map((row, idx) => (
                          <TableRow key={row.neighborhood || idx}>
                            <TableCell>{idx + 1}</TableCell>
                            <TableCell>{row.neighborhood}</TableCell>
                            <TableCell align="right">{row.deficit?.toLocaleString('pt-BR')}</TableCell>
                            <TableCell align="right">{row.deficitPercentage?.toFixed(1)}%</TableCell>
                            <TableCell align="center">
                              <Box
                                sx={{
                                  width: 16,
                                  height: 16,
                                  borderRadius: '50%',
                                  bgcolor: getDeficitColor(row.deficitPercentage),
                                  display: 'inline-block'
                                }}
                              />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </>
              )}
            </>
          )}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}
