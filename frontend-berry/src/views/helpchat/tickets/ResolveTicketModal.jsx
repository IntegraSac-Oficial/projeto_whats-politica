import { useState } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Modal from '@mui/material/Modal';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';

// project imports
import MainCard from 'ui-component/cards/MainCard';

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
    <Modal open={open} onClose={onClose} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
              <IconCircleCheck size={20} />
            </Box>
            <Stack>
              <Typography variant="h4">Resolver Atendimento</Typography>
              <Typography variant="caption" color="textSecondary">Ticket #{ticket?.id}</Typography>
            </Stack>
          </Stack>
        }
        secondary={
          <Button size="small" onClick={onClose} sx={{ minWidth: 'auto', color: 'text.secondary' }}>
            <IconX size={20} stroke={1.5} />
          </Button>
        }
        content={false}
      >
        <Stack spacing={2} sx={{ p: 2.5 }}>
          <Alert severity="info" sx={{ py: 0.5 }}>
            Escolha como deseja finalizar o atendimento
          </Alert>

          <Button
            fullWidth
            variant="outlined"
            color="error"
            size="large"
            startIcon={loading ? <CircularProgress size={18} /> : <IconCircleX size={18} />}
            onClick={() => handleResolve(false)}
            disabled={loading}
            sx={{ justifyContent: 'flex-start', py: 1.5 }}
          >
            <Stack sx={{ flex: 1, textAlign: 'left' }}>
              <Typography variant="body2" fontWeight={600}>Sem mensagem de despedida</Typography>
              <Typography variant="caption" color="textSecondary">Finaliza sem enviar mensagem</Typography>
            </Stack>
          </Button>

          <Button
            fullWidth
            variant="contained"
            color="success"
            size="large"
            startIcon={loading ? <CircularProgress size={18} /> : <IconMessageCircle size={18} />}
            onClick={() => handleResolve(true)}
            disabled={loading}
            sx={{ justifyContent: 'flex-start', py: 1.5 }}
          >
            <Stack sx={{ flex: 1, textAlign: 'left' }}>
              <Typography variant="body2" fontWeight={600}>Com mensagem de despedida</Typography>
              <Typography variant="caption" sx={{ opacity: 0.9 }}>Envia mensagem configurada</Typography>
            </Stack>
          </Button>

          <Button onClick={onClose} disabled={loading} color="secondary" fullWidth>
            Cancelar
          </Button>
        </Stack>
      </MainCard>
    </Modal>
  );
}

ResolveTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  onResolved: PropTypes.func
};
