import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  makeStyles,
  useTheme,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  IconButton,
  Box,
} from '@material-ui/core';
import {
  FiX,
  FiCheck,
  FiCode,
  FiHash,
  FiEdit3
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2),
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  sectionContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    padding: '20px',
    borderRadius: '16px',
    marginBottom: '20px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    letterSpacing: '-0.01em',
  },
  formControl: {
    minWidth: '100%',
  },
  variableField: {
    marginBottom: theme.spacing(2),
  },
  modernInput: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
  },
  modernSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
  },
  modernButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: 'none',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
}));

// Types removed for JavaScript compatibility

export default function FlowBuilderSetVariableNodeModal({
  open,
  data,
  onSave,
  onUpdate,
  onClose,
  variables = {},
  setVariables,
}) {
  const classes = useStyles();
  const theme = useTheme();
  
  // Obter cor da categoria do node (setVariable está na categoria Lógica - laranja)
  const nodeCategoryColor = getNodeColorByCategory('setVariable');
  const darkMode = theme.palette.type === 'dark';
  
  const [activeModal, setActiveModal] = useState(false);
  const [value, setValue] = useState('');
  const [variableName, setVariableName] = useState('');

  useEffect(() => {
    if (open === 'edit' && data) {
      setValue(data.data?.value || '');
      setVariableName(data.data?.variableName || '');
      setActiveModal(true);
    } else if (open === 'create') {
      setValue('');
      setVariableName('');
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }
  }, [open, data]);

  const handleClose = () => {
    setActiveModal(false);
    setValue('');
    setVariableName('');
    if (onClose) {
      onClose();
    }
  };

  const handleSave = () => {
    if (!variableName.trim()) {
      toast.error('Nome da variável é obrigatório');
      return;
    }

    if (!value.trim()) {
      toast.error('Valor da variável é obrigatório');
      return;
    }

    const nodeData = {
      variableName: variableName.trim(),
      value: value.trim(),
    };

    if (open === 'edit' && data && onUpdate) {
      onUpdate(nodeData);
    } else if (open === 'create' && onSave) {
      onSave(nodeData);
    }

    handleClose();
  };

  const availableVariables = Object.keys(variables);

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        style: {
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: darkMode 
            ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
            : '0 20px 60px rgba(0, 0, 0, 0.15)',
          background: darkMode 
            ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
            : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
        },
      }}
    >
      <DialogTitle
        style={{
          background: darkMode 
            ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
            : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
          borderBottom: `2px solid ${nodeCategoryColor}40`,
          padding: '20px 28px',
          margin: 0,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Efeito de brilho sutil */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
          opacity: 0.6,
        }} />
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
          <Typography 
            variant="h6" 
            style={{ 
              fontWeight: 700,
              fontSize: '20px',
              letterSpacing: '-0.02em',
              color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <FiCode style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {open === 'edit' ? 'Editar Variável' : 'Definir Variável'}
          </Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              padding: '8px',
              borderRadius: '10px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <FiX style={{ fontSize: '20px' }} />
          </IconButton>
        </div>
      </DialogTitle>
      
      <DialogContent className={classes.dialogContent}>
        <Box className={classes.sectionContainer}>
          <Typography className={classes.sectionTitle}>
            <FiEdit3 style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Valor da Variável
          </Typography>
          <VariableInput
            label="Valor da Variável"
            value={value}
            onChange={setValue}
            variables={variables}
            setVariables={setVariables}
            fullWidth
            variant="outlined"
            className={classes.variableField}
            placeholder="Digite o valor ou use {{variavel}} para referenciar outras variáveis"
          />
        </Box>

        <Box className={classes.sectionContainer}>
          <Typography className={classes.sectionTitle}>
            <FiHash style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Nome da Variável
          </Typography>
          <FormControl variant="outlined" className={`${classes.formControl} ${classes.modernSelect}`}>
            <InputLabel 
              style={{
                color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              }}
            >
              Selecionar Variável Existente
            </InputLabel>
            <Select
              value={variableName}
              onChange={(e) => setVariableName(e.target.value)}
              label="Selecionar Variável Existente"
              style={{
                borderRadius: '12px',
                color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
              }}
            >
              {availableVariables.map((variable) => (
                <MenuItem key={variable} value={variable} style={{ fontSize: '14px' }}>
                  {variable}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Ou digite um novo nome"
            value={variableName}
            onChange={(e) => setVariableName(e.target.value)}
            variant="outlined"
            fullWidth
            placeholder="Digite o nome da nova variável"
            helperText="Você pode selecionar uma variável existente acima ou criar uma nova aqui"
            className={classes.modernInput}
            style={{ marginTop: '16px' }}
            FormHelperTextProps={{
              style: {
                fontSize: '12px',
                color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
              }
            }}
          />
        </Box>
      </DialogContent>

      <DialogActions
        style={{
          padding: '20px 28px',
          borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
          flexShrink: 0,
          background: darkMode 
            ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
            : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
          justifyContent: 'flex-end',
          gap: '12px',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Button 
          onClick={handleClose} 
          variant="outlined"
          className={classes.modernButton}
          style={{
            color: '#ef4444',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            backgroundColor: 'rgba(239, 68, 68, 0.05)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          Cancelar
        </Button>
        <Button 
          onClick={handleSave} 
          variant="contained"
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
          startIcon={<FiCheck />}
        >
          {open === 'edit' ? 'Salvar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}