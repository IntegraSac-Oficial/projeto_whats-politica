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
} from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { toast } from 'react-toastify';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
  dialog: {
    '& .MuiDialog-paper': {
      maxWidth: '600px',
      width: '100%',
    },
  },
  textField: {
    marginBottom: theme.spacing(2),
  },
  previewBox: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    borderRadius: theme.spacing(0.5),
    border: `1px solid ${theme.palette.divider}`,
  },
}));

export default function FlowBuilderAddTextModal({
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
  
  const [activeModal, setActiveModal] = useState(false);
  const [text, setText] = useState('');
  const [name, setName] = useState('');

  useEffect(() => {
    if (open === 'edit' && data) {
      setText(data.data?.text || '');
      setName(data.data?.name || '');
      setActiveModal(true);
    } else if (open === 'create') {
      setText('');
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
    if (!text.trim()) {
      toast.error('O texto da mensagem é obrigatório');
      return;
    }

    const nodeData = {
      text: text.trim(),
      name: name.trim() || 'Mensagem de Texto',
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

  const replaceVariables = (text) => {
    let replacedText = text;
    Object.keys(variables).forEach(variable => {
      const regex = new RegExp(`{{${variable}}}`, 'g');
      replacedText = replacedText.replace(regex, `[${variable}]`);
    });
    return replacedText;
  };

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      className={classes.dialog}
      maxWidth={false}
    >
      <DialogTitle>
        {open === 'edit' ? 'Editar Mensagem de Texto' : 'Adicionar Mensagem de Texto'}
      </DialogTitle>
      
      <DialogContent>
        <TextField
          label="Nome do Nó (opcional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          fullWidth
          variant="outlined"
          size="small"
          className={classes.textField}
          placeholder="Ex: Mensagem de Boas-vindas"
        />

        <VariableInput
          label="Texto da Mensagem"
          value={text}
          onChange={setText}
          variables={variables}
          multiline
          rows={6}
          fullWidth
          variant="outlined"
          className={classes.textField}
          placeholder="Digite a mensagem que será enviada ao usuário..."
          helperText="Use {{variavel}} para inserir variáveis dinâmicas"
        />

        {text && (
          <Box className={classes.previewBox}>
            <Typography variant="subtitle2" gutterBottom>
              Pré-visualização:
            </Typography>
            <Typography variant="body2" style={{ whiteSpace: 'pre-wrap' }}>
              {replaceVariables(text)}
            </Typography>
          </Box>
        )}
      </DialogContent>
      
      <DialogActions>
        <Button onClick={handleClose}>
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={!text.trim()}
        >
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}