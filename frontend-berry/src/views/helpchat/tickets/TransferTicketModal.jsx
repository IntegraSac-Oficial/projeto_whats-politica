import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Modal from '@mui/material/Modal';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// assets
import { IconTransfer, IconUsers, IconUser, IconX } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| TRANSFER TICKET MODAL ||============================== //

export default function TransferTicketModal({ open, onClose, ticket, onTransferred }) {
  const [loading, setLoading] = useState(false);
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedQueue, setSelectedQueue] = useState(null);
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
          params: { queueIds: JSON.stringify([selectedQueue.id]) }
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
        queueId: selectedQueue?.id || ticket.queueId,
        userId: selectedUser?.id || null,
        status: selectedUser ? 'open' : 'pending',
        isTransfered: true
      });
      onTransferred?.();
      handleClose();
    } catch (err) {
      console.error('Error transferring ticket:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedQueue(null);
    setSelectedUser(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <MainCard
        sx={{ width: 420, maxWidth: '95vw' }}
        title={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                bgcolor: 'primary.light',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'primary.dark'
              }}
            >
              <IconTransfer size={20} />
            </Box>
            <Stack>
              <Typography variant="h4">Transferir Atendimento</Typography>
              <Typography variant="caption" color="textSecondary">Ticket #{ticket?.id}</Typography>
            </Stack>
          </Stack>
        }
        secondary={
          <Button size="small" onClick={handleClose} sx={{ minWidth: 'auto', color: 'text.secondary' }}>
            <IconX size={20} stroke={1.5} />
          </Button>
        }
        content={false}
      >
        <Stack spacing={2.5} sx={{ p: 2.5 }}>
          <Alert severity="info" sx={{ py: 0.5 }}>
            Selecione a fila e/ou atendente para transferir
          </Alert>

          {/* Queue Field */}
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconUsers size={16} style={{ opacity: 0.6 }} />
              <Typography variant="body2" fontWeight={500}>Fila</Typography>
            </Stack>
            <Autocomplete
              options={queues}
              getOptionLabel={(option) => option.name}
              value={selectedQueue}
              onChange={(_, newValue) => {
                setSelectedQueue(newValue);
                setSelectedUser(null);
              }}
              renderInput={(params) => (
                <TextField {...params} placeholder="Selecione a fila..." size="small" />
              )}
              renderOption={(props, option) => {
                const { key, ...otherProps } = props;
                return (
                  <li key={option.id} {...otherProps}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: option.color }} />
                      <Typography variant="body2">{option.name}</Typography>
                    </Stack>
                  </li>
                );
              }}
            />
          </Stack>

          {/* User Field */}
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconUser size={16} style={{ opacity: 0.6 }} />
              <Typography variant="body2" fontWeight={500}>Atendente</Typography>
              <Chip label="Opcional" size="small" sx={{ height: 18, fontSize: 10 }} />
            </Stack>
            <Autocomplete
              options={users}
              getOptionLabel={(option) => option.name || ''}
              value={selectedUser}
              onChange={(_, newValue) => setSelectedUser(newValue)}
              renderInput={(params) => (
                <TextField {...params} placeholder="Selecione o atendente..." size="small" />
              )}
              renderOption={(props, option) => {
                const { key, ...otherProps } = props;
                return (
                  <li key={option.id} {...otherProps}>
                    <Stack>
                      <Typography variant="body2">{option.name}</Typography>
                      <Typography variant="caption" color="textSecondary">{option.email}</Typography>
                    </Stack>
                  </li>
                );
              }}
              noOptionsText={selectedQueue ? 'Nenhum atendente encontrado' : 'Selecione uma fila primeiro'}
              disabled={!selectedQueue}
            />
          </Stack>

          {/* Actions */}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end">
            <Button onClick={handleClose} disabled={loading} color="secondary">
              Cancelar
            </Button>
            <Button
              variant="contained"
              onClick={handleTransfer}
              disabled={loading || (!selectedQueue && !selectedUser)}
              startIcon={loading ? <CircularProgress size={16} /> : <IconTransfer size={18} />}
            >
              Transferir
            </Button>
          </Stack>
        </Stack>
      </MainCard>
    </Modal>
  );
}

TransferTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  onTransferred: PropTypes.func
};
