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
  CircularProgress
} from '@material-ui/core';
import {
  FiX,
  FiPlus,
  FiTrash2,
  FiArrowRight,
  FiChevronDown,
  FiRefreshCw,
  FiPlay,
  FiStop,
  FiSettings,
  FiEye,
  FiGitBranch
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import api from '../../services/api';
import toastError from '../../errors/toastError';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  section: {
    marginBottom: theme.spacing(3)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: theme.spacing(2),
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b'
  },
  flowCard: {
    padding: theme.spacing(2),
    border: `2px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#e0e0e0'}`,
    borderRadius: 12,
    cursor: 'pointer',
    transition: 'all 0.2s',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'transparent',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.06)' 
        : '#f5f5f5'
    },
    '&.selected': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.type === 'dark' 
        ? `${theme.palette.primary.main}20` 
        : `${theme.palette.primary.light}20`
    },
    '&.disabled': {
      opacity: 0.5,
      cursor: 'not-allowed'
    }
  },
  previewBox: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : '#f8f9fa',
    borderRadius: 12,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`
  },
  statusChip: {
    marginLeft: theme.spacing(1)
  },
  accordion: {
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'transparent',
    '&:before': {
      display: 'none'
    }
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
  tableContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : '#ffffff',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`,
  },
  tableCell: {
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0',
  },
  warningBox: {
    padding: 16,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 193, 7, 0.15)' 
      : '#fff3cd',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 193, 7, 0.3)' : '#ffc107'}`,
    borderRadius: 8,
  },
  warningText: {
    color: theme.palette.type === 'dark' ? '#fbbf24' : '#856404',
  },
}));

