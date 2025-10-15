import React, { useState, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Paper,
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import CloudUploadIcon from '@material-ui/icons/CloudUpload';
import VideoLibraryIcon from '@material-ui/icons/VideoLibrary';
import { toast } from 'react-toastify';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
  dialog: {
    '& .MuiDialog-paper': {
      maxWidth: '600px',
      width: '100%',
    },
  },
  uploadArea: {
    border: `2px dashed ${theme.palette.divider}`,
    borderRadius: theme.spacing(1),
    padding: theme.spacing(3),
    textAlign: 'center',
    marginBottom: theme.spacing(2),
    cursor: 'pointer',
    transition: 'border-color 0.3s ease',
    '&:hover': {
      borderColor: theme.palette.primary.main,
    },
    '&.dragover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.action.hover,
    },
  },
  videoPreview: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    borderRadius: theme.spacing(0.5),
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
  },
  hiddenInput: {
    display: 'none',
  },
  videoElement: {
    width: '100%',
    maxHeight: '200px',
    borderRadius: theme.spacing(0.5),
  },
}));

const VIDEO_TYPES = [
  { value: 'file', label: 'Arquivo de Vídeo' },
  { value: 'url', label: 'URL do Vídeo' },
  { value: 'youtube', label: 'Vídeo do YouTube' },
];

export default function FlowBuilderAddVideoModal({
  open,
  onSave,
  data,
  onUpdate,
  close,
  variables = {},
  setVariables,
}) {
  const classes = useStyles();
  const isMounted = useRef(true);
  const fileInputRef = useRef(null);
  
  const [activeModal, setActiveModal] = useState(false);
  const [videoType, setVideoType] = useState('file');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoFile, setVideoFile] = useState(null);
  const [name, setName] = useState('');
  const [caption, setCaption] = useState('');
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (open === 'edit' && data) {
      setVideoType(data.data?.videoType || 'file');
      setVideoUrl(data.data?.videoUrl || '');
      setName(data.data?.name || '');
      setCaption(data.data?.caption || '');
      setActiveModal(true);
    } else if (open === 'create') {
      setVideoType('file');
      setVideoUrl('');
      setVideoFile(null);
      setName('');
      setCaption('');
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }

    return () => {
      isMounted.current = false;
    };
  }, [open, data]);

  const handleSave = () => {
    if (videoType === 'file' && !videoFile && open === 'create') {
      toast.error('Selecione um arquivo de vídeo');
      return;
    }

    if ((videoType === 'url' || videoType === 'youtube') && !videoUrl.trim()) {
      toast.error('Informe a URL do vídeo');
      return;
    }

    const nodeData = {
      videoType,
      videoUrl: (videoType === 'url' || videoType === 'youtube') ? videoUrl.trim() : '',
      videoFile: videoType === 'file' ? videoFile : null,
      name: name.trim() || 'Mensagem de Vídeo',
      caption: caption.trim(),
    };

    if (open === 'edit') {
      onUpdate(data.id, nodeData);
    } else {
      onSave(nodeData);
    }

    handleClose();
  };

  const handleClose = () => {
    setActiveModal(false);
    close();
  };

  const handleFileSelect = (file) => {
    if (!file) return;

    // Verificar se é um arquivo de vídeo
    if (!file.type.startsWith('video/')) {
      toast.error('Por favor, selecione um arquivo de vídeo válido');
      return;
    }

    // Verificar tamanho (máximo 50MB)
    if (file.size > 50 * 1024 * 1024) {
      toast.error('O arquivo deve ter no máximo 50MB');
      return;
    }

    setVideoFile(file);
    toast.success('Arquivo selecionado com sucesso');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const extractYouTubeId = (url) => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const renderVideoInput = () => {
    switch (videoType) {
      case 'file':
        return (
          <Box>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => handleFileSelect(e.target.files[0])}
              className={classes.hiddenInput}
            />
            
            <Paper
              className={`${classes.uploadArea} ${dragOver ? 'dragover' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <CloudUploadIcon color="primary" style={{ fontSize: 48, marginBottom: 8 }} />
              <Typography variant="h6" gutterBottom>
                Clique ou arraste um arquivo de vídeo
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Formatos suportados: MP4, AVI, MOV, WMV (máximo 50MB)
              </Typography>
            </Paper>

            {videoFile && (
              <Paper className={classes.videoPreview}>
                <VideoLibraryIcon color="primary" />
                <Box>
                  <Typography variant="body2" fontWeight="bold">
                    {videoFile.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {(videoFile.size / 1024 / 1024).toFixed(2)} MB
                  </Typography>
                </Box>
              </Paper>
            )}
          </Box>
        );

      case 'url':
        return (
          <Box>
            <VariableInput
              label="URL do Vídeo"
              value={videoUrl}
              onChange={setVideoUrl}
              variables={variables}
              fullWidth
              variant="outlined"
              placeholder="https://exemplo.com/video.mp4"
              helperText="Informe a URL completa do arquivo de vídeo"
            />
            
            {videoUrl && (
              <Box mt={2}>
                <video
                  src={videoUrl}
                  controls
                  className={classes.videoElement}
                  onError={() => toast.error('Erro ao carregar vídeo')}
                />
              </Box>
            )}
          </Box>
        );

      case 'youtube':
        return (
          <Box>
            <VariableInput
              label="URL do YouTube"
              value={videoUrl}
              onChange={setVideoUrl}
              variables={variables}
              fullWidth
              variant="outlined"
              placeholder="https://www.youtube.com/watch?v=..."
              helperText="Informe a URL completa do vídeo do YouTube"
            />
            
            {videoUrl && extractYouTubeId(videoUrl) && (
              <Box mt={2}>
                <iframe
                  width="100%"
                  height="200"
                  src={`https://www.youtube.com/embed/${extractYouTubeId(videoUrl)}`}
                  frameBorder="0"
                  allowFullScreen
                  title="YouTube Preview"
                  style={{ borderRadius: 4 }}
                />
              </Box>
            )}
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      className={classes.dialog}
      maxWidth={false}
    >
      <DialogTitle>
        {open === 'edit' ? 'Editar Mensagem de Vídeo' : 'Adicionar Mensagem de Vídeo'}
      </DialogTitle>
      
      <DialogContent>
        <TextField
          label="Nome do Nó (opcional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
          variant="outlined"
          size="small"
          style={{ marginBottom: 16 }}
          placeholder="Ex: Vídeo Demonstrativo"
        />

        <FormControl fullWidth variant="outlined" size="small" style={{ marginBottom: 16 }}>
          <InputLabel>Tipo de Vídeo</InputLabel>
          <Select
            value={videoType}
            onChange={(e) => setVideoType(e.target.value)}
            label="Tipo de Vídeo"
          >
            {VIDEO_TYPES.map(type => (
              <MenuItem key={type.value} value={type.value}>
                {type.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {renderVideoInput()}

        <VariableInput
          label="Legenda (opcional)"
          value={caption}
          onChange={setCaption}
          variables={variables}
          multiline
          rows={2}
          fullWidth
          variant="outlined"
          placeholder="Adicione uma legenda para o vídeo..."
          style={{ marginTop: 16 }}
        />
      </DialogContent>
      
      <DialogActions>
        <Button onClick={handleClose}>
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={
            (videoType === 'file' && !videoFile && open === 'create') ||
            ((videoType === 'url' || videoType === 'youtube') && !videoUrl.trim())
          }
        >
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}