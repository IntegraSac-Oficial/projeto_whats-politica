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
  IconButton
} from '@material-ui/core';
import {
  Close,
  Input
} from '@material-ui/icons';
import { makeStyles } from '@material-ui/core/styles';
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
    padding: '16px',
    borderRadius: '12px',
    marginBottom: '16px',
  },
  variableSelector: {
    marginBottom: theme.spacing(2),
  },
  systemVariableChip: {
    backgroundColor: '#e3f2fd',
    color: '#1976d2',
    margin: theme.spacing(0.5),
  },
  customVariableChip: {
    backgroundColor: '#f3e5f5',
    color: '#7b1fa2',
    margin: theme.spacing(0.5),
  },
  variableContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
  },
}));

const FlowBuilderAddInputNodeModal = ({ open, onClose, onSave, initialData = null, existingVariables = {} }) => {
  const classes = useStyles();
  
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
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center">
            <Input style={{ marginRight: 8 }} />
            <Typography variant="h6">
              {initialData ? 'Editar Nó de Entrada' : 'Adicionar Nó de Entrada'}
            </Typography>
          </Box>
          <IconButton onClick={handleClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Box className={classes.sectionContainer}>
          <TextField
            label="Mensagem para o usuário"
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            fullWidth
            margin="normal"
            variant="outlined"
            placeholder="Digite a mensagem que será exibida para o usuário"
            required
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
              label="Usar variável existente"
            />
          </Box>

          {useExistingVariable ? (
            <Box>
              <FormControl fullWidth margin="normal" variant="outlined">
                <InputLabel>Selecionar Variável</InputLabel>
                <Select
                  value={selectedVariable}
                  onChange={(e) => handleVariableSelect(e.target.value)}
                  label="Selecionar Variável"
                >
                  {systemVariables.length > 0 && (
                    <MenuItem disabled style={{ fontWeight: 'bold', color: '#1976d2' }}>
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
                        <Typography variant="body2">
                          {`{{${variable}}}`}
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                  
                  {customVariables.length > 0 && (
                    <MenuItem disabled style={{ fontWeight: 'bold', color: '#7b1fa2', marginTop: 8 }}>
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
                        <Typography variant="body2">
                          {`{{${variable}}}`}
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              {allVariables.length > 0 && (
                <Box>
                  <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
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
            />
          )}
        </Box>
      </DialogContent>
      
      <DialogActions>
        <Button onClick={handleClose} color="secondary">
          Cancelar
        </Button>
        <Button 
          onClick={handleSave} 
          color="primary" 
          variant="contained"
          disabled={!userMessage.trim() || (!useExistingVariable && !variableName.trim()) || (useExistingVariable && !selectedVariable)}
        >
          {initialData ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default FlowBuilderAddInputNodeModal;