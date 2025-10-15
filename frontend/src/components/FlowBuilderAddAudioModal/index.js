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
import AudiotrackIcon from '@material-ui/icons/Audiotrack';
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
  audioPreview: {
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
}));

const AUDIO_TYPES = [
  { value: 'file', label: 'Arquivo de Áudio' },
  { value: 'url', label: 'URL do Áudio' },
  { value: 'text', label: 'Texto para Síntese de Voz' },
];

export default function FlowBuilderAddAudioModal({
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
  const [audioType, setAudioType] = useState('file');
  const [audioUrl, setAudioUrl] = useState('');
  const [audioText, setAudioText] = useState('');
  const [audioFile, setAudioFile] = useState(null);
  const [name, setName] = useState('');
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (open === 'edit' && data) {
      setAudioType(data.data?.audioType || 'file');
      setAudioUrl(data.data?.audioUrl || '');
      setAudioText(data.data?.audioText || '');
      setName(data.data?.name || '');
      setActiveModal(true);
    } else if (open === 'create') {
      setAudioType('file');
      setAudioUrl('');
      setAudioText('');
      setAudioFile(null);
      setName('');
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }

    return () => {
      isMounted.current = false;
    };
  }, [open, data]);

  const handleSave = () => {
    if (audioType === 'file' && !audioFile && open === 'create') {
      toast.error('Selecione um arquivo de áudio');
      return;
    }

    if (audioType === 'url' && !audioUrl.trim()) {
      toast.error('Informe a URL do áudio');
      return;
    }

    if (audioType === 'text' && !audioText.trim()) {
      toast.error('Informe o texto para síntese de voz');
      return;
    }

    const nodeData = {
      audioType,
      audioUrl: audioType === 'url' ? audioUrl.trim() : '',
      audioText: audioType === 'text' ? audioText.trim() : '',
      audioFile: audioType === 'file' ? audioFile : null,
      name: name.trim() || 'Mensagem de Áudio',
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

    // Verificar se é um arquivo de áudio
    if (!file.type.startsWith('audio/')) {
      toast.error('Por favor, selecione um arquivo de áudio válido');
      return;
    }

    // Verificar tamanho (máximo 10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('O arquivo deve ter no máximo 10MB');
      return;
    }

    setAudioFile(file);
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

  const renderAudioInput = () => {
    switch (audioType) {
      case 'file':
        return (
          <Box>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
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
                Clique ou arraste um arquivo de áudio
              </Typography>
              <Typography variant="body2" color="textSecondary">
                Formatos suportados: MP3, WAV, OGG (máximo 10MB)
              </Typography>
            </Paper>

            {audioFile && (
              <Paper className={classes.audioPreview}>
                <AudiotrackIcon color="primary" />
                <Box>
                  <Typography variant="body2" fontWeight="bold">
                    {audioFile.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {(audioFile.size / 1024 / 1024).toFixed(2)} MB
                  </Typography>
                </Box>
              </Paper>
            )}
          </Box>
        );

      case 'url':
        return (
          <VariableInput
            label="URL do Áudio"
            value={audioUrl}
            onChange={setAudioUrl}
            variables={variables}
            fullWidth
            variant="outlined"
            placeholder="https://exemplo.com/audio.mp3"
            helperText="Informe a URL completa do arquivo de áudio"
          />
        );

      case 'text':
        return (
          <VariableInput
            label="Texto para Síntese de Voz"
            value={audioText}
            onChange={setAudioText}
            variables={variables}
            multiline
            rows={4}
            fullWidth
            variant="outlined"
            placeholder="Digite o texto que será convertido em áudio..."
            helperText="O texto será convertido em áudio usando síntese de voz"
          />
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
        {open === 'edit' ? 'Editar Mensagem de Áudio' : 'Adicionar Mensagem de Áudio'}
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
          placeholder="Ex: Áudio de Boas-vindas"
        />

        <FormControl fullWidth variant="outlined" size="small" style={{ marginBottom: 16 }}>
          <InputLabel>Tipo de Áudio</InputLabel>
          <Select
            value={audioType}
            onChange={(e) => setAudioType(e.target.value)}
            label="Tipo de Áudio"
          >
            {AUDIO_TYPES.map(type => (
              <MenuItem key={type.value} value={type.value}>
                {type.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        {renderAudioInput()}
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
            (audioType === 'file' && !audioFile && open === 'create') ||
            (audioType === 'url' && !audioUrl.trim()) ||
            (audioType === 'text' && !audioText.trim())
          }
        >
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}