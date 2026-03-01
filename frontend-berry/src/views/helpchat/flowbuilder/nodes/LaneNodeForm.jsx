import { useState, useEffect, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';

// icons
import { IconCategory } from '@tabler/icons-react';

// api
import api from 'services/api';

// ==============================|| LANE NODE FORM (Kanban) ||============================== //

const LaneNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();
  const [lanes, setLanes] = useState([]);
  const [loadingLanes, setLoadingLanes] = useState(true);

  // Backward compat: if laneId exists but method doesn't, add method: 'move'
  useEffect(() => {
    if (formData.laneId && !formData.method) {
      setFormData((prev) => ({ ...prev, method: 'move' }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Load lanes from API
  useEffect(() => {
    const fetchLanes = async () => {
      try {
        setLoadingLanes(true);
        const { data } = await api.get('/tag/kanban/');
        setLanes(data.lista || []);
      } catch (error) {
        console.error('Erro ao carregar lanes:', error);
        setLanes([]);
      } finally {
        setLoadingLanes(false);
      }
    };
    fetchLanes();
  }, []);

  // Get selected lane object
  const selectedLane = useMemo(() => {
    if (!formData.laneId || formData.laneId === 'default') return null;
    return lanes.find(l => l.id === formData.laneId) || null;
  }, [formData.laneId, lanes]);

  const handleLaneChange = (event, newValue) => {
    if (newValue === null) {
      // "Em aberto (Padrão)" selected
      setFormData({ 
        ...formData, 
        laneId: 'default',
        lane: null,
        method: 'move'
      });
    } else {
      setFormData({ 
        ...formData, 
        laneId: newValue?.id || null,
        lane: newValue,
        method: 'move'
      });
    }
  };

  // Options with default option
  const laneOptions = useMemo(() => {
    return [{ id: 'default', name: 'Em aberto (Padrão)', isDefault: true }, ...lanes];
  }, [lanes]);

  const selectedOption = useMemo(() => {
    if (formData.laneId === 'default') {
      return laneOptions[0];
    }
    return selectedLane;
  }, [formData.laneId, selectedLane, laneOptions]);

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />
      
      <Autocomplete
        options={laneOptions}
        value={selectedOption}
        onChange={handleLaneChange}
        getOptionLabel={(option) => option.name || ''}
        isOptionEqualToValue={(option, value) => option.id === value?.id}
        loading={loadingLanes}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Selecionar Lane"
            placeholder="Buscar lane..."
            slotProps={{
              input: {
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loadingLanes ? <CircularProgress color="inherit" size={20} /> : null}
                    {params.InputProps.endAdornment}
                  </>
                )
              }
            }}
          />
        )}
        renderOption={(props, option) => {
          const { key, ...otherProps } = props;
          return (
            <Box
              component="li"
              key={key}
              {...otherProps}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}
            >
              {option.isDefault ? (
                <IconCategory size={18} color={theme.palette.text.secondary} />
              ) : (
                <Box
                  sx={{
                    width: 16,
                    height: 16,
                    borderRadius: 1,
                    bgcolor: option.color || theme.palette.primary.main,
                    flexShrink: 0
                  }}
                />
              )}
              <Typography variant="body2">{option.name}</Typography>
            </Box>
          );
        }}
        noOptionsText="Nenhuma lane encontrada"
        loadingText="Carregando lanes..."
      />

      <Typography variant="caption" color="text.secondary">
        O ticket será movido para a lane selecionada no Kanban.
      </Typography>
    </Stack>
  );
};

export default LaneNodeForm;
