import React, { useState } from 'react';
import {
  Button,
  IconButton,
  MenuItem,
  Select,
  TextField,
  Typography,
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@material-ui/core';
import DeleteIcon from '@material-ui/icons/Delete';
import AddIcon from '@material-ui/icons/Add';
import { toast } from 'react-toastify';

export default function FlowBuilderJSONReturnVariableSetter({
  variables = {},
  setters = {},
  setSetters,
  setVariables,
  defaultSetterValue = '{{}}',
  clipboard = false,
  setClipboard,
}) {
  const [newVariableDialog, setNewVariableDialog] = useState(false);
  const [newVariableName, setNewVariableName] = useState('');

  const handleSetterKeyChange = (oldVariableName, newVariableName) => {
    if (Object.keys(setters).includes(newVariableName)) {
      toast.error('Variável já definida');
      return;
    }

    setSetters(prev => {
      const newSetters = { ...prev };
      newSetters[newVariableName] = newSetters[oldVariableName];
      delete newSetters[oldVariableName];
      return newSetters;
    });
  };

  const handleSetterChange = (variableName, value) => {
    setSetters(prev => ({
      ...prev,
      [variableName]: value,
    }));
  };

  const handleAddExistingVariable = () => {
    const filteredVariables = Object.keys(variables).filter(
      variable => !Object.keys(setters).includes(variable),
    );

    if (filteredVariables.length === 0) {
      toast.error('Todas as variáveis existentes já foram definidas');
      return;
    }

    setSetters(prev => ({
      ...prev,
      [filteredVariables[0]]: defaultSetterValue,
    }));
  };

  const handleAddNewVariable = () => {
    if (!newVariableName.trim()) {
      toast.error('Digite um nome para a variável');
      return;
    }

    if (Object.keys(setters).includes(newVariableName)) {
      toast.error('Variável já definida');
      return;
    }

    if (Object.keys(variables).includes(newVariableName)) {
      toast.error('Variável já existe no sistema');
      return;
    }

    // Adiciona a nova variável ao sistema
    if (setVariables) {
      setVariables(prev => ({
        ...prev,
        [newVariableName]: '',
      }));
    }

    // Adiciona a nova variável aos setters
    setSetters(prev => ({
      ...prev,
      [newVariableName]: defaultSetterValue,
    }));

    setNewVariableName('');
    setNewVariableDialog(false);
    toast.success(`Variável "${newVariableName}" adicionada com sucesso`);
  };

  const handleRemoveVariable = (variableName) => {
    setSetters(prev => {
      const newSetters = { ...prev };
      delete newSetters[variableName];
      return newSetters;
    });
  };

  const handleClipboard = async (variableName) => {
    if (!setClipboard) {
      toast.error('Função setClipboard não definida');
      return;
    }

    try {
      const value = await navigator.clipboard.readText();
      handleSetterChange(variableName, value);
      setClipboard(false);
      toast.success('Valor colado do clipboard');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao colar valor do clipboard');
      handleSetterChange(variableName, defaultSetterValue);
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Definir Variáveis de Retorno
      </Typography>
      
      {Object.keys(setters).map(variableName => (
        <Box key={variableName} display="flex" alignItems="center" mb={2} gap={1}>
          <Select
            value={variableName}
            onChange={(e) => handleSetterKeyChange(variableName, e.target.value)}
            variant="outlined"
            size="small"
            style={{ minWidth: 150 }}
          >
            {Object.keys(variables).map(variable => (
              <MenuItem key={variable} value={variable}>
                {variable}
              </MenuItem>
            ))}
          </Select>
          
          <TextField
            value={setters[variableName]}
            onChange={(e) => handleSetterChange(variableName, e.target.value)}
            size="small"
            variant="outlined"
            placeholder="Caminho JSON (ex: {{response.data.id}})"
            style={{ flex: 1 }}
          />
          
          {clipboard && (
            <Button
              variant="outlined"
              size="small"
              onClick={() => handleClipboard(variableName)}
            >
              Colar
            </Button>
          )}
          
          <IconButton
            size="small"
            onClick={() => handleRemoveVariable(variableName)}
          >
            <DeleteIcon />
          </IconButton>
        </Box>
      ))}
      
      <Box display="flex" gap={1} mt={2}>
        <Button
          variant="outlined"
          onClick={handleAddExistingVariable}
          disabled={Object.keys(variables).length === Object.keys(setters).length}
          startIcon={<AddIcon />}
        >
          Usar Variável Existente
        </Button>
        
        <Button
          variant="contained"
          color="primary"
          onClick={() => setNewVariableDialog(true)}
          startIcon={<AddIcon />}
        >
          Criar Nova Variável
        </Button>
      </Box>

      {/* Modal para criar nova variável */}
      <Dialog
        open={newVariableDialog}
        onClose={() => setNewVariableDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Criar Nova Variável</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Nome da Variável"
            type="text"
            fullWidth
            variant="outlined"
            value={newVariableName}
            onChange={(e) => setNewVariableName(e.target.value)}
            placeholder="Digite o nome da nova variável"
            helperText="Ex: userId, userName, productId, etc."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNewVariableDialog(false)} color="secondary">
            Cancelar
          </Button>
          <Button onClick={handleAddNewVariable} color="primary" variant="contained">
            Criar Variável
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}