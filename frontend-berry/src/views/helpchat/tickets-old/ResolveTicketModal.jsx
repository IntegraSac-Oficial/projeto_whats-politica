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

// assets
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';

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
      <DialogTitle>Resolver Atendimento</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Typography variant="body2" color="textSecondary">
            Como deseja finalizar o atendimento #{ticket?.id}?
          </Typography>

          <Button
            fullWidth
            variant="outlined"
            color="error"
            size="large"
            startIcon={loading ? <CircularProgress size={20} /> : <CancelIcon />}
            onClick={() => handleResolve(false)}
            disabled={loading}
            sx={{ justifyContent: 'flex-start', py: 1.5 }}
          >
            Resolver sem mensagem de despedida
          </Button>

          <Button
            fullWidth
            variant="contained"
            color="success"
            size="large"
            startIcon={loading ? <CircularProgress size={20} /> : <CheckCircleIcon />}
            onClick={() => handleResolve(true)}
            disabled={loading}
            sx={{ justifyContent: 'flex-start', py: 1.5 }}
          >
            Resolver com mensagem de despedida
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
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
