import { useState, useEffect, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';

// icons
import { IconGitBranch } from '@tabler/icons-react';

// api
import api from 'services/api';

// ==============================|| CALL FLOW NODE FORM ||============================== //

const CallFlowNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();
  const [flows, setFlows] = useState([]);
  const [loadingFlows, setLoadingFlows] = useState(true);

  // Load flows from API
  useEffect(() => {
    const fetchFlows = async () => {
      try {
        setLoadingFlows(true);
        const { data } = await api.get('/flowbuilder');
        setFlows(data.flows || data || []);
      } catch (error) {
        console.error('Erro ao carregar fluxos:', error);
        setFlows([]);
      } finally {
        setLoadingFlows(false);
      }
    };
    fetchFlows();
  }, []);

  // Backward compat: if flowId is a string, convert to number
  useEffect(() => {
    if (formData.flowId && typeof formData.flowId === 'string') {
      setFormData(prev => ({ ...prev, flowId: Number(prev.flowId) }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Get selected flow object
  const selectedFlow = useMemo(() => {
    if (!formData.flowId) return null;
    const numericId = typeof formData.flowId === 'string' ? Number(formData.flowId) : formData.flowId;
    return flows.find(f => f.id === numericId) || null;
  }, [formData.flowId, flows]);

  const handleFlowChange = (event, newValue) => {
    setFormData({ 
      ...formData, 
      flowId: newValue?.id ? Number(newValue.id) : null,
      flowName: newValue?.name || '',
      flow: newValue
    });
  };

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />
      
      <Autocomplete
        options={flows}
        value={selectedFlow}
        onChange={handleFlowChange}
        getOptionLabel={(option) => option.name || ''}
        isOptionEqualToValue={(option, value) => option.id === value?.id}
        loading={loadingFlows}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Selecionar Fluxo"
            placeholder="Buscar fluxo..."
            slotProps={{
              input: {
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loadingFlows ? <CircularProgress color="inherit" size={20} /> : null}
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
              sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
            >
              <Stack direction="row" alignItems="center" spacing={1}>
                <IconGitBranch size={18} color={theme.palette.primary.main} />
                <Typography variant="body2">{option.name}</Typography>
              </Stack>
              <Chip 
                label={option.isActive ? 'Ativo' : 'Inativo'} 
                size="small" 
                color={option.isActive ? 'success' : 'default'}
                sx={{ height: 20, fontSize: '0.65rem' }}
              />
            </Box>
          );
        }}
        noOptionsText="Nenhum fluxo encontrado"
        loadingText="Carregando fluxos..."
      />

      <TextField
        fullWidth
        multiline
        rows={2}
        label="Descrição (opcional)"
        value={formData.description || ''}
        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
        placeholder="Descreva o propósito desta chamada de fluxo..."
      />

      <Typography variant="caption" color="text.secondary">
        O fluxo selecionado será executado quando este nó for atingido.
      </Typography>
    </Stack>
  );
};

export default CallFlowNodeForm;
