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
  Chip,
  Switch,
  FormControlLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ButtonGroup
} from '@material-ui/core';
import {
  Close,
  Add,
  Delete,
  AccountTree,
  Code,
  ExpandMore,
  PlayArrow,
  Stop,
  CompareArrows,
  Functions,
  Visibility,
  Edit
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
    minHeight: 600,
    minWidth: 800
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
  conditionRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0'
  },
  logicalOperator: {
    padding: theme.spacing(1, 2),
    backgroundColor: theme.palette.primary.main,
    color: 'white',
    borderRadius: 4,
    fontSize: '0.875rem',
    fontWeight: 'bold',
    minWidth: 60,
    textAlign: 'center'
  },
  previewBox: {
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0',
    fontFamily: 'monospace',
    fontSize: '0.875rem'
  },
  pathCard: {
    padding: theme.spacing(2),
    border: '2px solid #e0e0e0',
    borderRadius: 8,
    marginBottom: theme.spacing(1),
    '&.true-path': {
      borderColor: '#4caf50',
      backgroundColor: '#e8f5e8'
    },
    '&.false-path': {
      borderColor: '#f44336',
      backgroundColor: '#ffeaea'
    }
  },
  accordion: {
    marginBottom: theme.spacing(2),
    '&:before': {
      display: 'none'
    }
  },
  operatorButton: {
    minWidth: 80,
    fontSize: '0.75rem'
  }
}));

const COMPARISON_OPERATORS = [
  { value: '==', label: 'Igual (==)', description: 'Valores são iguais' },
  { value: '!=', label: 'Diferente (!=)', description: 'Valores são diferentes' },
  { value: '>', label: 'Maior (>)', description: 'Primeiro valor é maior' },
  { value: '>=', label: 'Maior ou igual (>=)', description: 'Primeiro valor é maior ou igual' },
  { value: '<', label: 'Menor (<)', description: 'Primeiro valor é menor' },
  { value: '<=', label: 'Menor ou igual (<=)', description: 'Primeiro valor é menor ou igual' },
  { value: 'contains', label: 'Contém', description: 'Texto contém substring' },
  { value: 'startsWith', label: 'Inicia com', description: 'Texto inicia com substring' },
  { value: 'endsWith', label: 'Termina com', description: 'Texto termina com substring' },
  { value: 'isEmpty', label: 'Está vazio', description: 'Valor está vazio ou nulo' },
  { value: 'isNotEmpty', label: 'Não está vazio', description: 'Valor não está vazio' },
  { value: 'regex', label: 'Regex', description: 'Corresponde à expressão regular' }
];

const LOGICAL_OPERATORS = [
  { value: 'AND', label: 'E (AND)', description: 'Todas as condições devem ser verdadeiras' },
  { value: 'OR', label: 'OU (OR)', description: 'Pelo menos uma condição deve ser verdadeira' }
];

const VARIABLE_TYPES = [
  { value: 'variable', label: 'Variável' },
  { value: 'value', label: 'Valor fixo' },
  { value: 'function', label: 'Função' }
];

