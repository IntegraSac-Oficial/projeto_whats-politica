import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  IconButton,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Divider,
  Paper,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction
} from '@material-ui/core';
import {
  Close,
  Add,
  Delete,
  Menu,
  DragIndicator
} from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';
import FlowBuilderVariablesButton from '../FlowBuilderVariablesButton';

const useStyles = makeStyles((theme) => ({
  dialogTitle: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing(2, 3),
    backgroundColor: '#f5f5f5',
    borderBottom: '1px solid #e0e0e0'
  },
  titleContent: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1)
  },
  dialogContent: {
    padding: theme.spacing(3),
    minHeight: 400,
    minWidth: 600
  },
  section: {
    marginBottom: theme.spacing(3)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: theme.spacing(2),
    color: '#333'
  },
  optionItem: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(1),
    border: '1px solid #e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fafafa'
  },
  optionInput: {
    flex: 1
  },
  addButton: {
    marginTop: theme.spacing(1)
  },
  previewBox: {
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0'
  },
  menuOption: {
    padding: theme.spacing(1),
    margin: theme.spacing(0.5, 0),
    backgroundColor: '#fff',
    border: '1px solid #ddd',
    borderRadius: 4,
    cursor: 'pointer',
    '&:hover': {
      backgroundColor: '#f0f0f0'
    }
  }
}));

