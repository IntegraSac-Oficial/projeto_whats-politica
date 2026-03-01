import PropTypes from 'prop-types';

// material-ui
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';

// assets
import CloseIcon from '@mui/icons-material/Close';
import { IconAlertTriangle, IconMessage, IconUser, IconUsers } from '@tabler/icons-react';

// ==============================|| EXISTING TICKET MODAL ||============================== //

export default function ExistingTicketModal({ open, onClose, ticket, canAccess, onGoToTicket }) {
  if (!ticket) return null;

  const userName = ticket.user?.name;
  const queueName = ticket.queue?.name;
  const queueColor = ticket.queue?.color;
  const isPending = !userName;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 2 } }}>
      <DialogTitle>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ width: 40, height: 40, borderRadius: 2, bgcolor: 'warning.lighter', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconAlertTriangle size={20} style={{ color: 'var(--mui-palette-warning-main)' }} />
            </Box>
            <Typography variant="h3">Atendimento em aberto</Typography>
          </Stack>
          <IconButton size="small" onClick={onClose} sx={{ color: 'text.secondary' }}>
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Divider />

      <DialogContent sx={{ pt: 3 }}>
        <Stack spacing={2}>
          <Alert severity="warning" sx={{ borderRadius: 1.5 }}>
            Este contato já possui um atendimento em andamento.
          </Alert>

          {queueName && (
            <Box>
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mb: 0.5 }}>
                <IconUsers size={16} style={{ color: 'var(--mui-palette-text-secondary)' }} />
                <Typography variant="subtitle2" color="textSecondary">Fila</Typography>
              </Stack>
              <Chip
                label={queueName}
                size="small"
                sx={{ bgcolor: queueColor || 'primary.main', color: '#fff', fontWeight: 500 }}
              />
            </Box>
          )}

          <Box>
            <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mb: 0.5 }}>
              <IconUser size={16} style={{ color: 'var(--mui-palette-text-secondary)' }} />
              <Typography variant="subtitle2" color="textSecondary">Atendente</Typography>
            </Stack>
            <Typography variant="body1">
              {isPending ? 'Aguardando atendimento' : userName}
            </Typography>
          </Box>

          {!canAccess && (
            <Alert severity="info" sx={{ borderRadius: 1.5 }}>
              Você não tem permissão para acessar este atendimento.
            </Alert>
          )}
        </Stack>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} variant="outlined" color="secondary">Fechar</Button>
        {canAccess && (
          <Button
            variant="contained"
            startIcon={<IconMessage size={18} />}
            onClick={() => { onGoToTicket?.(ticket); onClose(); }}
          >
            Ir para o atendimento
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

ExistingTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  canAccess: PropTypes.bool,
  onGoToTicket: PropTypes.func
};
