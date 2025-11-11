import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  FormControlLabel,
  Switch,
  Typography,
  IconButton,
  Tooltip
} from '@material-ui/core';
import {
  FiX,
  FiMessageSquare,
  FiHash,
  FiCheck,
  FiToggleLeft,
  FiToggleRight
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import { SYSTEM_VARIABLES_LIST } from '../../constants/systemVariables';

const useStyles = makeStyles((theme) => ({
  root: {
    display: 'flex',
    flexWrap: 'wrap',
  },
  textField: {
    marginRight: theme.spacing(1),
    flex: 1,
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
  variableSelector: {
    marginBottom: theme.spacing(2),
    padding: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(241, 245, 249, 0.6)',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'}`,
  },
  systemVariableChip: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(33, 150, 243, 0.2)' 
      : '#e3f2fd',
    color: theme.palette.type === 'dark' ? '#90caf9' : '#1976d2',
    margin: theme.spacing(0.5),
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(33, 150, 243, 0.3)' 
        : '#bbdefb',
      transform: 'translateY(-1px)',
    },
  },
  customVariableChip: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(156, 39, 176, 0.2)' 
      : '#f3e5f5',
    color: theme.palette.type === 'dark' ? '#ce93d8' : '#7b1fa2',
    margin: theme.spacing(0.5),
    transition: 'all 0.2s ease',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(156, 39, 176, 0.3)' 
        : '#e1bee7',
      transform: 'translateY(-1px)',
    },
  },
  variableContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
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

const FlowBuilderAddInputNodeModal = ({ open, onClose, onSave, initialData = null, existingVariables = {} }) => {
  const classes = useStyles();
  const theme = useTheme();
  
  // Obter cor da categoria do node (input está na categoria Balões)
  const nodeCategoryColor = getNodeColorByCategory('input');
  const darkMode = theme.palette.type === 'dark';
  
  const [userMessage, setUserMessage] = useState('');
  const [variableName, setVariableName] = useState('');
  const [useExistingVariable, setUseExistingVariable] = useState(false);
  const [selectedVariable, setSelectedVariable] = useState('');

  useEffect(() => {
    if (initialData) {
      setUserMessage(initialData.userMessage || '');
      const varName = initialData.variableName || '';
      setVariableName(varName);
      
      // Verificar se a variável já existe
      const allVariables = [...SYSTEM_VARIABLES_LIST, ...Object.keys(existingVariables)];
      if (varName && allVariables.includes(varName)) {
        setUseExistingVariable(true);
        setSelectedVariable(varName);
      } else {
        setUseExistingVariable(false);
        setSelectedVariable('');
      }
    } else {
      setUserMessage('');
      setVariableName('');
      setUseExistingVariable(false);
      setSelectedVariable('');
    }
  }, [initialData, open, existingVariables]);

  const handleSave = () => {
    const finalVariableName = useExistingVariable ? selectedVariable : variableName.trim();
    
    if (!userMessage.trim() || !finalVariableName) {
      alert('Por favor, preencha todos os campos obrigatórios.');
      return;
    }

    const nodeData = {
      userMessage: userMessage.trim(),
      variableName: finalVariableName,
    };

    onSave(nodeData);
    handleClose();
  };

  const handleClose = () => {
    setUserMessage('');
    setVariableName('');
    setUseExistingVariable(false);
    setSelectedVariable('');
    onClose();
  };

  const handleVariableToggle = (checked) => {
    setUseExistingVariable(checked);
    if (checked) {
      setVariableName('');
    } else {
      setSelectedVariable('');
    }
  };

  const handleVariableSelect = (variable) => {
    setSelectedVariable(variable);
  };

  // Obter todas as variáveis disponíveis
  const allVariables = [...SYSTEM_VARIABLES_LIST, ...Object.keys(existingVariables)];
  const systemVariables = SYSTEM_VARIABLES_LIST;
  const customVariables = Object.keys(existingVariables);

  return (
    <Dialog 
      open={open} 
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
            <FiMessageSquare style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {initialData ? 'Editar Nó de Entrada' : 'Adicionar Nó de Entrada'}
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
      
      <DialogContent
        style={{
          padding: '28px',
          backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Box className={classes.sectionContainer}>
          <Typography className={classes.sectionTitle}>
            <FiMessageSquare style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Mensagem para o usuário
          </Typography>
          
          <TextField
            label="Mensagem para o usuário"
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            fullWidth
            margin="normal"
            variant="outlined"
            placeholder="Digite a mensagem que será exibida para o usuário"
            required
            className={classes.modernInput}
          />
          
          <Box className={classes.variableSelector}>
            <FormControlLabel
              control={
                <Switch
                  checked={useExistingVariable}
                  onChange={(e) => handleVariableToggle(e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Typography style={{ 
                  fontSize: '14px',
                  fontWeight: 500,
                  color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                }}>
                  Usar variável existente
                </Typography>
              }
            />
          </Box>

          {useExistingVariable ? (
            <Box>
              <Typography className={classes.sectionTitle} style={{ marginTop: '20px', marginBottom: '12px' }}>
                <FiHash style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Selecionar Variável
              </Typography>
              
              <FormControl fullWidth margin="normal" variant="outlined" className={classes.modernSelect}>
                <InputLabel 
                  style={{
                    color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                  }}
                >
                  Selecionar Variável
                </InputLabel>
                <Select
                  value={selectedVariable}
                  onChange={(e) => handleVariableSelect(e.target.value)}
                  label="Selecionar Variável"
                  style={{
                    borderRadius: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                  }}
                >
                  {systemVariables.length > 0 && (
                    <MenuItem disabled style={{ 
                      fontWeight: 600, 
                      color: darkMode ? 'rgba(33, 150, 243, 0.8)' : '#1976d2',
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Variáveis do Sistema
                    </MenuItem>
                  )}
                  {systemVariables.map((variable) => (
                    <MenuItem key={variable} value={variable}>
                      <Box display="flex" alignItems="center">
                        <Chip 
                          label={variable} 
                          size="small" 
                          className={classes.systemVariableChip}
                          style={{ marginRight: 8 }}
                        />
                        <Typography variant="body2" style={{ 
                          fontSize: '13px',
                          color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                        }}>
                          {`{{${variable}}}`}
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                  
                  {customVariables.length > 0 && (
                    <MenuItem disabled style={{ 
                      fontWeight: 600, 
                      color: darkMode ? 'rgba(156, 39, 176, 0.8)' : '#7b1fa2',
                      marginTop: 8,
                      fontSize: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}>
                      Variáveis Personalizadas
                    </MenuItem>
                  )}
                  {customVariables.map((variable) => (
                    <MenuItem key={variable} value={variable}>
                      <Box display="flex" alignItems="center">
                        <Chip 
                          label={variable} 
                          size="small" 
                          className={classes.customVariableChip}
                          style={{ marginRight: 8 }}
                        />
                        <Typography variant="body2" style={{ 
                          fontSize: '13px',
                          color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                        }}>
                          {`{{${variable}}}`}
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              {allVariables.length > 0 && (
                <Box style={{ marginTop: '16px' }}>
                  <Typography variant="body2" style={{ 
                    marginBottom: '12px',
                    fontSize: '13px',
                    fontWeight: 500,
                    color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8',
                  }}>
                    Variáveis disponíveis:
                  </Typography>
                  <Box className={classes.variableContainer}>
                    {systemVariables.map((variable) => (
                      <Chip
                        key={variable}
                        label={`{{${variable}}}`}
                        size="small"
                        className={classes.systemVariableChip}
                        onClick={() => handleVariableSelect(variable)}
                        clickable
                      />
                    ))}
                    {customVariables.map((variable) => (
                      <Chip
                        key={variable}
                        label={`{{${variable}}}`}
                        size="small"
                        className={classes.customVariableChip}
                        onClick={() => handleVariableSelect(variable)}
                        clickable
                      />
                    ))}
                  </Box>
                </Box>
              )}
            </Box>
          ) : (
            <Box>
              <Typography className={classes.sectionTitle} style={{ marginTop: '20px', marginBottom: '12px' }}>
                <FiHash style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Nome da Variável
              </Typography>
              
              <TextField
                label="Nome da variável"
                value={variableName}
                onChange={(e) => setVariableName(e.target.value)}
                fullWidth
                margin="normal"
                variant="outlined"
                placeholder="Digite o nome da variável onde será armazenada a resposta"
                required
                helperText="Esta variável será criada para armazenar a resposta do usuário"
                className={classes.modernInput}
                FormHelperTextProps={{
                  style: {
                    fontSize: '12px',
                    color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8',
                  }
                }}
              />
            </Box>
          )}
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
          disabled={!userMessage.trim() || (!useExistingVariable && !variableName.trim()) || (useExistingVariable && !selectedVariable)}
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
          }}
          onMouseEnter={(e) => {
            if (!e.currentTarget.disabled) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
          startIcon={<FiCheck />}
        >
          {initialData ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FlowBuilderAddInputNodeModal;