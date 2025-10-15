import React from 'react';
import {
  Button,
  IconButton,
  MenuItem,
  Select,
  TextField,
  Typography,
  Box,
} from '@material-ui/core';
import DeleteIcon from '@material-ui/icons/Delete';
import { toast } from 'react-toastify';

export default function FlowBuilderJSONReturnVariableSetter({
  variables = {},
  setters = {},
  setSetters,
  defaultSetterValue = '{{}}',
  clipboard = false,
  setClipboard,
}) {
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

  const handleAddVariable = () => {
    const filteredVariables = Object.keys(variables).filter(
      variable => !Object.keys(setters).includes(variable),
    );

    if (filteredVariables.length === 0) {
      toast.error('Todas as variáveis já foram definidas');
      return;
    }

    setSetters(prev => ({
      ...prev,
      [filteredVariables[0]]: defaultSetterValue,
    }));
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
      
      <Button
        variant="outlined"
        onClick={handleAddVariable}
        disabled={Object.keys(variables).length === Object.keys(setters).length}
      >
        Definir nova variável
      </Button>
    </Box>
  );
}