import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Modal from '@mui/material/Modal';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Box from '@mui/material/Box';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import InputLabel from 'ui-component/extended/Form/InputLabel';
import { gridSpacing } from 'store/constant';

// assets
import { IconX, IconVideo, IconSend, IconRefresh } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| SEND VIDEO LINK MODAL ||============================== //

export default function SendVideoLinkModal({ open, onClose, ticket }) {
  const [loading, setLoading] = useState(false);
  const [videoLink, setVideoLink] = useState('');

  // Gerar link Jitsi automaticamente quando abrir o modal
  useEffect(() => {
    if (open && ticket?.id) {
      const jitsiLink = `https://meet.jit.si/${ticket.id}`;
      setVideoLink(jitsiLink);
    }
  }, [open, ticket?.id]);

  const handleGenerateNewLink = () => {
    if (ticket?.id) {
      const randomId = Math.random().toString(36).substring(2, 15);
      const jitsiLink = `https://meet.jit.si/${ticket.id}-${randomId}`;
      setVideoLink(jitsiLink);
    }
  };

  const handleSend = async () => {
    if (!videoLink.trim()) return;

    setLoading(true);
    try {
      await api.post(`/messages/${ticket.id}`, {
        body: videoLink,
        fromMe: true
      });
      setVideoLink('');
      onClose();
    } catch (err) {
      console.error('Error sending video link:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setVideoLink('');
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <MainCard
        sx={{
          position: 'absolute',
          width: { xs: '90%', sm: 500 },
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)'
        }}
        title={
          <Stack direction="row" spacing={1} alignItems="center">
            <IconVideo size={20} />
            <span>Enviar Link de Reunião</span>
          </Stack>
        }
        content={false}
        secondary={
          <IconButton onClick={handleClose} size="small">
            <IconX size={18} />
          </IconButton>
        }
      >
        <CardContent>
          <Grid container spacing={gridSpacing}>
            <Grid size={12}>
              <Box sx={{ p: 2, bgcolor: 'primary.lighter', borderRadius: 1, mb: 2 }}>
                <Typography variant="body2" color="primary.main">
                  💡 Um link Jitsi Meet foi gerado automaticamente para esta conversa
                </Typography>
              </Box>
            </Grid>

            <Grid size={12}>
              <InputLabel>Link da Reunião</InputLabel>
              <TextField
                fullWidth
                value={videoLink}
                onChange={(e) => setVideoLink(e.target.value)}
                placeholder="https://meet.jit.si/..."
                multiline
                rows={2}
              />
            </Grid>

            <Grid size={12}>
              <Button
                size="small"
                startIcon={<IconRefresh size={16} />}
                onClick={handleGenerateNewLink}
              >
                Gerar Novo Link
              </Button>
            </Grid>
          </Grid>
        </CardContent>
        <Divider />
        <CardActions>
          <Grid container justifyContent="flex-end" spacing={1}>
            <Grid>
              <Button onClick={handleClose} disabled={loading}>
                Cancelar
              </Button>
            </Grid>
            <Grid>
              <Button
                variant="contained"
                onClick={handleSend}
                disabled={!videoLink.trim() || loading}
                startIcon={loading ? <CircularProgress size={16} /> : <IconSend size={18} />}
              >
                Enviar
              </Button>
            </Grid>
          </Grid>
        </CardActions>
      </MainCard>
    </Modal>
  );
}

SendVideoLinkModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
