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
import { IconUserCircle } from '@tabler/icons-react';

// api
import api from 'services/api';

// ==============================|| TICKET NODE FORM (Departamento) ||============================== //

const TicketNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [loadingQueues, setLoadingQueues] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Load queues and users from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingQueues(true);
        setLoadingUsers(true);
        
        const [queuesRes, usersRes] = await Promise.all([
          api.get('/queue'),
          api.get('/users/list')
        ]);
        
        setQueues(queuesRes.data || []);
        setUsers(usersRes.data || []);
      } catch (error) {
        console.error('Erro ao carregar dados:', error);
        setQueues([]);
        setUsers([]);
      } finally {
        setLoadingQueues(false);
        setLoadingUsers(false);
      }
    };
    fetchData();
  }, []);

  // Get selected queue object
  const selectedQueue = useMemo(() => {
    if (!formData.queueId) return null;
    return queues.find(q => q.id === formData.queueId) || null;
  }, [formData.queueId, queues]);

  // Get selected user object
  const selectedUser = useMemo(() => {
    if (!formData.userId || formData.userId === 'none') return null;
    return users.find(u => u.id === formData.userId) || null;
  }, [formData.userId, users]);

  const handleQueueChange = (event, newValue) => {
    setFormData({ 
      ...formData, 
      queueId: newValue?.id || null,
      queue: newValue // Store full queue object for reference
    });
  };

  const handleUserChange = (event, newValue) => {
    setFormData({ 
      ...formData, 
      userId: newValue?.id || null,
      user: newValue // Store full user object for reference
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
        options={queues}
        value={selectedQueue}
        onChange={handleQueueChange}
        getOptionLabel={(option) => option.name || ''}
        isOptionEqualToValue={(option, value) => option.id === value?.id}
        loading={loadingQueues}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Selecionar Fila"
            placeholder="Buscar fila..."
            slotProps={{
              input: {
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loadingQueues ? <CircularProgress color="inherit" size={20} /> : null}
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
              <Box
                sx={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  bgcolor: option.color,
                  flexShrink: 0
                }}
              />
              <Typography variant="body2">{option.name}</Typography>
            </Box>
          );
        }}
        noOptionsText="Nenhuma fila encontrada"
        loadingText="Carregando filas..."
      />

      <Autocomplete
        options={users}
        value={selectedUser}
        onChange={handleUserChange}
        getOptionLabel={(option) => option.name || ''}
        isOptionEqualToValue={(option, value) => option.id === value?.id}
        loading={loadingUsers}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Selecionar Atendente (opcional)"
            placeholder="Buscar atendente..."
            slotProps={{
              input: {
                ...params.InputProps,
                endAdornment: (
                  <>
                    {loadingUsers ? <CircularProgress color="inherit" size={20} /> : null}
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
              <IconUserCircle size={18} />
              <Typography variant="body2">{option.name}</Typography>
            </Box>
          );
        }}
        noOptionsText="Nenhum atendente encontrado"
        loadingText="Carregando atendentes..."
      />

      <Typography variant="caption" color="text.secondary">
        O ticket será transferido para a fila selecionada.
        {selectedUser && ` O atendente ${selectedUser.name} será atribuído ao ticket.`}
      </Typography>
    </Stack>
  );
};

export default TicketNodeForm;
