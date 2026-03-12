import { useState } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';

// assets
import { IconCircleCheck, IconCircleX, IconMessageCircle, IconX } from '@tabler/icons-react';

// services
import api from 'services/api';
import useAuth from 'hooks/useAuth';

// ==============================|| RESOLVE TICKET MODAL ||============================== //

export default function ResolveTicketModal({ open, onClose, ticket, onResolved }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleResolve = async (sendFarewellMessage) => {
    setLoading(true);
    try {
      await api.put(`/tickets/${ticket.id}`, {
        status: 'closed',
        userId: user?.id || null,
        sendFarewellMessage,
        amountUsedBotQueues: 0
      });
      onResolved?.();
      onClose();
    } catch (err) {
      console.error('Error resolving ticket:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1} alignItems="center">
            <IconCircleCheck size={20} stroke={1.5} />
            <Stack>
              <Typography variant="h4">Resolver Atendimento</Typography>
              <Typography variant="caption" color="textSecondary">Ticket #{ticket?.id}</Typography>
            </Stack>
          </Stack>
          <IconButton size="small" onClick={onClose}>
            <IconX size={18} stroke={1.5} />
          </IconButton>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          Escolha como deseja finalizar o atendimento
        </Typography>
        <Stack spacing={1.5}>
          <Button
            fullWidth
            variant="outlined"
            size="large"
            startIcon={loading ? <CircularProgress size={16} /> : <IconCircleX size={18} stroke={1.5} />}
            onClick={() => handleResolve(false)}
            disabled={loading}
            sx={{ justifyContent: 'flex-start', py: 1.25, borderRadius: 2, textTransform: 'none' }}
          >
            <Stack sx={{ flex: 1, textAlign: 'left' }}>
              <Typography variant="body2" fontWeight={600}>Sem mensagem de despedida</Typography>
              <Typography variant="caption" color="textSecondary">Finaliza sem enviar mensagem</Typography>
            </Stack>
          </Button>
          <Button
            fullWidth
            variant="contained"
            size="large"
            startIcon={loading ? <CircularProgress size={16} /> : <IconMessageCircle size={18} stroke={1.5} />}
            onClick={() => handleResolve(true)}
            disabled={loading}
            sx={{ justifyContent: 'flex-start', py: 1.25, borderRadius: 2, textTransform: 'none' }}
          >
            <Stack sx={{ flex: 1, textAlign: 'left' }}>
              <Typography variant="body2" fontWeight={600}>Com mensagem de despedida</Typography>
              <Typography variant="caption" sx={{ opacity: 0.85 }}>Envia mensagem configurada</Typography>
            </Stack>
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} disabled={loading} variant="outlined" color="secondary" sx={{ borderRadius: 2 }}>
          Cancelar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ResolveTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  onResolved: PropTypes.func
};
