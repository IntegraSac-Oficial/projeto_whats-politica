import { useState } from 'react';
import PropTypes from 'prop-types';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import CircularProgress from '@mui/material/CircularProgress';
import Stack from '@mui/material/Stack';
import { IconCalendarTime } from '@tabler/icons-react';
import useAuth from 'hooks/useAuth';
import api from 'services/api';

export default function ScheduleMessageModal({ open, onClose, ticket, message: initialMessage, contactId }) {
  const { user } = useAuth();
  const [body, setBody] = useState(initialMessage || '');
  const [sendAt, setSendAt] = useState('');
  const [loading, setLoading] = useState(false);

  const handleClose = () => {
    onClose();
    setBody('');
    setSendAt('');
  };

  const handleSave = async () => {
    if (!body.trim() || !sendAt || !contactId) return;
    setLoading(true);
    try {
      await api.post('/schedules', {
        body,
        sendAt,
        contactId,
        userId: user.id
      });
      handleClose();
    } catch (err) {
      console.error('Error scheduling message:', err);
    } finally {
      setLoading(false);
    }
  };

  const now = new Date();
  const minDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <IconCalendarTime size={20} />
        Agendar Mensagem
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="Mensagem"
            multiline
            rows={3}
            fullWidth
            size="small"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Digite a mensagem a ser agendada..."
          />
          <TextField
            label="Data e hora do envio"
            type="datetime-local"
            fullWidth
            size="small"
            value={sendAt}
            onChange={(e) => setSendAt(e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: minDateTime } }}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} size="small">Cancelar</Button>
        <Button
          onClick={handleSave}
          variant="contained"
          size="small"
          disabled={!body.trim() || !sendAt || loading}
          startIcon={loading ? <CircularProgress size={16} /> : <IconCalendarTime size={16} />}
        >
          Agendar
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ScheduleMessageModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  message: PropTypes.string,
  contactId: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
};