export default function FlowBuilderCallFlowModal({
  open,
  close,
  onSave,
  onUpdate,
  data,
  variables,
  setVariables,
  currentFlowId // ID do fluxo atual para evitar auto-chamada
}) {
  const classes = useStyles();
  const theme = useTheme();
  
  // Obter cor da categoria do node (callFlow está na categoria Integrações - ciano)
  const nodeCategoryColor = getNodeColorByCategory('callFlow');
  const darkMode = theme.palette.type === 'dark';
  
  // Inicializar nodeData - os dados podem estar em data.data ou diretamente em data
  const getInitialNodeData = () => {
    const nodeData = data?.data || data || {};
    return {
      name: nodeData.name || '',
      flowId: nodeData.flowId || '',
      flowName: nodeData.flowName || '',
      variableMappings: nodeData.variableMappings || [],
      returnMappings: nodeData.returnMappings || [],
      waitForCompletion: nodeData.waitForCompletion !== undefined ? nodeData.waitForCompletion : true,
      timeout: nodeData.timeout || 300,
      onTimeout: nodeData.onTimeout || 'continue',
      onError: nodeData.onError || 'continue',
      description: nodeData.description || '',
      ...nodeData
    };
  };

  const [nodeData, setNodeData] = useState(getInitialNodeData());

  const [selectedFlow, setSelectedFlow] = useState(null);
  const [availableFlows, setAvailableFlows] = useState([]);
  const [loadingFlows, setLoadingFlows] = useState(false);
  const [flowVariables, setFlowVariables] = useState({}); // Variáveis de cada fluxo
  const [newMapping, setNewMapping] = useState({
    sourceVariable: '',
    targetVariable: '',
    defaultValue: ''
  });
  const [newReturnMapping, setNewReturnMapping] = useState({
    sourceVariable: '',
    targetVariable: ''
  });

  // Buscar fluxos disponíveis
  useEffect(() => {
    if (open === 'create' || open === 'edit') {
      const fetchFlows = async () => {
        setLoadingFlows(true);
        try {
          const { data: responseData } = await api.get('/flowbuilder');
          const flows = responseData.flows || [];
          
          // Filtrar fluxo atual para evitar auto-chamada
          const filteredFlows = currentFlowId 
            ? flows.filter(flow => flow.id !== parseInt(currentFlowId))
            : flows;
          
          setAvailableFlows(filteredFlows);
          
          // Buscar variáveis de cada fluxo
          const flowVarsMap = {};
          for (const flow of filteredFlows) {
            try {
              const { data: flowData } = await api.get(`/flowbuilder/flow/${flow.id}`);
              if (flowData.flow && flowData.variables) {
                flowVarsMap[flow.id] = Object.keys(flowData.variables || {});
              }
            } catch (err) {
              console.warn(`Could not load variables for flow ${flow.id}:`, err);
              flowVarsMap[flow.id] = [];
            }
          }
          setFlowVariables(flowVarsMap);
        } catch (err) {
          toastError(err);
          toast.error('Erro ao carregar lista de fluxos');
        } finally {
          setLoadingFlows(false);
        }
      };
      
      fetchFlows();
    }
  }, [open, currentFlowId]);

  useEffect(() => {
    // Só carregar dados quando o modal estiver aberto
    if (open === 'create' || open === 'edit') {
      if (data) {
        // Os dados podem estar em data.data (quando vem do node) ou diretamente em data
        const nodeDataFromProps = data.data || data;
        
        // Só atualizar se realmente houver dados
        if (nodeDataFromProps && (nodeDataFromProps.name || nodeDataFromProps.flowId)) {
          setNodeData({
            name: nodeDataFromProps.name || '',
            flowId: nodeDataFromProps.flowId || '',
            flowName: nodeDataFromProps.flowName || '',
            variableMappings: Array.isArray(nodeDataFromProps.variableMappings) ? nodeDataFromProps.variableMappings : [],
            returnMappings: Array.isArray(nodeDataFromProps.returnMappings) ? nodeDataFromProps.returnMappings : [],
            waitForCompletion: nodeDataFromProps.waitForCompletion !== undefined ? nodeDataFromProps.waitForCompletion : true,
            timeout: nodeDataFromProps.timeout || 300,
            onTimeout: nodeDataFromProps.onTimeout || 'continue',
            onError: nodeDataFromProps.onError || 'continue',
            description: nodeDataFromProps.description || ''
          });

          // Selecionar o fluxo se houver flowId
          if (nodeDataFromProps.flowId && availableFlows.length > 0) {
            const flow = availableFlows.find(f => f.id === nodeDataFromProps.flowId || f.id === parseInt(nodeDataFromProps.flowId));
            if (flow) {
              setSelectedFlow(flow);
            }
          }
        }
      } else {
        // Resetar quando não há dados (criação de novo node)
        setNodeData({
          name: '',
          flowId: '',
          flowName: '',
          variableMappings: [],
          returnMappings: [],
          waitForCompletion: true,
          timeout: 300,
          onTimeout: 'continue',
          onError: 'continue',
          description: ''
        });
        setSelectedFlow(null);
      }
    }
  }, [data, availableFlows, open]);

  const handleFlowSelect = (flow) => {
    // Validação: verificar se não está criando loop circular
    if (currentFlowId && flow.id === parseInt(currentFlowId)) {
      toast.error('Não é possível chamar o próprio fluxo (evita loop infinito)');
      return;
    }
    
    setSelectedFlow(flow);
    setNodeData(prev => ({
      ...prev,
      flowId: flow.id,
      flowName: flow.name,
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
    // Validações
    if (!nodeData.name || !nodeData.name.trim()) {
      toast.error('Por favor, informe um nome para o node');
      return;
    }
    
    if (!selectedFlow || !nodeData.flowId) {
      toast.error('Por favor, selecione um fluxo de destino');
      return;
    }
    
    // Validação de loop circular
    if (currentFlowId && nodeData.flowId === parseInt(currentFlowId)) {
      toast.error('Não é possível chamar o próprio fluxo (evita loop infinito)');
      return;
    }
    
    // Preparar dados para salvar - garantir que flowId seja número
    const saveData = {
      name: nodeData.name,
      flowId: parseInt(nodeData.flowId),
      flowName: nodeData.flowName || selectedFlow?.name || '',
      variableMappings: nodeData.variableMappings || [],
      returnMappings: nodeData.returnMappings || [],
      waitForCompletion: nodeData.waitForCompletion !== undefined ? nodeData.waitForCompletion : true,
      timeout: nodeData.timeout || 300,
      onTimeout: nodeData.onTimeout || 'continue',
      onError: nodeData.onError || 'continue',
      description: nodeData.description || ''
    };

    // Verificar se está editando (data.id existe) ou criando novo
    const isEditing = data?.id || (data?.data && Object.keys(data.data || {}).length > 0);
    
    if (isEditing) {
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
      maxWidth="md"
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
        }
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
        <Box
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }}
        />
        
        <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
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
            <FiGitBranch style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {data?.id ? 'Editar Chamada de Fluxo' : 'Configurar Chamada de Fluxo'}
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
        </Box>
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

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

        {/* Seleção de Fluxo */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Selecionar Fluxo de Destino
          </Typography>

          {loadingFlows ? (
            <Box display="flex" justifyContent="center" alignItems="center" py={4}>
              <CircularProgress size={40} />
              <Typography variant="body2" style={{ marginLeft: 16, color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                Carregando fluxos...
              </Typography>
            </Box>
          ) : availableFlows.length === 0 ? (
            <Paper className={classes.warningBox}>
              <Typography variant="body2" className={classes.warningText}>
                ⚠️ Nenhum fluxo disponível. Crie fluxos antes de usar este node.
              </Typography>
            </Paper>
          ) : (
            <Grid container spacing={2}>
              {availableFlows.map((flow) => {
                const flowVars = flowVariables[flow.id] || [];
                const isCurrentFlow = currentFlowId && flow.id === parseInt(currentFlowId);
                
                return (
                  <Grid item xs={12} md={6} key={flow.id}>
                    <Paper 
                      className={`${classes.flowCard} ${selectedFlow?.id === flow.id ? 'selected' : ''} ${isCurrentFlow ? 'disabled' : ''}`}
                      onClick={() => !isCurrentFlow && handleFlowSelect(flow)}
                      style={{
                        cursor: isCurrentFlow ? 'not-allowed' : 'pointer'
                      }}
                    >
                      <Box display="flex" alignItems="center" gap={1} mb={1}>
                        <FiArrowRight style={{ fontSize: '18px', color: nodeCategoryColor }} />
                        <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          {flow.name}
                        </Typography>
                        <Chip 
                          label={flow.active ? 'Ativo' : 'Inativo'} 
                          size="small" 
                          color={flow.active ? 'primary' : 'default'}
                          className={classes.statusChip}
                        />
                        {isCurrentFlow && (
                          <Chip 
                            label="Fluxo Atual" 
                            size="small" 
                            color="secondary"
                            className={classes.statusChip}
                          />
                        )}
                      </Box>
                      {flowVars.length > 0 && (
                        <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} display="block" mb={1}>
                          Variáveis: {flowVars.slice(0, 5).join(', ')}{flowVars.length > 5 ? '...' : ''}
                        </Typography>
                      )}
                      {isCurrentFlow && (
                        <Typography variant="caption" style={{ color: '#ef4444' }} display="block">
                          Não pode chamar o próprio fluxo
                        </Typography>
                      )}
                    </Paper>
                  </Grid>
                );
              })}
            </Grid>
          )}
        </Box>

        {selectedFlow && (
          <>
            <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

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
                    label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Aguardar conclusão do fluxo</span>}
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
                        <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Ação em Timeout</InputLabel>
                        <Select
                          value={nodeData.onTimeout}
                          onChange={(e) => setNodeData(prev => ({ ...prev, onTimeout: e.target.value }))}
                          label="Ação em Timeout"
                          style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                        >
                          <MenuItem value="continue" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Continuar fluxo</MenuItem>
                          <MenuItem value="stop" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Parar fluxo</MenuItem>
                          <MenuItem value="retry" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Tentar novamente</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth variant="outlined" size="small">
                        <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Ação em Erro</InputLabel>
                        <Select
                          value={nodeData.onError}
                          onChange={(e) => setNodeData(prev => ({ ...prev, onError: e.target.value }))}
                          label="Ação em Erro"
                          style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                        >
                          <MenuItem value="continue" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Continuar fluxo</MenuItem>
                          <MenuItem value="stop" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Parar fluxo</MenuItem>
                          <MenuItem value="retry" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Tentar novamente</MenuItem>
                        </Select>
                      </FormControl>
                    </Grid>
                  </>
                )}
              </Grid>
            </Box>

            <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

            {/* Mapeamento de Variáveis */}
            <Box className={classes.section}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <FiRefreshCw style={{ fontSize: '18px', color: nodeCategoryColor }} />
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
                      <TableContainer component={Paper} className={classes.tableContainer} style={{ marginBottom: 16 }}>
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell className={classes.tableCell}>Variável Local</TableCell>
                              <TableCell className={classes.tableCell}>Variável do Fluxo</TableCell>
                              <TableCell className={classes.tableCell}>Valor Padrão</TableCell>
                              <TableCell className={classes.tableCell} width={50}>Ações</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {nodeData.variableMappings.map((mapping, index) => (
                              <TableRow key={index}>
                                <TableCell className={classes.tableCell}>{mapping.sourceVariable}</TableCell>
                                <TableCell className={classes.tableCell}>{mapping.targetVariable}</TableCell>
                                <TableCell className={classes.tableCell}>{mapping.defaultValue || '-'}</TableCell>
                                <TableCell className={classes.tableCell}>
                                  <IconButton 
                                    size="small" 
                                    onClick={() => handleRemoveVariableMapping(index)}
                                    style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}
                                  >
                                    <FiTrash2 />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}

                    {/* Adicionar Novo Mapeamento */}
                    <Paper variant="outlined" style={{ 
                      padding: 16,
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.03)' : '#ffffff',
                      border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`
                    }}>
                      <Typography variant="subtitle2" style={{ marginBottom: 12, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                        Adicionar Mapeamento
                      </Typography>
                      
                      <Grid container spacing={2}>
                        <Grid item xs={4}>
                          <FormControl fullWidth variant="outlined" size="small">
                            <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Variável Local</InputLabel>
                            <Select
                              value={newMapping.sourceVariable}
                              onChange={(e) => setNewMapping(prev => ({ ...prev, sourceVariable: e.target.value }))}
                              label="Variável Local"
                              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                            >
                              {(Array.isArray(variables) ? variables : Object.keys(variables || {})).map((variable) => (
                                <MenuItem key={variable} value={variable} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                                  {variable}
                                </MenuItem>
                              ))}
                              {(!variables || (Array.isArray(variables) ? variables.length === 0 : Object.keys(variables).length === 0)) && (
                                <MenuItem disabled>Nenhuma variável disponível</MenuItem>
                              )}
                            </Select>
                          </FormControl>
                        </Grid>
                        
                        <Grid item xs={4}>
                          <FormControl fullWidth variant="outlined" size="small">
                            <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Variável do Fluxo</InputLabel>
                            <Select
                              value={newMapping.targetVariable}
                              onChange={(e) => setNewMapping(prev => ({ ...prev, targetVariable: e.target.value }))}
                              label="Variável do Fluxo"
                              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                            >
                              {(flowVariables[selectedFlow.id] || []).map((variable) => (
                                <MenuItem key={variable} value={variable} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                                  {variable}
                                </MenuItem>
                              ))}
                              {(!flowVariables[selectedFlow.id] || flowVariables[selectedFlow.id].length === 0) && (
                                <MenuItem disabled>Nenhuma variável disponível</MenuItem>
                              )}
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
                            <FiPlus />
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
                  <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                    <Box display="flex" alignItems="center" gap={1}>
                      <FiRefreshCw style={{ fontSize: '18px', color: nodeCategoryColor }} />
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
                        <TableContainer component={Paper} className={classes.tableContainer} style={{ marginBottom: 16 }}>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell className={classes.tableCell}>Variável do Fluxo</TableCell>
                                <TableCell className={classes.tableCell}>Variável Local</TableCell>
                                <TableCell className={classes.tableCell} width={50}>Ações</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {nodeData.returnMappings.map((mapping, index) => (
                                <TableRow key={index}>
                                  <TableCell className={classes.tableCell}>{mapping.sourceVariable}</TableCell>
                                  <TableCell className={classes.tableCell}>{mapping.targetVariable}</TableCell>
                                  <TableCell className={classes.tableCell}>
                                    <IconButton 
                                      size="small" 
                                      onClick={() => handleRemoveReturnMapping(index)}
                                      style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}
                                    >
                                      <FiTrash2 />
                                    </IconButton>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      )}

                      {/* Adicionar Novo Mapeamento de Retorno */}
                      <Paper variant="outlined" style={{ 
                        padding: 16,
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.03)' : '#ffffff',
                        border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`
                      }}>
                        <Typography variant="subtitle2" style={{ marginBottom: 12, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          Adicionar Mapeamento de Retorno
                        </Typography>
                        
                        <Grid container spacing={2}>
                          <Grid item xs={5}>
                            <FormControl fullWidth variant="outlined" size="small">
                              <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Variável do Fluxo</InputLabel>
                              <Select
                                value={newReturnMapping.sourceVariable}
                                onChange={(e) => setNewReturnMapping(prev => ({ ...prev, sourceVariable: e.target.value }))}
                                label="Variável do Fluxo"
                                style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                              >
                                {(flowVariables[selectedFlow.id] || []).map((variable) => (
                                  <MenuItem key={variable} value={variable} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                                    {variable}
                                  </MenuItem>
                                ))}
                                {(!flowVariables[selectedFlow.id] || flowVariables[selectedFlow.id].length === 0) && (
                                  <MenuItem disabled>Nenhuma variável disponível</MenuItem>
                                )}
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
                              <FiPlus />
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
                <Typography variant="body2" fontWeight="bold" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  Fluxo de Destino: {selectedFlow.name} (ID: {selectedFlow.id})
                </Typography>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} gutterBottom>
                  Status: {selectedFlow.active ? 'Ativo' : 'Inativo'}
                </Typography>
                
                <Box mt={2}>
                  <Typography variant="body2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Configurações:
                  </Typography>
                  <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                    • Aguardar conclusão: {nodeData.waitForCompletion ? 'Sim' : 'Não'}
                  </Typography>
                  {nodeData.waitForCompletion && (
                    <>
                      <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                        • Timeout: {nodeData.timeout} segundos
                      </Typography>
                      <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                        • Ação em timeout: {nodeData.onTimeout === 'continue' ? 'Continuar' : nodeData.onTimeout === 'stop' ? 'Parar' : 'Tentar novamente'}
                      </Typography>
                      <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                        • Ação em erro: {nodeData.onError === 'continue' ? 'Continuar' : nodeData.onError === 'stop' ? 'Parar' : 'Tentar novamente'}
                      </Typography>
                    </>
                  )}
                </Box>

                <Box mt={2}>
                  <Typography variant="body2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Mapeamentos:
                  </Typography>
                  <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                    • Variáveis de entrada: {nodeData.variableMappings.length}
                  </Typography>
                  {nodeData.waitForCompletion && (
                    <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                      • Variáveis de retorno: {nodeData.returnMappings.length}
                    </Typography>
                  )}
                </Box>
              </Box>
            </Box>
          </>
        )}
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
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
          }}
        >
          Cancelar
        </Button>
        <Button 
          onClick={handleSave} 
          variant="contained"
          disabled={!nodeData.name || !selectedFlow}
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            opacity: (!nodeData.name || !selectedFlow) ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (nodeData.name && selectedFlow) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
