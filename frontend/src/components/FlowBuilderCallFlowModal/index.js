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
  TableRow
} from '@material-ui/core';
import {
  Close,
  Add,
  Delete,
  CallMade,
  ExpandMore,
  SwapHoriz,
  PlayArrow,
  Stop,
  Settings,
  Visibility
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
  flowCard: {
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
  },
  variableMapping: {
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0'
  },
  mappingRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(1),
    backgroundColor: 'white',
    borderRadius: 4,
    border: '1px solid #e0e0e0'
  },
  previewBox: {
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0'
  },
  statusChip: {
    marginLeft: theme.spacing(1)
  },
  accordion: {
    marginBottom: theme.spacing(2),
    '&:before': {
      display: 'none'
    }
  }
}));

// Mock data para fluxos disponíveis
const AVAILABLE_FLOWS = [
  {
    id: 'flow_1',
    name: 'Atendimento Inicial',
    description: 'Fluxo para primeiro contato com cliente',
    variables: ['nome', 'telefone', 'email'],
    returnVariables: ['status_atendimento', 'proximo_passo'],
    status: 'active'
  },
  {
    id: 'flow_2',
    name: 'Suporte Técnico',
    description: 'Fluxo para resolução de problemas técnicos',
    variables: ['problema', 'urgencia', 'categoria'],
    returnVariables: ['solucao', 'tempo_resolucao', 'satisfacao'],
    status: 'active'
  },
  {
    id: 'flow_3',
    name: 'Vendas',
    description: 'Fluxo para processo de vendas',
    variables: ['produto_interesse', 'orcamento', 'prazo'],
    returnVariables: ['proposta', 'valor_final', 'status_venda'],
    status: 'draft'
  }
];

