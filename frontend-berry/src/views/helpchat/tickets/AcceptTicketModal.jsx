import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Modal from '@mui/material/Modal';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import useAuth from 'hooks/useAuth';

// assets
import { IconCheck, IconX, IconCircles } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| ACCEPT TICKET MODAL ||============================== //

export default function AcceptTicketModal({ open, onClose, ticket, onAccepted }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [queues, setQueues] = useState([]);
  const [selectedQueue, setSelectedQueue] = useState(null);

  // Fetch queues — filter by user's assigned queues (admin sees all)
  useEffect(() => {
    if (!open) return;
    const fetchQueues = async () => {
      try {
        const { data } = await api.get('/queue');
        const allQueues = data || [];
        // Admin/super vê todas, demais veem apenas suas filas
        const filtered = (user?.profile === 'admin' || user?.super)
          ? allQueues
          : allQueues.filter(q => user?.queues?.some(uq => uq.id === q.id));
        setQueues(filtered);
        // Pre-selecionar a fila atual do ticket se existir
        if (ticket?.queueId) {
          const current = filtered.find(q => q.id === ticket.queueId);
          if (current) setSelectedQueue(current);
        }
      } catch (err) {
        console.error('Error fetching queues:', err);
      }
    };
    fetchQueues();
  }, [open, ticket?.queueId, user]);

  const handleAccept = async () => {
    setLoading(true);
    try {
      await api.put(`/tickets/${ticket.id}`, {
        status: 'open',
        userId: user.id,
        queueId: selectedQueue?.id || ticket.queueId
      });
      onAccepted?.();
      handleClose();
    } catch (err) {
      console.error('Error accepting ticket:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedQueue(null);
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <MainCard
        sx={{ width: 400, maxWidth: '95vw' }}
        title={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                bgcolor: 'success.light',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'success.dark'
              }}
            >
              <IconCheck size={20} />
            </Box>
            <Stack>
              <Typography variant="h4">Aceitar Atendimento</Typography>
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
          {/* Queue selector */}
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconCircles size={16} style={{ opacity: 0.6 }} />
              <Typography variant="body2" fontWeight={500}>Fila</Typography>
            </Stack>
            <Autocomplete
              options={queues}
              getOptionLabel={(option) => option.name}
              value={selectedQueue}
              onChange={(_, newValue) => setSelectedQueue(newValue)}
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

          {/* Actions */}
          <Stack direction="row" spacing={1.5} justifyContent="flex-end">
            <Button onClick={handleClose} disabled={loading} color="secondary">
              Cancelar
            </Button>
            <Button
              variant="contained"
              color="success"
              onClick={handleAccept}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={16} /> : <IconCheck size={18} />}
            >
              Aceitar
            </Button>
          </Stack>
        </Stack>
      </MainCard>
    </Modal>
  );
}

AcceptTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  onAccepted: PropTypes.func
};