export default function FlowBuilderMenuModal({
  open,
  close,
  onSave,
  onUpdate,
  data,
  variables,
  setVariables
}) {
  const classes = useStyles();
  const [nodeData, setNodeData] = useState({
    name: '',
    message: '',
    options: [],
    waitTime: 30,
    invalidMessage: 'Opção inválida. Por favor, escolha uma das opções disponíveis.',
    ...data
  });

  const [newOption, setNewOption] = useState({ text: '', value: '', description: '' });

  useEffect(() => {
    if (data) {
      setNodeData({
        name: data.name || '',
        message: data.message || '',
        options: data.options || [],
        waitTime: data.waitTime || 30,
        invalidMessage: data.invalidMessage || 'Opção inválida. Por favor, escolha uma das opções disponíveis.',
        ...data
      });
    }
  }, [data]);

  const handleAddOption = () => {
    if (newOption.text && newOption.value) {
      setNodeData(prev => ({
        ...prev,
        options: [...prev.options, { ...newOption, id: Date.now() }]
      }));
      setNewOption({ text: '', value: '', description: '' });
    }
  };

  const handleRemoveOption = (index) => {
    setNodeData(prev => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index)
    }));
  };

  const handleOptionChange = (index, field, value) => {
    setNodeData(prev => ({
      ...prev,
      options: prev.options.map((option, i) => 
        i === index ? { ...option, [field]: value } : option
      )
    }));
  };

  const handleSave = () => {
    const saveData = {
      ...nodeData,
      type: 'menu',
      id: data?.id || `menu_${Date.now()}`
    };

    if (data?.id) {
      onUpdate(saveData);
    } else {
      onSave(saveData);
    }
    
    close('create');
  };

  const handleClose = () => {
    close('create');
  };

  const insertVariable = (variable) => {
    // Implementar inserção de variável no campo ativo
    console.log('Inserir variável:', variable);
  };

  return (
    <Dialog 
      open={open === 'create' || open === 'edit'} 
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        style: {
          borderRadius: '12px',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle className={classes.dialogTitle}>
        <div className={classes.titleContent}>
          <Menu color="primary" />
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {data?.id ? 'Editar Menu' : 'Configurar Menu'}
          </Typography>
        </div>
        <IconButton onClick={handleClose} size="small">
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {/* Configurações Básicas */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Configurações Básicas
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Nome do Node"
                value={nodeData.name}
                onChange={(e) => setNodeData(prev => ({ ...prev, name: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
              />
            </Grid>
            
            <Grid item xs={12}>
              <Box display="flex" alignItems="center" gap={1}>
                <TextField
                  label="Mensagem do Menu"
                  value={nodeData.message}
                  onChange={(e) => setNodeData(prev => ({ ...prev, message: e.target.value }))}
                  fullWidth
                  multiline
                  rows={3}
                  variant="outlined"
                  size="small"
                  placeholder="Digite a mensagem que será exibida junto com as opções do menu..."
                />
                <FlowBuilderVariablesButton
                  variables={variables}
                  setVariables={setVariables}
                  onInsertVariable={insertVariable}
                />
              </Box>
            </Grid>

            <Grid item xs={6}>
              <TextField
                label="Tempo de Espera (segundos)"
                type="number"
                value={nodeData.waitTime}
                onChange={(e) => setNodeData(prev => ({ ...prev, waitTime: parseInt(e.target.value) }))}
                fullWidth
                variant="outlined"
                size="small"
                inputProps={{ min: 1, max: 300 }}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Mensagem para Opção Inválida"
                value={nodeData.invalidMessage}
                onChange={(e) => setNodeData(prev => ({ ...prev, invalidMessage: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Mensagem exibida quando o usuário escolhe uma opção inválida"
              />
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Opções do Menu */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Opções do Menu
          </Typography>

          {/* Lista de Opções Existentes */}
          {nodeData.options.length > 0 && (
            <Paper variant="outlined" style={{ marginBottom: 16 }}>
              <List dense>
                {nodeData.options.map((option, index) => (
                  <ListItem key={index} divider>
                    <DragIndicator style={{ marginRight: 8, color: '#999' }} />
                    <ListItemText
                      primary={`${option.value} - ${option.text}`}
                      secondary={option.description}
                    />
                    <ListItemSecondaryAction>
                      <IconButton 
                        edge="end" 
                        onClick={() => handleRemoveOption(index)}
                        size="small"
                      >
                        <Delete />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            </Paper>
          )}

          {/* Adicionar Nova Opção */}
          <Paper variant="outlined" style={{ padding: 16 }}>
            <Typography variant="subtitle2" style={{ marginBottom: 12 }}>
              Adicionar Nova Opção
            </Typography>
            
            <Grid container spacing={2}>
              <Grid item xs={3}>
                <TextField
                  label="Valor"
                  value={newOption.value}
                  onChange={(e) => setNewOption(prev => ({ ...prev, value: e.target.value }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  placeholder="1, 2, 3..."
                />
              </Grid>
              
              <Grid item xs={5}>
                <TextField
                  label="Texto da Opção"
                  value={newOption.text}
                  onChange={(e) => setNewOption(prev => ({ ...prev, text: e.target.value }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  placeholder="Ex: Falar com Atendente"
                />
              </Grid>
              
              <Grid item xs={4}>
                <TextField
                  label="Descrição (opcional)"
                  value={newOption.description}
                  onChange={(e) => setNewOption(prev => ({ ...prev, description: e.target.value }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  placeholder="Descrição da opção"
                />
              </Grid>
            </Grid>
            
            <Button
              onClick={handleAddOption}
              startIcon={<Add />}
              variant="outlined"
              className={classes.addButton}
              disabled={!newOption.text || !newOption.value}
            >
              Adicionar Opção
            </Button>
          </Paper>
        </Box>

        {/* Preview */}
        {nodeData.message && nodeData.options.length > 0 && (
          <Box className={classes.section}>
            <Typography className={classes.sectionTitle}>
              Preview do Menu
            </Typography>
            
            <Box className={classes.previewBox}>
              <Typography variant="body2" style={{ marginBottom: 12 }}>
                {nodeData.message}
              </Typography>
              
              {nodeData.options.map((option, index) => (
                <Box key={index} className={classes.menuOption}>
                  <Typography variant="body2">
                    <strong>{option.value}</strong> - {option.text}
                    {option.description && (
                      <Typography variant="caption" display="block" color="textSecondary">
                        {option.description}
                      </Typography>
                    )}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions style={{ padding: '16px 24px' }}>
        <Button onClick={handleClose} color="primary">
          Cancelar
        </Button>
        <Button 
          onClick={handleSave} 
          color="primary" 
          variant="contained"
          disabled={!nodeData.name || !nodeData.message || nodeData.options.length === 0}
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}