export default function FlowBuilderCallFlowModal({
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
    targetFlowId: '',
    targetFlowName: '',
    variableMappings: [],
    returnMappings: [],
    waitForCompletion: true,
    timeout: 300,
    onTimeout: 'continue',
    onError: 'continue',
    description: '',
    ...data
  });

  const [selectedFlow, setSelectedFlow] = useState(null);
  const [newMapping, setNewMapping] = useState({
    sourceVariable: '',
    targetVariable: '',
    defaultValue: ''
  });
  const [newReturnMapping, setNewReturnMapping] = useState({
    sourceVariable: '',
    targetVariable: ''
  });

  useEffect(() => {
    if (data) {
      setNodeData({
        name: data.name || '',
        targetFlowId: data.targetFlowId || '',
        targetFlowName: data.targetFlowName || '',
        variableMappings: data.variableMappings || [],
        returnMappings: data.returnMappings || [],
        waitForCompletion: data.waitForCompletion !== undefined ? data.waitForCompletion : true,
        timeout: data.timeout || 300,
        onTimeout: data.onTimeout || 'continue',
        onError: data.onError || 'continue',
        description: data.description || '',
        ...data
      });

      if (data.targetFlowId) {
        const flow = AVAILABLE_FLOWS.find(f => f.id === data.targetFlowId);
        setSelectedFlow(flow);
      }
    }
  }, [data]);

  const handleFlowSelect = (flow) => {
    setSelectedFlow(flow);
    setNodeData(prev => ({
      ...prev,
      targetFlowId: flow.id,
      targetFlowName: flow.name,
      variableMappings: [],
      returnMappings: []
    }));
  };

  const handleAddVariableMapping = () => {
    if (newMapping.sourceVariable && newMapping.targetVariable) {
      setNodeData(prev => ({
        ...prev,
        variableMappings: [...prev.variableMappings, { ...newMapping, id: Date.now() }]
      }));
      setNewMapping({ sourceVariable: '', targetVariable: '', defaultValue: '' });
    }
  };

  const handleRemoveVariableMapping = (index) => {
    setNodeData(prev => ({
      ...prev,
      variableMappings: prev.variableMappings.filter((_, i) => i !== index)
    }));
  };

  const handleAddReturnMapping = () => {
    if (newReturnMapping.sourceVariable && newReturnMapping.targetVariable) {
      setNodeData(prev => ({
        ...prev,
        returnMappings: [...prev.returnMappings, { ...newReturnMapping, id: Date.now() }]
      }));
      setNewReturnMapping({ sourceVariable: '', targetVariable: '' });
    }
  };

  const handleRemoveReturnMapping = (index) => {
    setNodeData(prev => ({
      ...prev,
      returnMappings: prev.returnMappings.filter((_, i) => i !== index)
    }));
  };

  const handleSave = () => {
    const saveData = {
      ...nodeData,
      type: 'callflow',
      id: data?.id || `callflow_${Date.now()}`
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
          <CallMade color="primary" />
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {data?.id ? 'Editar Chamada de Fluxo' : 'Configurar Chamada de Fluxo'}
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
                placeholder="Descreva o propósito desta chamada de fluxo..."
              />
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Seleção de Fluxo */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Selecionar Fluxo de Destino
          </Typography>

          <Grid container spacing={2}>
            {AVAILABLE_FLOWS.map((flow) => (
              <Grid item xs={12} md={6} key={flow.id}>
                <Paper 
                  className={`${classes.flowCard} ${selectedFlow?.id === flow.id ? 'selected' : ''}`}
                  onClick={() => handleFlowSelect(flow)}
                >
                  <Box display="flex" alignItems="center" gap={1} mb={1}>
                    <CallMade color="primary" />
                    <Typography variant="subtitle2" fontWeight="bold">
                      {flow.name}
                    </Typography>
                    <Chip 
                      label={flow.status === 'active' ? 'Ativo' : 'Rascunho'} 
                      size="small" 
                      color={flow.status === 'active' ? 'primary' : 'default'}
                      className={classes.statusChip}
                    />
                  </Box>
                  <Typography variant="body2" color="textSecondary" mb={1}>
                    {flow.description}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    Variáveis: {flow.variables.join(', ')}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>

        {selectedFlow && (
          <>
            <Divider />

            {/* Configurações de Execução */}
            <Box className={classes.section}>
              <Typography className={classes.sectionTitle}>
                Configurações de Execução
              </Typography>

              <Grid container spacing={2}>
                <Grid item xs={12} md={6}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={nodeData.waitForCompletion}
                        onChange={(e) => setNodeData(prev => ({ ...prev, waitForCompletion: e.target.checked }))}
                        color="primary"
                      />
                    }
                    label="Aguardar conclusão do fluxo"
                  />
                </Grid>

                {nodeData.waitForCompletion && (
                  <>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Timeout (segundos)"
                        type="number"
                        value={nodeData.timeout}
                        onChange={(e) => setNodeData(prev => ({ ...prev, timeout: parseInt(e.target.value) || 300 }))}
                        fullWidth
                        variant="outlined"
                        size="small"
                        inputProps={{ min: 30, max: 3600 }}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth variant="outlined" size="small">
                        <InputLabel>Ação em Timeout</InputLabel>
                        <Select
                          value={nodeData.onTimeout}
                          onChange={(e) => setNodeData(prev => ({ ...prev, onTimeout: e.target.value }))}
                          label="Ação em Timeout"
                        >
                          <MenuItem value="continue">Continuar fluxo</MenuItem>
                          <MenuItem value="stop">Parar fluxo</MenuItem>
                          <MenuItem value="retry">Tentar novamente</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth variant="outlined" size="small">
                        <InputLabel>Ação em Erro</InputLabel>
                        <Select
                          value={nodeData.onError}
                          onChange={(e) => setNodeData(prev => ({ ...prev, onError: e.target.value }))}
                          label="Ação em Erro"
                        >
                          <MenuItem value="continue">Continuar fluxo</MenuItem>
                          <MenuItem value="stop">Parar fluxo</MenuItem>
                          <MenuItem value="retry">Tentar novamente</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                  </>
                )}
              </Grid>
            </Box>

            <Divider />

            {/* Mapeamento de Variáveis */}
            <Box className={classes.section}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <SwapHoriz color="primary" />
                    <Typography className={classes.sectionTitle} style={{ margin: 0 }}>
                      Mapeamento de Variáveis de Entrada
                    </Typography>
                    <Chip 
                      label={nodeData.variableMappings.length} 
                      size="small" 
                      color="primary" 
                    />
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Box width="100%">
                    {/* Lista de Mapeamentos Existentes */}
                    {nodeData.variableMappings.length > 0 && (
                      <TableContainer component={Paper} variant="outlined" style={{ marginBottom: 16 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Variável Local</TableCell>
                              <TableCell>Variável do Fluxo</TableCell>
                              <TableCell>Valor Padrão</TableCell>
                              <TableCell width={50}>Ações</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {nodeData.variableMappings.map((mapping, index) => (
                              <TableRow key={index}>
                                <TableCell>{mapping.sourceVariable}</TableCell>
                                <TableCell>{mapping.targetVariable}</TableCell>
                                <TableCell>{mapping.defaultValue || '-'}</TableCell>
                                <TableCell>
                                  <IconButton 
                                    size="small" 
                                    onClick={() => handleRemoveVariableMapping(index)}
                                  >
                                    <Delete />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}

                    {/* Adicionar Novo Mapeamento */}
                    <Paper variant="outlined" style={{ padding: 16 }}>
                      <Typography variant="subtitle2" style={{ marginBottom: 12 }}>
                        Adicionar Mapeamento
                      </Typography>
                      
                      <Grid container spacing={2}>
                        <Grid item xs={4}>
                          <FormControl fullWidth variant="outlined" size="small">
                            <InputLabel>Variável Local</InputLabel>
                            <Select
                              value={newMapping.sourceVariable}
                              onChange={(e) => setNewMapping(prev => ({ ...prev, sourceVariable: e.target.value }))}
                              label="Variável Local"
                            >
                              {variables?.map((variable) => (
                                <MenuItem key={variable} value={variable}>
                                  {variable}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Grid>
                        
                        <Grid item xs={4}>
                          <FormControl fullWidth variant="outlined" size="small">
                            <InputLabel>Variável do Fluxo</InputLabel>
                            <Select
                              value={newMapping.targetVariable}
                              onChange={(e) => setNewMapping(prev => ({ ...prev, targetVariable: e.target.value }))}
                              label="Variável do Fluxo"
                            >
                              {selectedFlow.variables.map((variable) => (
                                <MenuItem key={variable} value={variable}>
                                  {variable}
                                </MenuItem>
                              ))}
                            </Select>
                          </FormControl>
                        </Grid>
                        
                        <Grid item xs={3}>
                          <TextField
                            label="Valor Padrão"
                            value={newMapping.defaultValue}
                            onChange={(e) => setNewMapping(prev => ({ ...prev, defaultValue: e.target.value }))}
                            fullWidth
                            variant="outlined"
                            size="small"
                            placeholder="Opcional"
                          />
                        </Grid>
                        
                        <Grid item xs={1}>
                          <Button
                            onClick={handleAddVariableMapping}
                            variant="outlined"
                            size="small"
                            disabled={!newMapping.sourceVariable || !newMapping.targetVariable}
                            style={{ minWidth: 'auto', padding: '6px 8px' }}
                          >
                            <Add />
                          </Button>
                        </Grid>
                      </Grid>
                    </Paper>
                  </Box>
                </AccordionDetails>
              </Accordion>

              {/* Mapeamento de Retorno */}
              {nodeData.waitForCompletion && (
                <Accordion className={classes.accordion}>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <SwapHoriz color="secondary" />
                      <Typography className={classes.sectionTitle} style={{ margin: 0 }}>
                        Mapeamento de Variáveis de Retorno
                      </Typography>
                      <Chip 
                        label={nodeData.returnMappings.length} 
                        size="small" 
                        color="secondary" 
                      />
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Box width="100%">
                      {/* Lista de Mapeamentos de Retorno */}
                      {nodeData.returnMappings.length > 0 && (
                        <TableContainer component={Paper} variant="outlined" style={{ marginBottom: 16 }}>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Variável do Fluxo</TableCell>
                                <TableCell>Variável Local</TableCell>
                                <TableCell width={50}>Ações</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {nodeData.returnMappings.map((mapping, index) => (
                                <TableRow key={index}>
                                  <TableCell>{mapping.sourceVariable}</TableCell>
                                  <TableCell>{mapping.targetVariable}</TableCell>
                                  <TableCell>
                                    <IconButton 
                                      size="small" 
                                      onClick={() => handleRemoveReturnMapping(index)}
                                    >
                                      <Delete />
                                    </IconButton>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      )}

                      {/* Adicionar Novo Mapeamento de Retorno */}
                      <Paper variant="outlined" style={{ padding: 16 }}>
                        <Typography variant="subtitle2" style={{ marginBottom: 12 }}>
                          Adicionar Mapeamento de Retorno
                        </Typography>
                        
                        <Grid container spacing={2}>
                          <Grid item xs={5}>
                            <FormControl fullWidth variant="outlined" size="small">
                              <InputLabel>Variável do Fluxo</InputLabel>
                              <Select
                                value={newReturnMapping.sourceVariable}
                                onChange={(e) => setNewReturnMapping(prev => ({ ...prev, sourceVariable: e.target.value }))}
                                label="Variável do Fluxo"
                              >
                                {selectedFlow.returnVariables.map((variable) => (
                                  <MenuItem key={variable} value={variable}>
                                    {variable}
                                  </MenuItem>
                                ))}
                              </Select>
                            </FormControl>
                          </Grid>
                          
                          <Grid item xs={5}>
                            <TextField
                              label="Variável Local"
                              value={newReturnMapping.targetVariable}
                              onChange={(e) => setNewReturnMapping(prev => ({ ...prev, targetVariable: e.target.value }))}
                              fullWidth
                              variant="outlined"
                              size="small"
                              placeholder="Nome da variável local"
                            />
                          </Grid>
                          
                          <Grid item xs={2}>
                            <Button
                              onClick={handleAddReturnMapping}
                              variant="outlined"
                              size="small"
                              disabled={!newReturnMapping.sourceVariable || !newReturnMapping.targetVariable}
                              style={{ minWidth: 'auto', padding: '6px 8px' }}
                            >
                              <Add />
                            </Button>
                          </Grid>
                        </Grid>
                      </Paper>
                    </Box>
                  </AccordionDetails>
                </Accordion>
              )}
            </Box>

            {/* Preview */}
            <Box className={classes.section}>
              <Typography className={classes.sectionTitle}>
                Preview da Configuração
              </Typography>
              
              <Box className={classes.previewBox}>
                <Typography variant="body2" fontWeight="bold" gutterBottom>
                  Fluxo de Destino: {selectedFlow.name}
                </Typography>
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  {selectedFlow.description}
                </Typography>
                
                <Box mt={2}>
                  <Typography variant="body2" fontWeight="bold">
                    Configurações:
                  </Typography>
                  <Typography variant="body2">
                    • Aguardar conclusão: {nodeData.waitForCompletion ? 'Sim' : 'Não'}
                  </Typography>
                  {nodeData.waitForCompletion && (
                    <>
                      <Typography variant="body2">
                        • Timeout: {nodeData.timeout} segundos
                      </Typography>
                      <Typography variant="body2">
                        • Ação em timeout: {nodeData.onTimeout}
                      </Typography>
                      <Typography variant="body2">
                        • Ação em erro: {nodeData.onError}
                      </Typography>
                    </>
                  )}
                </Box>

                <Box mt={2}>
                  <Typography variant="body2" fontWeight="bold">
                    Mapeamentos: {nodeData.variableMappings.length} entrada(s), {nodeData.returnMappings.length} retorno(s)
                  </Typography>
                </Box>
              </Box>
            </Box>
          </>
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
          disabled={!nodeData.name || !selectedFlow}
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}