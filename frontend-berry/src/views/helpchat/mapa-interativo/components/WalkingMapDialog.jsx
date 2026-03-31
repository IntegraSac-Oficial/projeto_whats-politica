import { useState, useCallback, useEffect, useRef } from 'react';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// third-party
import { enqueueSnackbar } from 'notistack';
import L from 'leaflet';

// project imports
import useWalkingMapPDF from '../hooks/useWalkingMapPDF';

// assets
import { IconMap2, IconFileDescription } from '@tabler/icons-react';

const PIPELINE_STAGES = [
  { label: 'Todos', value: '' },
  { label: 'Novo Contato', value: 'Novo Contato' },
  { label: 'Primeiro Contato', value: 'Primeiro Contato' },
  { label: 'Em Relacionamento', value: 'Em Relacionamento' },
  { label: 'Engajado', value: 'Engajado' },
  { label: 'Conquistado', value: 'Conquistado' },
  { label: 'Fidelizado', value: 'Fidelizado' }
];

// ==============================|| WALKING MAP DIALOG ||============================== //

export default function WalkingMapDialog({ mapRef, contacts }) {
  const theme = useTheme();
  const [selectingArea, setSelectingArea] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pipelineFilter, setPipelineFilter] = useState('');
  const drawHandlerRef = useRef(null);

  // Filter contacts by pipeline stage before passing to hook
  const filteredByPipeline = pipelineFilter
    ? contacts.filter(c => {
        const stageName = c.pipelineStage?.name || c.pipelineStage || '';
        return stageName === pipelineFilter;
      })
    : contacts;

  const {
    selectedArea,
    setSelectedArea,
    filteredContacts,
    generatePDF,
    sortBy,
    setSortBy,
    title,
    setTitle,
    loading
  } = useWalkingMapPDF(filteredByPipeline);

  // Handle leaflet-draw area selection
  const handleStartSelection = useCallback(() => {
    const map = mapRef?.current;
    if (!map) {
      enqueueSnackbar('Ferramenta de desenho não disponível', { variant: 'warning' });
      return;
    }
    // Clear previous drawn layers
    map.eachLayer((layer) => {
      if (layer instanceof L.Polygon && !(layer instanceof L.Rectangle) && layer.options._walkingDraw) {
        map.removeLayer(layer);
      }
    });
    // Start leaflet-draw polygon drawing
    const handler = new L.Draw.Polygon(map, {
      shapeOptions: { color: '#3F51B5', weight: 2.5, fillColor: '#3F51B5', fillOpacity: 0.15, _walkingDraw: true }
    });
    handler.enable();
    drawHandlerRef.current = handler;
    setSelectingArea(true);
  }, [mapRef]);

  // Listen for L.Draw.Event.CREATED events
  useEffect(() => {
    const map = mapRef?.current;
    if (!map || !selectingArea) return;

    const onDrawCreated = (e) => {
      const layer = e.layer;
      layer.options._walkingDraw = true;
      map.addLayer(layer);
      const geojson = layer.toGeoJSON();
      if (geojson.geometry?.type === 'Polygon') {
        setSelectedArea(geojson.geometry);
        setSelectingArea(false);
        setDialogOpen(true);
      }
    };

    map.on(L.Draw.Event.CREATED, onDrawCreated);
    return () => {
      map.off(L.Draw.Event.CREATED, onDrawCreated);
    };
  }, [mapRef, selectingArea, setSelectedArea]);

  const handleCancelSelection = useCallback(() => {
    const map = mapRef?.current;
    if (map) {
      // Remove walking draw layers
      map.eachLayer((layer) => {
        if (layer instanceof L.Polygon && layer.options._walkingDraw) {
          map.removeLayer(layer);
        }
      });
    }
    if (drawHandlerRef.current) {
      drawHandlerRef.current.disable();
      drawHandlerRef.current = null;
    }
    setSelectingArea(false);
    setSelectedArea(null);
  }, [mapRef, setSelectedArea]);

  const handleGenerate = useCallback(async () => {
    if (filteredContacts.length === 0) {
      enqueueSnackbar('Nenhum contato encontrado na área selecionada', { variant: 'warning' });
      return;
    }

    // Capture map image using html2canvas
    let mapImageDataURL = null;
    try {
      const map = mapRef?.current;
      if (map) {
        const container = map.getContainer();
        const html2canvas = (await import('html2canvas')).default;
        const canvas = await html2canvas(container, { useCORS: true, logging: false });
        mapImageDataURL = canvas.toDataURL('image/png');
      }
    } catch {
      // If canvas capture fails, PDF will be generated without image
    }

    await generatePDF(mapImageDataURL);
    setDialogOpen(false);
    handleCancelSelection();
  }, [filteredContacts, generatePDF, mapRef, handleCancelSelection]);

  const handleClose = useCallback(() => {
    setDialogOpen(false);
    handleCancelSelection();
  }, [handleCancelSelection]);

  return (
    <>
      {/* Trigger button */}
      {!selectingArea ? (
        <Button
          variant="contained"
          size="small"
          startIcon={<IconMap2 size={14} />}
          onClick={handleStartSelection}
          sx={{
            position: 'absolute',
            bottom: 16,
            left: 180,
            zIndex: 10,
            textTransform: 'none',
            bgcolor: alpha(theme.palette.secondary.main, 0.9),
            '&:hover': { bgcolor: theme.palette.secondary.main }
          }}
        >
          Gerar Mapa de Caminhada
        </Button>
      ) : (
        <Stack spacing={0.5} sx={{ position: 'absolute', bottom: 16, left: 180, zIndex: 10 }}>
          <Box sx={{
            bgcolor: 'rgba(0,0,0,0.7)', color: '#fff', px: 1.5, py: 0.5,
            borderRadius: 1, fontSize: '0.75rem', textAlign: 'center'
          }}>
            Desenhe uma área retangular no mapa para selecionar os contatos.
          </Box>
          <Button variant="contained" size="small" color="error" onClick={handleCancelSelection} sx={{ textTransform: 'none' }}>
            Cancelar Seleção
          </Button>
        </Stack>
      )}

      {/* Configuration dialog */}
      <Dialog open={dialogOpen} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          <Stack direction="row" spacing={1} alignItems="center">
            <IconFileDescription size={20} />
            <span>Configurar Mapa de Caminhada</span>
          </Stack>
        </DialogTitle>
        <Divider />
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            {/* Title */}
            <TextField
              label="Título do Mapa"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              size="small"
              fullWidth
            />

            {/* Pipeline filter */}
            <TextField
              select
              label="Filtrar por Estágio do Pipeline"
              value={pipelineFilter}
              onChange={(e) => setPipelineFilter(e.target.value)}
              size="small"
              fullWidth
            >
              {PIPELINE_STAGES.map(s => (
                <MenuItem key={s.value} value={s.value}>{s.label}</MenuItem>
              ))}
            </TextField>

            {/* Sort order */}
            <TextField
              select
              label="Ordenação dos Contatos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              size="small"
              fullWidth
            >
              <MenuItem value="street">Por Rua (Alfabético)</MenuItem>
              <MenuItem value="proximity">Por Proximidade</MenuItem>
            </TextField>

            {/* Summary */}
            <Box sx={{
              p: 2, borderRadius: 1, bgcolor: alpha(theme.palette.primary.main, 0.06),
              border: `1px solid ${alpha(theme.palette.primary.main, 0.15)}`
            }}>
              <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 0.5 }}>
                Resumo
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {filteredContacts.length > 0
                  ? `${filteredContacts.length} contato(s) encontrado(s) na área selecionada.`
                  : 'Nenhum contato encontrado na área selecionada.'}
              </Typography>
            </Box>

            {filteredContacts.length === 0 && selectedArea && (
              <Typography variant="body2" color="warning.main" sx={{ fontStyle: 'italic' }}>
                Não há contatos na área selecionada{pipelineFilter ? ` com o estágio "${pipelineFilter}"` : ''}. Ajuste a área ou o filtro de pipeline.
              </Typography>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleClose} disabled={loading}>Cancelar</Button>
          <Button
            variant="contained"
            onClick={handleGenerate}
            disabled={loading || filteredContacts.length === 0}
            startIcon={loading ? <CircularProgress size={16} /> : <IconFileDescription size={16} />}
          >
            {loading ? 'Gerando...' : 'Gerar PDF'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