export default function FlowBuilderAddIfNodeModal({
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
    conditions: [],
    logicalOperator: 'AND',
    truePath: { name: 'Verdadeiro', description: '' },
    falsePath: { name: 'Falso', description: '' },
    description: '',
    ...data
  });

  const [newCondition, setNewCondition] = useState({
    leftOperand: '',
    leftOperandType: 'variable',
    operator: '==',
    rightOperand: '',
    rightOperandType: 'value',
    description: ''
  });

  useEffect(() => {
    if (data) {
      setNodeData({
        name: data.name || '',
        conditions: data.conditions || [],
        logicalOperator: data.logicalOperator || 'AND',
        truePath: data.truePath || { name: 'Verdadeiro', description: '' },
        falsePath: data.falsePath || { name: 'Falso', description: '' },
        description: data.description || '',
        ...data
      });
    }
  }, [data]);

  const handleAddCondition = () => {
    if (newCondition.leftOperand && newCondition.operator) {
      const condition = {
        ...newCondition,
        id: Date.now()
      };
      
      setNodeData(prev => ({
        ...prev,
        conditions: [...prev.conditions, condition]
      }));
      
      setNewCondition({
        leftOperand: '',
        leftOperandType: 'variable',
        operator: '==',
        rightOperand: '',
        rightOperandType: 'value',
        description: ''
      });
    }
  };

  const handleRemoveCondition = (index) => {
    setNodeData(prev => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index)
    }));
  };

  const handleConditionChange = (index, field, value) => {
    setNodeData(prev => ({
      ...prev,
      conditions: prev.conditions.map((condition, i) => 
        i === index ? { ...condition, [field]: value } : condition
      )
    }));
  };

  const generateConditionPreview = () => {
    if (nodeData.conditions.length === 0) return 'Nenhuma condição definida';
    
    const conditionStrings = nodeData.conditions.map(condition => {
      const left = condition.leftOperandType === 'variable' ? `{${condition.leftOperand}}` : condition.leftOperand;
      const right = condition.rightOperandType === 'variable' ? `{${condition.rightOperand}}` : `"${condition.rightOperand}"`;
      
      if (['isEmpty', 'isNotEmpty'].includes(condition.operator)) {
        return `${left} ${condition.operator}`;
      }
      
      return `${left} ${condition.operator} ${right}`;
    });
    
    return conditionStrings.join(` ${nodeData.logicalOperator} `);
  };

  const handleSave = () => {
    const saveData = {
      ...nodeData,
      type: 'if',
      id: data?.id || `if_${Date.now()}`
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

  const getOperatorDescription = (operator) => {
    const op = COMPARISON_OPERATORS.find(o => o.value === operator);
    return op ? op.description : '';
  };

  return (
    <Dialog 
      open={open === 'create' || open === 'edit'} 
      onClose={handleClose}
      maxWidth="lg"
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
          <AccountTree color="primary" />
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {data?.id ? 'Editar Condição (If)' : 'Configurar Condição (If)'}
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
                placeholder="Descreva o propósito desta condição..."
              />
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Operador Lógico */}
        {nodeData.conditions.length > 1 && (
          <Box className={classes.section}>
            <Typography className={classes.sectionTitle}>
              Operador Lógico entre Condições
            </Typography>

            <ButtonGroup variant="outlined" color="primary">
              {LOGICAL_OPERATORS.map((op) => (
                <Button
                  key={op.value}
                  variant={nodeData.logicalOperator === op.value ? 'contained' : 'outlined'}
                  onClick={() => setNodeData(prev => ({ ...prev, logicalOperator: op.value }))}
                  className={classes.operatorButton}
                >
                  {op.label}
                </Button>
              ))}
            </ButtonGroup>
            
            <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
              {LOGICAL_OPERATORS.find(op => op.value === nodeData.logicalOperator)?.description}
            </Typography>
          </Box>
        )}

        {/* Condições */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Condições
          </Typography>

          {/* Lista de Condições Existentes */}
          {nodeData.conditions.length > 0 && (
            <Box mb={2}>
              {nodeData.conditions.map((condition, index) => (
                <Box key={index}>
                  {index > 0 && (
                    <Box display="flex" justifyContent="center" my={1}>
                      <div className={classes.logicalOperator}>
                        {nodeData.logicalOperator}
                      </div>
                    </Box>
                  )}
                  
                  <Paper className={classes.conditionRow}>
                    <Grid container spacing={2} alignItems="center">
                      <Grid item xs={2}>
                        <Typography variant="body2" fontWeight="bold">
                          {condition.leftOperandType === 'variable' ? `{${condition.leftOperand}}` : condition.leftOperand}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {condition.leftOperandType}
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={2}>
                        <Chip 
                          label={COMPARISON_OPERATORS.find(op => op.value === condition.operator)?.label || condition.operator}
                          size="small"
                          color="primary"
                        />
                      </Grid>
                      
                      {!['isEmpty', 'isNotEmpty'].includes(condition.operator) && (
                        <Grid item xs={2}>
                          <Typography variant="body2" fontWeight="bold">
                            {condition.rightOperandType === 'variable' ? `{${condition.rightOperand}}` : `"${condition.rightOperand}"`}
                          </Typography>
                          <Typography variant="caption" color="textSecondary">
                            {condition.rightOperandType}
                          </Typography>
                        </Grid>
                      )}
                      
                      <Grid item xs={condition.description ? 4 : 5}>
                        {condition.description && (
                          <Typography variant="body2" color="textSecondary">
                            {condition.description}
                          </Typography>
                        )}
                      </Grid>
                      
                      <Grid item xs={1}>
                        <IconButton 
                          size="small" 
                          onClick={() => handleRemoveCondition(index)}
                        >
                          <Delete />
                        </IconButton>
                      </Grid>
                    </Grid>
                  </Paper>
                </Box>
              ))}
            </Box>
          )}

          {/* Adicionar Nova Condição */}
          <Accordion className={classes.accordion}>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Box display="flex" alignItems="center" gap={1}>
                <Add color="primary" />
                <Typography variant="subtitle2" fontWeight="bold">
                  Adicionar Nova Condição
                </Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box width="100%">
                <Grid container spacing={2}>
                  {/* Operando Esquerdo */}
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>
                      Operando Esquerdo
                    </Typography>
                    
                    <Grid container spacing={1}>
                      <Grid item xs={4}>
                        <FormControl fullWidth variant="outlined" size="small">
                          <InputLabel>Tipo</InputLabel>
                          <Select
                            value={newCondition.leftOperandType}
                            onChange={(e) => setNewCondition(prev => ({ ...prev, leftOperandType: e.target.value }))}
                            label="Tipo"
                          >
                            {VARIABLE_TYPES.map((type) => (
                              <MenuItem key={type.value} value={type.value}>
                                {type.label}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                      
                      <Grid item xs={8}>
                        {newCondition.leftOperandType === 'variable' ? (
                          <FormControl fullWidth variant="outlined" size="small">
                            <InputLabel>Variável</InputLabel>
                            <Select
                              value={newCondition.leftOperand}
                              onChange={(e) => setNewCondition(prev => ({ ...prev, leftOperand: e.target.value }))}
                              label="Variável"
                            >
                              {variables?.map((variable) => (
                                <MenuItem key={variable} value={variable}>
                                  {variable}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        ) : (
                          <TextField
                            label={newCondition.leftOperandType === 'function' ? 'Função' : 'Valor'}
                            value={newCondition.leftOperand}
                            onChange={(e) => setNewCondition(prev => ({ ...prev, leftOperand: e.target.value }))}
                            fullWidth
                            variant="outlined"
                            size="small"
                            placeholder={newCondition.leftOperandType === 'function' ? 'Ex: length(texto)' : 'Digite o valor'}
                          />
                        )}
                      </Grid>
                    </Grid>
                  </Grid>

                  {/* Operador */}
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>
                      Operador de Comparação
                    </Typography>
                    
                    <FormControl fullWidth variant="outlined" size="small">
                      <InputLabel>Operador</InputLabel>
                      <Select
                        value={newCondition.operator}
                        onChange={(e) => setNewCondition(prev => ({ ...prev, operator: e.target.value }))}
                        label="Operador"
                      >
                        {COMPARISON_OPERATORS.map((op) => (
                          <MenuItem key={op.value} value={op.value}>
                            {op.label}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    
                    <Typography variant="caption" color="textSecondary" style={{ marginTop: 4, display: 'block' }}>
                      {getOperatorDescription(newCondition.operator)}
                    </Typography>
                  </Grid>

                  {/* Operando Direito */}
                  {!['isEmpty', 'isNotEmpty'].includes(newCondition.operator) && (
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2" gutterBottom>
                        Operando Direito
                      </Typography>
                      
                      <Grid container spacing={1}>
                        <Grid item xs={4}>
                          <FormControl fullWidth variant="outlined" size="small">
                            <InputLabel>Tipo</InputLabel>
                            <Select
                              value={newCondition.rightOperandType}
                              onChange={(e) => setNewCondition(prev => ({ ...prev, rightOperandType: e.target.value }))}
                              label="Tipo"
                            >
                              {VARIABLE_TYPES.map((type) => (
                                <MenuItem key={type.value} value={type.value}>
                                  {type.label}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Grid>
                        
                        <Grid item xs={8}>
                          {newCondition.rightOperandType === 'variable' ? (
                            <FormControl fullWidth variant="outlined" size="small">
                              <InputLabel>Variável</InputLabel>
                              <Select
                                value={newCondition.rightOperand}
                                onChange={(e) => setNewCondition(prev => ({ ...prev, rightOperand: e.target.value }))}
                                label="Variável"
                              >
                                {variables?.map((variable) => (
                                  <MenuItem key={variable} value={variable}>
                                    {variable}
                                  </MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          ) : (
                            <TextField
                              label={newCondition.rightOperandType === 'function' ? 'Função' : 'Valor'}
                              value={newCondition.rightOperand}
                              onChange={(e) => setNewCondition(prev => ({ ...prev, rightOperand: e.target.value }))}
                              fullWidth
                              variant="outlined"
                              size="small"
                              placeholder={newCondition.rightOperandType === 'function' ? 'Ex: now()' : 'Digite o valor'}
                            />
                          )}
                        </Grid>
                      </Grid>
                    </Grid>
                  )}

                  {/* Descrição */}
                  <Grid item xs={12} md={6}>
                    <Typography variant="subtitle2" gutterBottom>
                      Descrição (opcional)
                    </Typography>
                    
                    <TextField
                      label="Descrição da condição"
                      value={newCondition.description}
                      onChange={(e) => setNewCondition(prev => ({ ...prev, description: e.target.value }))}
                      fullWidth
                      variant="outlined"
                      size="small"
                      placeholder="Ex: Verifica se usuário é premium"
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <Button
                      onClick={handleAddCondition}
                      startIcon={<Add />}
                      variant="outlined"
                      color="primary"
                      disabled={!newCondition.leftOperand || !newCondition.operator}
                    >
                      Adicionar Condição
                    </Button>
                  </Grid>
                </Grid>
              </Box>
            </AccordionDetails>
          </Accordion>
        </Box>

        <Divider />

        {/* Caminhos de Execução */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Caminhos de Execução
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper className={`${classes.pathCard} true-path`}>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <PlayArrow style={{ color: '#4caf50' }} />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Caminho Verdadeiro
                  </Typography>
                </Box>
                
                <TextField
                  label="Nome do caminho"
                  value={nodeData.truePath.name}
                  onChange={(e) => setNodeData(prev => ({
                    ...prev,
                    truePath: { ...prev.truePath, name: e.target.value }
                  }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  style={{ marginBottom: 8 }}
                />
                
                <TextField
                  label="Descrição"
                  value={nodeData.truePath.description}
                  onChange={(e) => setNodeData(prev => ({
                    ...prev,
                    truePath: { ...prev.truePath, description: e.target.value }
                  }))}
                  fullWidth
                  multiline
                  rows={2}
                  variant="outlined"
                  size="small"
                  placeholder="O que acontece quando a condição é verdadeira"
                />
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper className={`${classes.pathCard} false-path`}>
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Stop style={{ color: '#f44336' }} />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Caminho Falso
                  </Typography>
                </Box>
                
                <TextField
                  label="Nome do caminho"
                  value={nodeData.falsePath.name}
                  onChange={(e) => setNodeData(prev => ({
                    ...prev,
                    falsePath: { ...prev.falsePath, name: e.target.value }
                  }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  style={{ marginBottom: 8 }}
                />
                
                <TextField
                  label="Descrição"
                  value={nodeData.falsePath.description}
                  onChange={(e) => setNodeData(prev => ({
                    ...prev,
                    falsePath: { ...prev.falsePath, description: e.target.value }
                  }))}
                  fullWidth
                  multiline
                  rows={2}
                  variant="outlined"
                  size="small"
                  placeholder="O que acontece quando a condição é falsa"
                />
              </Paper>
            </Grid>
          </Grid>
        </Box>

        {/* Preview */}
        {nodeData.conditions.length > 0 && (
          <Box className={classes.section}>
            <Typography className={classes.sectionTitle}>
              Preview da Condição
            </Typography>
            
            <Box className={classes.previewBox}>
              <Typography variant="body2" fontWeight="bold" gutterBottom>
                IF ({generateConditionPreview()})
              </Typography>
              <Typography variant="body2" style={{ color: '#4caf50', marginLeft: 16 }}>
                THEN → {nodeData.truePath.name}
              </Typography>
              <Typography variant="body2" style={{ color: '#f44336', marginLeft: 16 }}>
                ELSE → {nodeData.falsePath.name}
              </Typography>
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
          disabled={!nodeData.name || nodeData.conditions.length === 0}
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}