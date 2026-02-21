import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Popover from '@mui/material/Popover';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Checkbox from '@mui/material/Checkbox';

// assets
import { IconFilter, IconX, IconRefresh, IconCheck } from '@tabler/icons-react';
import CloseIcon from '@mui/icons-material/Close';

// services
import api from 'services/api';

// ==============================|| TICKET FILTERS POPOVER ||============================== //

export default function TicketFiltersPopover({ anchorEl, open, onClose, filters, onFiltersChange }) {
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [connections, setConnections] = useState([]);
  
  // Local filter states
  const [selectedQueues, setSelectedQueues] = useState(filters.queueIds || []);
  const [selectedUsers, setSelectedUsers] = useState(filters.userIds || []);
  const [selectedConnections, setSelectedConnections] = useState(filters.connectionIds || []);
  const [selectedChannel, setSelectedChannel] = useState(filters.channel || '');

  // Fetch filter options
  useEffect(() => {
    const fetchOptions = async () => {
      if (!open) return;
      
      try {
        const [queuesRes, usersRes, connectionsRes] = await Promise.all([
          api.get('/queue'),
          api.get('/users'),
          api.get('/whatsapp')
        ]);
        
        setQueues(queuesRes.data || []);
        setUsers(usersRes.data?.users || []);
        setConnections(connectionsRes.data || []);
      } catch (err) {
        console.error('Error fetching filter options:', err);
      }
    };
    
    fetchOptions();
  }, [open]);

  // Update local states when filters prop changes
  useEffect(() => {
    setSelectedQueues(filters.queueIds || []);
    setSelectedUsers(filters.userIds || []);
    setSelectedConnections(filters.connectionIds || []);
    setSelectedChannel(filters.channel || '');
  }, [filters]);

  // Apply filters in real-time
  useEffect(() => {
    if (open) {
      onFiltersChange({
        queueIds: selectedQueues,
        userIds: selectedUsers,
        connectionIds: selectedConnections,
        channel: selectedChannel
      });
    }
  }, [selectedQueues, selectedUsers, selectedConnections, selectedChannel, open, onFiltersChange]);

  const handleClear = () => {
    setSelectedQueues([]);
    setSelectedUsers([]);
    setSelectedConnections([]);
    setSelectedChannel('');
  };

  const hasActiveFilters = 
    selectedQueues.length > 0 ||
    selectedUsers.length > 0 ||
    selectedConnections.length > 0 ||
    selectedChannel !== '';

  return (
    <Popover
      open={open}
      anchorEl={anchorEl}
      onClose={onClose}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      PaperProps={{
        sx: {
          width: 320,
          mt: 0.5,
          borderRadius: 2,
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
        }
      }}
    >
      {/* Header */}
      <Box sx={{ p: 2 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center">
            <IconFilter size={18} />
            <Typography variant="subtitle1" fontWeight={600}>
              Filtros
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5}>
            {hasActiveFilters && (
              <IconButton size="small" onClick={handleClear} sx={{ color: 'text.secondary' }}>
                <IconRefresh size={16} />
              </IconButton>
            )}
            <IconButton size="small" onClick={onClose} sx={{ color: 'text.secondary' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Stack>
        </Stack>
      </Box>

      <Divider />

      {/* Filters */}
      <Box sx={{ p: 2, maxHeight: 400, overflow: 'auto' }}>
        <Stack spacing={2.5}>
          {/* Channel Quick Filter */}
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', fontWeight: 600 }}>
              Canal
            </Typography>
            <ToggleButtonGroup
              value={selectedChannel}
              exclusive
              onChange={(_, value) => setSelectedChannel(value || '')}
              size="small"
              fullWidth
              sx={{
                '& .MuiToggleButton-root': {
                  py: 0.75,
                  fontSize: '0.75rem',
                  textTransform: 'none'
                }
              }}
            >
              <ToggleButton value="">Todos</ToggleButton>
              <ToggleButton value="whatsapp">WhatsApp</ToggleButton>
              <ToggleButton value="instagram">Instagram</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {/* Queues */}
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', fontWeight: 600 }}>
              Filas
            </Typography>
            <Autocomplete
              multiple
              size="small"
              options={queues}
              getOptionLabel={(option) => option.name}
              value={queues.filter(q => selectedQueues.includes(q.id))}
              onChange={(_, newValue) => setSelectedQueues(newValue.map(v => v.id))}
              disableCloseOnSelect
              renderInput={(params) => (
                <TextField {...params} placeholder="Selecione filas..." />
              )}
              renderOption={(props, option, { selected }) => (
                <li {...props} key={option.id}>
                  <Checkbox checked={selected} size="small" sx={{ mr: 1 }} />
                  <Box
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: option.color,
                      mr: 1
                    }}
                  />
                  <Typography variant="body2">{option.name}</Typography>
                </li>
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={option.id}
                    label={option.name}
                    size="small"
                    sx={{
                      bgcolor: option.color,
                      color: '#fff',
                      height: 22,
                      '& .MuiChip-deleteIcon': {
                        color: 'rgba(255,255,255,0.7)',
                        '&:hover': {
                          color: '#fff'
                        }
                      }
                    }}
                  />
                ))
              }
            />
          </Box>

          {/* Users */}
          <Box>
            <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', fontWeight: 600 }}>
              Atendentes
            </Typography>
            <Autocomplete
              multiple
              size="small"
              options={users}
              getOptionLabel={(option) => option.name}
              value={users.filter(u => selectedUsers.includes(u.id))}
              onChange={(_, newValue) => setSelectedUsers(newValue.map(v => v.id))}
              disableCloseOnSelect
              renderInput={(params) => (
                <TextField {...params} placeholder="Selecione atendentes..." />
              )}
              renderOption={(props, option, { selected }) => (
                <li {...props} key={option.id}>
                  <Checkbox checked={selected} size="small" sx={{ mr: 1 }} />
                  <Stack>
                    <Typography variant="body2">{option.name}</Typography>
                    <Typography variant="caption" color="textSecondary">
                      {option.email}
                    </Typography>
                  </Stack>
                </li>
              )}
              renderTags={(value, getTagProps) =>
                value.map((option, index) => (
                  <Chip
                    {...getTagProps({ index })}
                    key={option.id}
                    label={option.name}
                    size="small"
                  />
                ))
              }
            />
          </Box>

          {/* Connections */}
          {connections.length > 1 && (
            <Box>
              <Typography variant="caption" color="textSecondary" sx={{ mb: 1, display: 'block', fontWeight: 600 }}>
                Conexões
              </Typography>
              <Autocomplete
                multiple
                size="small"
                options={connections}
                getOptionLabel={(option) => option.name}
                value={connections.filter(c => selectedConnections.includes(c.id))}
                onChange={(_, newValue) => setSelectedConnections(newValue.map(v => v.id))}
                disableCloseOnSelect
                renderInput={(params) => (
                  <TextField {...params} placeholder="Selecione conexões..." />
                )}
                renderOption={(props, option, { selected }) => (
                  <li {...props} key={option.id}>
                    <Checkbox checked={selected} size="small" sx={{ mr: 1 }} />
                    <Typography variant="body2">{option.name}</Typography>
                  </li>
                )}
                renderTags={(value, getTagProps) =>
                  value.map((option, index) => (
                    <Chip
                      {...getTagProps({ index })}
                      key={option.id}
                      label={option.name}
                      size="small"
                    />
                  ))
                }
              />
            </Box>
          )}
        </Stack>
      </Box>

      {/* Footer with active filters count */}
      {hasActiveFilters && (
        <>
          <Divider />
          <Box sx={{ p: 1.5, bgcolor: 'primary.lighter' }}>
            <Stack direction="row" spacing={1} alignItems="center" justifyContent="center">
              <IconCheck size={14} style={{ color: 'var(--mui-palette-primary-main)' }} />
              <Typography variant="caption" color="primary" fontWeight={600}>
                Filtros aplicados em tempo real
              </Typography>
            </Stack>
          </Box>
        </>
      )}
    </Popover>
  );
}

TicketFiltersPopover.propTypes = {
  anchorEl: PropTypes.object,
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  filters: PropTypes.object,
  onFiltersChange: PropTypes.func.isRequired
};
