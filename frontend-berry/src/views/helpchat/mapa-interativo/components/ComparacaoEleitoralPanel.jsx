import { useState, useEffect, useCallback, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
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

// assets
import { IconX } from '@tabler/icons-react';

// project imports
import api from 'services/api';
import useElectoralComparison from '../hooks/useElectoralComparison';

// ==============================|| COMPARACAO ELEITORAL PANEL ||============================== //

const DRAWER_WIDTH = 380;

// Generate year options (last 20 years)
const currentYear = new Date().getFullYear();
const YEAR_OPTIONS = Array.from({ length: 20 }, (_, i) => currentYear - i);

export default function ComparacaoEleitoralPanel({ open, onClose, mapRef }) {
  const theme = useTheme();
  const {
    year, setYear,
    candidateIds, setCandidateIds,
    data, loading, error,
    fetchComparison,
    zonesGeoJSON
  } = useElectoralComparison();

  const [candidates, setCandidates] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [selectedPopup, setSelectedPopup] = useState(null);
  const popupRef = useRef(null);
  const layerAdded = useRef(false);

  // Fetch available candidates when year changes
  useEffect(() => {
    if (!open || !year) return;
    setLoadingCandidates(true);
    api.get('/geo-kpis/electoral-comparison', { params: { year, candidateIds: '' } })
      .then((res) => {
        setCandidates(res.data?.candidates || []);
      })
      .catch(() => {
        setCandidates([]);
      })
      .finally(() => setLoadingCandidates(false));
  }, [year, open]);

  // Fetch comparison when candidates are selected
  const handleCompare = useCallback(() => {
    if (candidateIds.length === 0) {
      enqueueSnackbar('Selecione pelo menos um candidato', { variant: 'warning' });
      return;
    }
    fetchComparison({ year, candidateIds });
  }, [year, candidateIds, fetchComparison]);

  // Render zone polygons on map colored by winner
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || !zonesGeoJSON) {
      removeMapLayers(map);
      return;
    }

    try {
      if (map.getSource('comparacao-eleitoral-source')) {
        map.getSource('comparacao-eleitoral-source').setData(zonesGeoJSON);
      } else {
        map.addSource('comparacao-eleitoral-source', { type: 'geojson', data: zonesGeoJSON });
        map.addLayer({
          id: 'comparacao-eleitoral-fill',
          type: 'fill',
          source: 'comparacao-eleitoral-source',
          paint: {
            'fill-color': ['get', 'winnerColor'],
            'fill-opacity': 0.5
          }
        });
        map.addLayer({
          id: 'comparacao-eleitoral-outline',
          type: 'line',
          source: 'comparacao-eleitoral-source',
          paint: {
            'line-color': '#333',
            'line-width': 1.5
          }
        });
        map.addLayer({
          id: 'comparacao-eleitoral-label',
          type: 'symbol',
          source: 'comparacao-eleitoral-source',
          layout: {
            'text-field': ['concat', ['get', 'zoneName'], '\n', ['get', 'winnerName']],
            'text-size': 11,
            'text-allow-overlap': false
          },
          paint: {
            'text-color': '#222',
            'text-halo-color': '#fff',
            'text-halo-width': 1
          }
        });
        layerAdded.current = true;

        // Click handler for popup with detailed vote table
        map.on('click', 'comparacao-eleitoral-fill', (e) => {
          if (e.features && e.features.length > 0) {
            const props = e.features[0].properties;
            let results = props.results;
            if (typeof results === 'string') {
              try { results = JSON.parse(results); } catch { results = []; }
            }
            setSelectedPopup({
              zoneName: props.zoneName,
              results: results || [],
              lngLat: e.lngLat
            });
          }
        });
      }
    } catch (e) {
      // Map may not be ready
    }
  }, [zonesGeoJSON, mapRef]);

  // Cleanup on close
  useEffect(() => {
    if (!open) {
      const map = mapRef?.current;
      removeMapLayers(map);
      setSelectedPopup(null);
    }
  }, [open, mapRef]);

  function removeMapLayers(map) {
    if (!map) return;
    try {
      if (map.getLayer('comparacao-eleitoral-fill')) map.removeLayer('comparacao-eleitoral-fill');
      if (map.getLayer('comparacao-eleitoral-outline')) map.removeLayer('comparacao-eleitoral-outline');
      if (map.getLayer('comparacao-eleitoral-label')) map.removeLayer('comparacao-eleitoral-label');
      if (map.getSource('comparacao-eleitoral-source')) map.removeSource('comparacao-eleitoral-source');
      layerAdded.current = false;
    } catch (e) {
      // ignore
    }
  }

  const handleClose = () => {
    setSelectedPopup(null);
    onClose();
  };

  const noDataForYear = data && data.zones && data.zones.length === 0;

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
        <Typography variant="h5">Comparação Eleitoral</Typography>
        <IconButton onClick={handleClose} size="small">
          <IconX size={18} />
        </IconButton>
      </Stack>

      <Stack spacing={2}>
        <Autocomplete
          options={YEAR_OPTIONS}
          value={year}
          onChange={(_, val) => setYear(val)}
          getOptionLabel={(opt) => String(opt)}
          renderInput={(params) => <TextField {...params} label="Ano da Eleição" size="small" />}
          disableClearable
        />

        <Autocomplete
          multiple
          options={candidates}
          loading={loadingCandidates}
          value={candidates.filter((c) => candidateIds.includes(c.id))}
          onChange={(_, val) => setCandidateIds(val.map((v) => v.id))}
          getOptionLabel={(opt) => `${opt.candidateName} (${opt.partyName})`}
          isOptionEqualToValue={(opt, val) => opt.id === val.id}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Candidatos"
              size="small"
              placeholder="Selecione candidatos..."
              InputProps={{
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loadingCandidates ? <CircularProgress size={18} /> : null}
                    {params.InputProps.endAdornment}
                  </>
                )
              }}
            />
          )}
        />

        <Button
          variant="contained"
          onClick={handleCompare}
          disabled={loading || candidateIds.length === 0}
          fullWidth
        >
          {loading ? <CircularProgress size={20} sx={{ mr: 1 }} /> : null}
          Comparar
        </Button>

        {noDataForYear && (
          <Box sx={{ p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
            <Typography variant="body2" color="warning.dark">
              Não há dados eleitorais disponíveis para o ano {year}.
            </Typography>
          </Box>
        )}

        {/* Popup detail table */}
        {selectedPopup && (
          <>
            <Divider />
            <Typography variant="subtitle1" fontWeight={600}>
              {selectedPopup.zoneName}
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Candidato</TableCell>
                    <TableCell align="right">Votos</TableCell>
                    <TableCell align="right">%</TableCell>
                    <TableCell align="right">Dif.</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {selectedPopup.results.map((r) => (
                    <TableRow key={r.candidateId}>
                      <TableCell>{r.candidateName}</TableCell>
                      <TableCell align="right">{r.votes?.toLocaleString('pt-BR')}</TableCell>
                      <TableCell align="right">{r.percentage?.toFixed(1)}%</TableCell>
                      <TableCell align="right">
                        {r.differenceFromReference > 0 ? '+' : ''}
                        {r.differenceFromReference?.toFixed(1)}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </Stack>
    </Drawer>
  );
}
