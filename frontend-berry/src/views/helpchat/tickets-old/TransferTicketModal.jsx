import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';
import Typography from '@mui/material/Typography';

// services
import api from 'services/api';

// ==============================|| TRANSFER TICKET MODAL ||============================== //

export default function TransferTicketModal({ open, onClose, ticket }) {
  const [loading, setLoading] = useState(false);
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedQueue, setSelectedQueue] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);

  // Fetch queues
  useEffect(() => {
    const fetchQueues = async () => {
      try {
        const { data } = await api.get('/queue');
        setQueues(data);
      } catch (err) {
        console.error('Error fetching queues:', err);
      }
    };
    if (open) {
      fetchQueues();
    }
  }, [open]);

  // Fetch users when queue changes
  useEffect(() => {
    const fetchUsers = async () => {
      if (!selectedQueue) {
        setUsers([]);
        return;
      }
      try {
        const { data } = await api.get('/users', {
          params: { queueIds: JSON.stringify([selectedQueue]) }
        });
        setUsers(data.users || []);
      } catch (err) {
        console.error('Error fetching users:', err);
      }
    };
    fetchUsers();
  }, [selectedQueue]);

  const handleTransfer = async () => {
    if (!selectedQueue && !selectedUser) return;

    setLoading(true);
    try {
      await api.put(`/tickets/${ticket.id}`, {
        queueId: selectedQueue || ticket.queueId,
        userId: selectedUser?.id || null,
        status: selectedUser ? 'open' : 'pending'
      });
      onClose();
    } catch (err) {
      console.error('Error transferring ticket:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedQueue('');
    setSelectedUser(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>
      <DialogTitle>Transferir Atendimento</DialogTitle>
      <DialogContent>
        <Stack spacing={3} sx={{ mt: 1 }}>
          <Typography variant="body2" color="textSecondary">
            Selecione a fila e/ou o atendente para transferir o ticket #{ticket?.id}
          </Typography>

          <FormControl fullWidth>
            <InputLabel>Fila</InputLabel>
            <Select
              value={selectedQueue}
              onChange={(e) => {
                setSelectedQueue(e.target.value);
                setSelectedUser(null);
              }}
              label="Fila"
            >
              <MenuItem value="">
                <em>Manter fila atual</em>
              </MenuItem>
              {queues.map((queue) => (
                <MenuItem key={queue.id} value={queue.id}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        backgroundColor: queue.color
                      }}
                    />
                    <span>{queue.name}</span>
                  </Stack>
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <Autocomplete
            options={users}
            getOptionLabel={(option) => option.name || ''}
            value={selectedUser}
            onChange={(_, newValue) => setSelectedUser(newValue)}
            renderInput={(params) => (
              <TextField {...params} label="Atendente (opcional)" />
            )}
            renderOption={(props, option) => (
              <li {...props} key={option.id}>
                <Stack>
                  <Typography variant="body2">{option.name}</Typography>
                  <Typography variant="caption" color="textSecondary">
                    {option.email}
                  </Typography>
                </Stack>
              </li>
            )}
            noOptionsText="Nenhum atendente encontrado"
            disabled={!selectedQueue && users.length === 0}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={loading}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={handleTransfer}
          disabled={loading || (!selectedQueue && !selectedUser)}
          startIcon={loading && <CircularProgress size={16} />}
        >
          Transferir
        </Button>
      </DialogActions>
    </Dialog>
  );
}

TransferTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
