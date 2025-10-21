import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  IconButton,
  Switch,
  FormControlLabel,
  Box
} from '@material-ui/core';
import {
  Close,
  Settings
} from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';

const useStyles = makeStyles((theme) => ({
  configButton: {
    borderRadius: '8px',
    textTransform: 'none',
    padding: '8px 16px',
    border: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
  },
  switchContainer: {
    marginBottom: theme.spacing(2),
  },
}));

export default function FlowBuilderMenuModalCustomErrorMessageConfig({
  customErrorMessageEnabled,
  setCustomErrorMessageEnabled,
  showOptionsOnErrorEnabled,
  setShowOptionsOnErrorEnabled,
  customErrorMessage,
  setCustomErrorMessage,
  variables,
  setVariables
}) {
  const classes = useStyles();
  const theme = useTheme();
  
  const [open, setOpen] = useState(false);
  const [localCustomErrorMessage, setLocalCustomErrorMessage] = useState('');
  const [localShowOptionsOnError, setLocalShowOptionsOnError] = useState(false);

  // Cores baseadas no tema
  const darkMode = theme.palette.type === 'dark';
  const headerBgColor = darkMode ? '#2c2c2c' : '#f5f5f5';
  const contentBgColor = darkMode ? '#1e1e1e' : '#ffffff';
  const borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
  const inputBgColor = darkMode ? 'rgba(255, 255, 255, 0.05)' : '#fff';
  const primaryTextColor = darkMode ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)';
  const deleteButtonColor = darkMode ? '#ff5252' : '#d32f2f';
  const deleteButtonBgColor = darkMode ? 'rgba(255, 82, 82, 0.08)' : 'rgba(211, 47, 47, 0.04)';
  const deleteButtonBorderColor = darkMode ? 'rgba(255, 82, 82, 0.5)' : 'rgba(211, 47, 47, 0.5)';
  const primaryButtonShadow = darkMode ? '0 2px 8px rgba(0, 0, 0, 0.3)' : '0 2px 8px rgba(0, 0, 0, 0.1)';

  useEffect(() => {
    if (open) {
      setLocalCustomErrorMessage(customErrorMessage || '');
      setLocalShowOptionsOnError(showOptionsOnErrorEnabled || false);
    }
  }, [open, customErrorMessage, showOptionsOnErrorEnabled]);

  const handleOpen = () => {
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleSave = () => {
    setCustomErrorMessage(localCustomErrorMessage);
    setShowOptionsOnErrorEnabled(localShowOptionsOnError);
    setOpen(false);
  };

  const handleToggleCustomError = (event) => {
    const enabled = event.target.checked;
    setCustomErrorMessageEnabled(enabled);
    
    if (!enabled) {
      setCustomErrorMessage('');
      setShowOptionsOnErrorEnabled(false);
    }
  };

  return (
    <>
      <Box display="flex" flexDirection="column" gap={2}>
        <FormControlLabel
          control={
            <Switch
              checked={customErrorMessageEnabled}
              onChange={handleToggleCustomError}
              color="primary"
            />
          }
          label="Habilitar mensagem de erro personalizada"
          style={{ color: primaryTextColor }}
        />
        
        {customErrorMessageEnabled && (
          <Button
            onClick={handleOpen}
            startIcon={<Settings />}
            className={classes.configButton}
            style={{
              color: primaryTextColor,
              borderColor: borderColor,
            }}
          >
            Configurar Mensagem de Erro
          </Button>
        )}
      </Box>

      <Dialog
        open={open}
        onClose={handleClose}
        fullWidth
        maxWidth="sm"
        PaperProps={{
          style: {
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
          },
        }}
      >
        <DialogTitle
          style={{
            backgroundColor: headerBgColor,
            borderBottom: `1px solid ${borderColor}`,
            padding: '16px 24px',
            margin: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="h6" style={{ fontWeight: 600 }}>
              Configurar Mensagem de Erro
            </Typography>
            <IconButton
              onClick={handleClose}
              size="small"
              style={{ 
                color: primaryTextColor,
                padding: '8px'
              }}
            >
              <Close fontSize="small" />
            </IconButton>
          </div>
        </DialogTitle>

        <DialogContent
          style={{
            padding: '24px',
            backgroundColor: contentBgColor,
          }}
        >
          <Box display="flex" flexDirection="column" gap={3}>
            <div>
              <Typography 
                variant="subtitle2" 
                style={{ 
                  marginBottom: '8px',
                  fontWeight: 500,
                  color: primaryTextColor,
                }}
              >
                Mensagem de Erro Personalizada
              </Typography>
              <TextField
                label="Digite a mensagem de erro"
                multiline
                rows={3}
                variant="outlined"
                value={localCustomErrorMessage}
                onChange={(e) => setLocalCustomErrorMessage(e.target.value)}
                fullWidth
                placeholder="Ex: Opção inválida. Por favor, escolha uma das opções disponíveis."
                style={{ 
                  backgroundColor: inputBgColor,
                  borderRadius: '8px',
                }}
                InputProps={{
                  style: {
                    borderRadius: '8px',
                  }
                }}
              />
            </div>

            <div className={classes.switchContainer}>
              <FormControlLabel
                control={
                  <Switch
                    checked={localShowOptionsOnError}
                    onChange={(e) => setLocalShowOptionsOnError(e.target.checked)}
                    color="primary"
                  />
                }
                label="Mostrar opções na mensagem de erro"
                style={{ color: primaryTextColor }}
              />
              <Typography 
                variant="caption" 
                style={{ 
                  display: 'block',
                  marginTop: '4px',
                  color: primaryTextColor,
                  opacity: 0.7
                }}
              >
                Quando habilitado, as opções do menu serão exibidas junto com a mensagem de erro
              </Typography>
            </div>
          </Box>
        </DialogContent>

        <DialogActions
          style={{
            padding: '16px 24px',
            borderTop: `1px solid ${borderColor}`,
            backgroundColor: headerBgColor,
            justifyContent: 'flex-end',
            gap: '12px',
          }}
        >
          <Button
            onClick={handleClose}
            variant="outlined"
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 16px',
              color: deleteButtonColor,
              borderColor: deleteButtonBorderColor,
              backgroundColor: deleteButtonBgColor,
            }}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            variant="contained"
            style={{
              borderRadius: '8px',
              textTransform: 'none',
              padding: '8px 24px',
              boxShadow: primaryButtonShadow,
              backgroundColor: theme.palette.primary.main,
              color: theme.palette.primary.contrastText,
            }}
          >
            Salvar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}