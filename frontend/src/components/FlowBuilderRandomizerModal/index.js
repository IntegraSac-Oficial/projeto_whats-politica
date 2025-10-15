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
  ListItemSecondaryAction,
  Slider,
  Chip,
  LinearProgress
} from '@material-ui/core';
import {
  Close,
  Add,
  Delete,
  Casino,
  DragIndicator,
  Shuffle,
  BarChart
} from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';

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
    minHeight: 500,
    minWidth: 700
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
    padding: theme.spacing(2),
    border: '1px solid #e0e0e0',
    borderRadius: 8,
    backgroundColor: '#fafafa'
  },
  weightSlider: {
    width: 120,
    marginLeft: theme.spacing(2),
    marginRight: theme.spacing(2)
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
  probabilityBar: {
    height: 8,
    borderRadius: 4,
    marginTop: theme.spacing(1)
  },
  randomTypeCard: {
    padding: theme.spacing(2),
    border: '2px solid #e0e0e0',
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'all 0.2s',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: '#f5f5f5'
    },
    '&.selected': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.primary.light + '20'
    }
  }
}));

const RANDOMIZER_TYPES = {
  EQUAL: 'equal',
  WEIGHTED: 'weighted',
  PERCENTAGE: 'percentage'
};

export default function FlowBuilderRandomizerModal({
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
    randomizerType: RANDOMIZER_TYPES.EQUAL,
    options: [],
    seed: '',
    description: '',
    ...data
  });

  const [newOption, setNewOption] = useState({ 
    name: '', 
    description: '', 
    weight: 1,
    percentage: 0
  });

  useEffect(() => {
    if (data) {
      setNodeData({
        name: data.name || '',
        randomizerType: data.randomizerType || RANDOMIZER_TYPES.EQUAL,
        options: data.options || [],
        seed: data.seed || '',
        description: data.description || '',
        ...data
      });
    }
  }, [data]);

  const handleAddOption = () => {
    if (newOption.name) {
      const option = {
        ...newOption,
        id: Date.now(),
        weight: nodeData.randomizerType === RANDOMIZER_TYPES.EQUAL ? 1 : newOption.weight,
        percentage: nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE ? newOption.percentage : 0
      };
      
      setNodeData(prev => ({
        ...prev,
        options: [...prev.options, option]
      }));
      
      setNewOption({ name: '', description: '', weight: 1, percentage: 0 });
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

  const calculateProbabilities = () => {
    if (nodeData.randomizerType === RANDOMIZER_TYPES.EQUAL) {
      const equalProb = 100 / nodeData.options.length;
      return nodeData.options.map(() => equalProb);
    }
    
    if (nodeData.randomizerType === RANDOMIZER_TYPES.WEIGHTED) {
      const totalWeight = nodeData.options.reduce((sum, option) => sum + option.weight, 0);
      return nodeData.options.map(option => (option.weight / totalWeight) * 100);
    }
    
    if (nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE) {
      return nodeData.options.map(option => option.percentage);
    }
    
    return [];
  };

  const getTotalPercentage = () => {
    if (nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE) {
      return nodeData.options.reduce((sum, option) => sum + option.percentage, 0);
    }
    return 100;
  };

  const handleSave = () => {
    const saveData = {
      ...nodeData,
      type: 'randomizer',
      id: data?.id || `randomizer_${Date.now()}`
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

  const probabilities = calculateProbabilities();
  const totalPercentage = getTotalPercentage();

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
          <Casino color="primary" />
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {data?.id ? 'Editar Randomizador' : 'Configurar Randomizador'}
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
              <TextField
                label="Descrição (opcional)"
                value={nodeData.description}
                onChange={(e) => setNodeData(prev => ({ ...prev, description: e.target.value }))}
                fullWidth
                multiline
                rows={2}
                variant="outlined"
                size="small"
                placeholder="Descreva o propósito deste randomizador..."
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Seed (opcional)"
                value={nodeData.seed}
                onChange={(e) => setNodeData(prev => ({ ...prev, seed: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Valor para garantir resultados reproduzíveis"
              />
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Tipo de Randomização */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Tipo de Randomização
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={4}>
              <Paper 
                className={`${classes.randomTypeCard} ${nodeData.randomizerType === RANDOMIZER_TYPES.EQUAL ? 'selected' : ''}`}
                onClick={() => setNodeData(prev => ({ ...prev, randomizerType: RANDOMIZER_TYPES.EQUAL }))}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Shuffle color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Igual
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Todas as opções têm a mesma probabilidade
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={4}>
              <Paper 
                className={`${classes.randomTypeCard} ${nodeData.randomizerType === RANDOMIZER_TYPES.WEIGHTED ? 'selected' : ''}`}
                onClick={() => setNodeData(prev => ({ ...prev, randomizerType: RANDOMIZER_TYPES.WEIGHTED }))}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <BarChart color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Por Peso
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Probabilidade baseada em pesos relativos
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={4}>
              <Paper 
                className={`${classes.randomTypeCard} ${nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE ? 'selected' : ''}`}
                onClick={() => setNodeData(prev => ({ ...prev, randomizerType: RANDOMIZER_TYPES.PERCENTAGE }))}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Casino color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Percentual
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Probabilidade definida por percentuais específicos
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Opções do Randomizador */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Opções do Randomizador
          </Typography>

          {/* Lista de Opções Existentes */}
          {nodeData.options.length > 0 && (
            <Paper variant="outlined" style={{ marginBottom: 16 }}>
              <List dense>
                {nodeData.options.map((option, index) => (
                  <ListItem key={index} divider>
                    <DragIndicator style={{ marginRight: 8, color: '#999' }} />
                    <ListItemText
                      primary={
                        <Box display="flex" alignItems="center" gap={1}>
                          <Typography variant="body2" fontWeight="bold">
                            {option.name}
                          </Typography>
                          <Chip 
                            label={`${probabilities[index]?.toFixed(1)}%`} 
                            size="small" 
                            color="primary" 
                          />
                        </Box>
                      }
                      secondary={option.description}
                    />
                    
                    {nodeData.randomizerType === RANDOMIZER_TYPES.WEIGHTED && (
                      <Box className={classes.weightSlider}>
                        <Typography variant="caption">Peso: {option.weight}</Typography>
                        <Slider
                          value={option.weight}
                          onChange={(e, value) => handleOptionChange(index, 'weight', value)}
                          min={1}
                          max={10}
                          step={1}
                          size="small"
                        />
                      </Box>
                    )}
                    
                    {nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE && (
                      <Box style={{ width: 100, marginRight: 16 }}>
                        <TextField
                          label="%"
                          type="number"
                          value={option.percentage}
                          onChange={(e) => handleOptionChange(index, 'percentage', parseFloat(e.target.value) || 0)}
                          size="small"
                          inputProps={{ min: 0, max: 100, step: 0.1 }}
                        />
                      </Box>
                    )}
                    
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
              <Grid item xs={nodeData.randomizerType === RANDOMIZER_TYPES.EQUAL ? 6 : 4}>
                <TextField
                  label="Nome da Opção"
                  value={newOption.name}
                  onChange={(e) => setNewOption(prev => ({ ...prev, name: e.target.value }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  placeholder="Ex: Caminho A"
                />
              </Grid>
              
              <Grid item xs={nodeData.randomizerType === RANDOMIZER_TYPES.EQUAL ? 6 : 4}>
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
              
              {nodeData.randomizerType === RANDOMIZER_TYPES.WEIGHTED && (
                <Grid item xs={4}>
                  <TextField
                    label="Peso"
                    type="number"
                    value={newOption.weight}
                    onChange={(e) => setNewOption(prev => ({ ...prev, weight: parseInt(e.target.value) || 1 }))}
                    fullWidth
                    variant="outlined"
                    size="small"
                    inputProps={{ min: 1, max: 10 }}
                  />
                </Grid>
              )}
              
              {nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE && (
                <Grid item xs={4}>
                  <TextField
                    label="Percentual (%)"
                    type="number"
                    value={newOption.percentage}
                    onChange={(e) => setNewOption(prev => ({ ...prev, percentage: parseFloat(e.target.value) || 0 }))}
                    fullWidth
                    variant="outlined"
                    size="small"
                    inputProps={{ min: 0, max: 100, step: 0.1 }}
                  />
                </Grid>
              )}
            </Grid>
            
            <Button
              onClick={handleAddOption}
              startIcon={<Add />}
              variant="outlined"
              className={classes.addButton}
              disabled={!newOption.name}
            >
              Adicionar Opção
            </Button>
          </Paper>

          {/* Validação de Percentual */}
          {nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE && nodeData.options.length > 0 && (
            <Box mt={2}>
              <Typography variant="body2" color={totalPercentage === 100 ? 'primary' : 'error'}>
                Total: {totalPercentage.toFixed(1)}% {totalPercentage !== 100 && '(deve somar 100%)'}
              </Typography>
              <LinearProgress 
                variant="determinate" 
                value={Math.min(totalPercentage, 100)} 
                color={totalPercentage === 100 ? 'primary' : 'secondary'}
                style={{ marginTop: 4 }}
              />
            </Box>
          )}
        </Box>

        {/* Preview */}
        {nodeData.options.length > 0 && (
          <Box className={classes.section}>
            <Typography className={classes.sectionTitle}>
              Preview das Probabilidades
            </Typography>
            
            <Box className={classes.previewBox}>
              {nodeData.options.map((option, index) => (
                <Box key={index} mb={1}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="body2" fontWeight="bold">
                      {option.name}
                    </Typography>
                    <Typography variant="body2" color="primary">
                      {probabilities[index]?.toFixed(1)}%
                    </Typography>
                  </Box>
                  <LinearProgress 
                    variant="determinate" 
                    value={probabilities[index] || 0} 
                    className={classes.probabilityBar}
                  />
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
          disabled={
            !nodeData.name || 
            nodeData.options.length === 0 || 
            (nodeData.randomizerType === RANDOMIZER_TYPES.PERCENTAGE && totalPercentage !== 100)
          }
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}