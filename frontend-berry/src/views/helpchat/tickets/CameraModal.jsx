import { useState, useRef, useEffect } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Modal from '@mui/material/Modal';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Divider from '@mui/material/Divider';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import Grid from '@mui/material/Grid';
import CircularProgress from '@mui/material/CircularProgress';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// assets
import { IconX, IconCamera, IconRefresh, IconSend } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| CAMERA MODAL ||============================== //

export default function CameraModal({ open, onClose, ticket }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState(false);

  useEffect(() => {
    if (open) {
      startCamera();
    }

    return () => {
      stopCamera();
    };
  }, [open]);

  const startCamera = async () => {
    try {
      setCameraError(false);
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Erro ao acessar câmera:', err);
      setCameraError(true);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      setPhoto(blob);
    }, 'image/jpeg', 0.95);
  };

  const retakePhoto = () => {
    setPhoto(null);
  };

  const sendPhoto = async () => {
    if (!photo || loading) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('fromMe', 'true');
      formData.append('medias', photo, 'camera-photo.jpg');
      formData.append('body', 'Foto da câmera');

      await api.post(`/messages/${ticket.id}`, formData);
      stopCamera(); // Para a câmera antes de fechar
      setPhoto(null);
      onClose();
    } catch (err) {
      console.error('Erro ao enviar foto:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    stopCamera(); // Para a câmera ao fechar
    setPhoto(null);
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
            <IconCamera size={20} />
            <span>Capturar Foto</span>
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
          <Box
            sx={{
              position: 'relative',
              width: '100%',
              bgcolor: 'grey.900',
              borderRadius: 2,
              overflow: 'hidden',
              aspectRatio: '4/3'
            }}
          >
            {cameraError ? (
              <Stack
                sx={{
                  height: '100%',
                  justifyContent: 'center',
                  alignItems: 'center',
                  p: 3
                }}
              >
                <Typography variant="body2" color="error" textAlign="center">
                  Não foi possível acessar a câmera. Verifique as permissões do navegador.
                </Typography>
                <Button
                  variant="outlined"
                  onClick={startCamera}
                  sx={{ mt: 2 }}
                  startIcon={<IconRefresh size={18} />}
                >
                  Tentar Novamente
                </Button>
              </Stack>
            ) : photo ? (
              <Box
                component="img"
                src={URL.createObjectURL(photo)}
                alt="Foto capturada"
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain'
                }}
              />
            ) : (
              <Box
                ref={videoRef}
                component="video"
                autoPlay
                playsInline
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
            )}
          </Box>

          {/* Hidden canvas for photo capture */}
          <canvas ref={canvasRef} style={{ display: 'none' }} />
        </CardContent>
        <Divider />
        <CardActions>
          <Grid container justifyContent="space-between" spacing={1}>
            <Grid>
              <Button onClick={handleClose} disabled={loading}>
                Cancelar
              </Button>
            </Grid>
            <Grid>
              <Stack direction="row" spacing={1}>
                {photo ? (
                  <>
                    <Button
                      variant="outlined"
                      onClick={retakePhoto}
                      disabled={loading}
                      startIcon={<IconRefresh size={18} />}
                    >
                      Nova Foto
                    </Button>
                    <Button
                      variant="contained"
                      onClick={sendPhoto}
                      disabled={loading}
                      startIcon={loading ? <CircularProgress size={16} /> : <IconSend size={18} />}
                    >
                      Enviar
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="contained"
                    onClick={capturePhoto}
                    disabled={cameraError}
                    startIcon={<IconCamera size={18} />}
                  >
                    Capturar
                  </Button>
                )}
              </Stack>
            </Grid>
          </Grid>
        </CardActions>
      </MainCard>
    </Modal>
  );
}

CameraModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
