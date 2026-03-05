import PropTypes from 'prop-types';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CardActions from '@mui/material/CardActions';
import CircularProgress from '@mui/material/CircularProgress';
import Modal from '@mui/material/Modal';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';

// assets
import { IconQrcode, IconRefresh, IconCircleCheck, IconX } from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';

// ==============================|| QR CODE MODAL ||============================== //

export default function QrCodeModal({ open, connection, onClose }) {
  const { socket, user } = useAuth();
  const [qrCode, setQrCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');

  const fetchQrCode = async () => {
    if (!connection?.id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/whatsapp/${connection.id}?session=0`);
      setQrCode(data.qrcode || '');
      setStatus(data.status || '');
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { if (open && connection?.id) fetchQrCode(); }, [open, connection?.id]);

  useEffect(() => {
    if (!socket || !user?.companyId || !connection?.id) return;

    // Backend emits: company-${companyId}-whatsappSession { action: "update", session: whatsapp }
    // session.qrcode contains the raw QR string, session.status contains the status
    const handleSession = (data) => {
      const session = data.session || data.whatsapp;
      if (!session) return;
      if (session.id !== connection.id) return;

      // Update QR code if present
      if (session.qrcode) {
        setQrCode(session.qrcode);
        setStatus('qrcode');
      }

      // Update status
      if (session.status) {
        setStatus(session.status);
        // Auto-close when connected (qrcode is cleared by backend)
        if (session.status === 'CONNECTED') setTimeout(onClose, 2000);
        // If qrcode was cleared, clear local state too
        if (session.status === 'CONNECTED' && session.qrcode === '') setQrCode('');
      }
    };

    socket.on(`company-${user.companyId}-whatsappSession`, handleSession);
    socket.on(`company-${user.companyId}-whatsapp`, handleSession);
    return () => {
      socket.off(`company-${user.companyId}-whatsappSession`, handleSession);
      socket.off(`company-${user.companyId}-whatsapp`, handleSession);
    };
  }, [socket, user?.companyId, connection?.id, onClose]);

  const handleRequestNewQr = async () => {
    if (!connection?.id) return;
    setLoading(true);
    try { await api.put(`/whatsappsession/${connection.id}`); } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const isConnected = status === 'CONNECTED';

  return (
    <Modal open={open} onClose={onClose} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <MainCard
        sx={{ width: { xs: '95%', sm: 440 } }}
        title={
          <Stack direction="row" alignItems="center" spacing={1}>
            <WhatsAppIcon sx={{ color: '#25D366', fontSize: 22 }} />
            <Typography variant="h4">Conectar WhatsApp</Typography>
          </Stack>
        }
        secondary={
          <Box component="span" sx={{ cursor: 'pointer' }} onClick={onClose}><IconX size={20} stroke={1.5} /></Box>
        }
        content={false}
      >
        <Box sx={{ p: 3, textAlign: 'center' }}>
          {isConnected ? (
            <>
              <IconCircleCheck size={64} stroke={1.5} color="var(--mui-palette-success-main)" style={{ marginBottom: 12 }} />
              <Typography variant="h5" color="success.main">Conectado com sucesso!</Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>Sua conexão WhatsApp está ativa</Typography>
            </>
          ) : loading ? (
            <>
              <CircularProgress size={48} sx={{ mb: 2 }} />
              <Typography variant="body2">Carregando QR Code...</Typography>
            </>
          ) : qrCode ? (
            <>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>Escaneie o QR Code com seu WhatsApp</Typography>
              <SubCard contentSX={{ p: 2, display: 'flex', justifyContent: 'center' }}>
                <QRCodeSVG value={qrCode} size={240} />
              </SubCard>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 2, lineHeight: 1.8 }}>
                1. Abra o WhatsApp no celular<br />
                2. Menu → Aparelhos conectados<br />
                3. Conectar um aparelho<br />
                4. Aponte para esta tela
              </Typography>
            </>
          ) : (
            <>
              <IconQrcode size={48} stroke={1.5} style={{ marginBottom: 12, opacity: 0.4 }} />
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>QR Code não disponível</Typography>
              <Button variant="contained" size="small" startIcon={<IconRefresh size={16} stroke={1.5} />} onClick={handleRequestNewQr}>
                Gerar Novo QR
              </Button>
            </>
          )}
        </Box>

        <CardActions sx={{ p: 2, justifyContent: 'flex-end' }}>
          {!isConnected && qrCode && (
            <Button size="small" startIcon={<IconRefresh size={16} stroke={1.5} />} onClick={fetchQrCode} disabled={loading}>
              Atualizar
            </Button>
          )}
          <Button variant={isConnected ? 'contained' : 'outlined'} size="small" onClick={onClose}>
            {isConnected ? 'Fechar' : 'Cancelar'}
          </Button>
        </CardActions>
      </MainCard>
    </Modal>
  );
}

QrCodeModal.propTypes = { open: PropTypes.bool, connection: PropTypes.object, onClose: PropTypes.func };
