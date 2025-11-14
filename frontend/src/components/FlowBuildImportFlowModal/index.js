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
  LinearProgress
} from '@material-ui/core';
import { Alert, AlertTitle } from '@material-ui/lab';
import {
  FiX,
  FiUpload,
  FiDownload,
  FiEye,
  FiChevronDown,
  FiCheckCircle,
  FiAlertCircle,
  FiAlertTriangle,
  FiInfo,
  FiCopy,
  FiGitMerge,
  FiRefreshCw,
  FiPlus
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import api from '../../services/api';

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
  uploadArea: {
    border: `2px dashed ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.2)' : '#ccc'}`,
    borderRadius: 8,
    padding: theme.spacing(4),
    textAlign: 'center',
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
    '&.dragover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.type === 'dark' 
        ? `${theme.palette.primary.main}20` 
        : `${theme.palette.primary.light}20`
    }
  },
  flowPreview: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : '#f8f9fa',
    borderRadius: 8,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`,
    marginBottom: theme.spacing(2)
  },
  nodeItem: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'white',
    borderRadius: 4,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`,
    marginBottom: theme.spacing(1)
  },
  importOption: {
    padding: theme.spacing(2),
    border: `2px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#e0e0e0'}`,
    borderRadius: 8,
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
    }
  },
  conflictItem: {
    padding: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 193, 7, 0.15)' 
      : '#fff3cd',
    borderRadius: 4,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 193, 7, 0.3)' : '#ffeaa7'}`,
    marginBottom: theme.spacing(1)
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
}));

const IMPORT_MODES = [
  {
    value: 'merge',
    label: 'Mesclar',
    icon: FiGitMerge,
    description: 'Adiciona os nodes do fluxo importado ao fluxo atual'
  },
  {
    value: 'replace',
    label: 'Substituir',
    icon: FiRefreshCw,
    description: 'Substitui completamente o fluxo atual pelo importado'
  },
  {
    value: 'copy',
    label: 'Criar Cópia',
    icon: FiCopy,
    description: 'Cria um novo fluxo com base no arquivo importado'
  }
];

export default function FlowBuildImportFlowModal({
  open,
  close,
  onClose,
  onImport,
  currentFlow,
  flows = []
}) {
  // Priorizar onClose sobre close para compatibilidade
  const handleCloseModal = onClose || close;
  const classes = useStyles();
  const theme = useTheme();
  
  // Usar cor primária do tema para este modal genérico
  const nodeCategoryColor = theme.palette.primary.main;
  const darkMode = theme.palette.type === 'dark';
  const [importData, setImportData] = useState({
    mode: 'merge',
    file: null,
    flowData: null,
    selectedFlow: null,
    preserveIds: false,
    resolveConflicts: 'auto'
  });

  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [conflicts, setConflicts] = useState([]);
  const [importSource, setImportSource] = useState('file'); // 'file' ou 'existing'

  useEffect(() => {
    if (!open) {
      resetModal();
    }
  }, [open]);

  const resetModal = () => {
    setImportData({
      mode: 'merge',
      file: null,
      flowData: null,
      selectedFlow: null,
      preserveIds: false,
      resolveConflicts: 'auto'
    });
    setDragOver(false);
    setLoading(false);
    setPreview(null);
    setConflicts([]);
    setImportSource('file');
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileSelect = async (file) => {
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      toast.error('Por favor, selecione um arquivo JSON válido');
      return;
    }

    setLoading(true);
    
    try {
      const text = await file.text();
      const flowData = JSON.parse(text);
      
      // Validar estrutura do fluxo
      if (!validateFlowStructure(flowData)) {
        toast.error('Arquivo não contém uma estrutura de fluxo válida');
        return;
      }

      setImportData(prev => ({
        ...prev,
        file,
        flowData
      }));

      generatePreview(flowData);
      detectConflicts(flowData);
      
    } catch (error) {
      toast.error('Erro ao ler o arquivo: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const validateFlowStructure = (data) => {
    return (
      data &&
      typeof data === 'object' &&
      Array.isArray(data.nodes) &&
      Array.isArray(data.edges) &&
      data.nodes.length > 0
    );
  };

  const generatePreview = (flowData) => {
    if (!flowData) {
      console.error('generatePreview: flowData é null ou undefined');
      setPreview(null);
      return;
    }

    console.log('generatePreview chamado com:', flowData);
    
    const nodes = flowData.nodes || [];
    const edges = flowData.edges || [];
    const nodeTypes = {};
    
    nodes.forEach(node => {
      const type = node?.type || 'unknown';
      nodeTypes[type] = (nodeTypes[type] || 0) + 1;
    });

    const preview = {
      name: flowData.name || 'Fluxo Importado',
      description: flowData.description || 'Sem descrição',
      nodeCount: nodes.length,
      edgeCount: edges.length,
      nodeTypes,
      variables: flowData.variables || {},
      createdAt: flowData.createdAt || new Date().toISOString()
    };

    console.log('Preview gerado:', preview);
    setPreview(preview);
  };

  const detectConflicts = (flowData) => {
    if (!currentFlow || importData.mode === 'replace') {
      setConflicts([]);
      return;
    }

    const detectedConflicts = [];

    // Verificar conflitos de IDs de nodes
    const currentNodeIds = new Set(currentFlow.nodes.map(n => n.id));
    const importNodeIds = flowData.nodes.filter(n => currentNodeIds.has(n.id));
    
    if (importNodeIds.length > 0) {
      detectedConflicts.push({
        type: 'node_ids',
        severity: 'warning',
        message: `${importNodeIds.length} nodes têm IDs conflitantes`,
        items: importNodeIds.map(n => n.id)
      });
    }

    // Verificar conflitos de variáveis
    const currentVars = Object.keys(currentFlow.variables || {});
    const importVars = Object.keys(flowData.variables || {});
    const conflictingVars = importVars.filter(v => currentVars.includes(v));
    
    if (conflictingVars.length > 0) {
      detectedConflicts.push({
        type: 'variables',
        severity: 'info',
        message: `${conflictingVars.length} variáveis já existem`,
        items: conflictingVars
      });
    }

    setConflicts(detectedConflicts);
  };

  const handleExistingFlowSelect = async (flow) => {
    if (!flow || !flow.id) {
      toast.error('Fluxo inválido selecionado');
      return;
    }

    setLoading(true);
    try {
      // Buscar dados completos do fluxo (nodes, edges, variables)
      const response = await api.get(`/flowbuilder/flow/${flow.id}`);
      const fullFlowData = response.data;
      
      console.log('Dados do fluxo recebidos:', fullFlowData);
      console.log('fullFlowData.flow:', fullFlowData.flow);
      console.log('fullFlowData.flow?.nodes:', fullFlowData.flow?.nodes);
      console.log('fullFlowData.flow?.connections:', fullFlowData.flow?.connections);
      
      // A estrutura da resposta é:
      // {
      //   id: ...,
      //   name: ...,
      //   active: ...,
      //   flow: { nodes: [...], connections: [...] },
      //   variables: {...}
      // }
      
      // Verificar se flow existe e tem a estrutura correta
      if (!fullFlowData.flow) {
        console.warn('fullFlowData.flow é null ou undefined');
        toast.warning('O fluxo selecionado não possui dados de nodes/edges');
      }
      
      // Converter para o formato esperado pelo modal
      const nodes = fullFlowData.flow?.nodes || [];
      const connections = fullFlowData.flow?.connections || [];
      
      const flowData = {
        id: fullFlowData.id,
        name: fullFlowData.name || flow.name || 'Fluxo sem nome',
        nodes: Array.isArray(nodes) ? nodes : [],
        edges: Array.isArray(connections) ? connections.map(conn => ({
          id: conn.id,
          source: conn.source,
          target: conn.target,
          sourceHandle: conn.sourceHandle,
          targetHandle: conn.targetHandle,
          type: 'custom',
          animated: true
        })) : [],
        variables: fullFlowData.variables || {},
        description: `Fluxo importado: ${fullFlowData.name || flow.name || 'Fluxo sem nome'}`
      };

      console.log('FlowData processado:', flowData);
      console.log('Nodes:', flowData.nodes.length);
      console.log('Edges:', flowData.edges.length);
      
      if (flowData.nodes.length === 0) {
        console.warn('Nenhum node encontrado no fluxo!');
        toast.warning('O fluxo selecionado não possui nodes. Ele pode estar vazio.');
      }

      setImportData(prev => ({
        ...prev,
        selectedFlow: flow,
        flowData: flowData
      }));

      generatePreview(flowData);
      detectConflicts(flowData);
    } catch (error) {
      console.error('Erro ao buscar dados do fluxo:', error);
      console.error('Erro completo:', error.response?.data || error.message);
      toast.error('Erro ao carregar dados do fluxo selecionado');
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!importData.flowData) {
      toast.error('Nenhum fluxo selecionado para importação');
      return;
    }

    setLoading(true);

    try {
      const importConfig = {
        mode: importData.mode,
        preserveIds: importData.preserveIds,
        resolveConflicts: importData.resolveConflicts,
        flowData: importData.flowData
      };

      await onImport(importConfig);
      
      toast.success('Fluxo importado com sucesso!');
      handleClose();
      
    } catch (error) {
      toast.error('Erro ao importar fluxo: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (handleCloseModal) {
      handleCloseModal();
    }
  };

  const getSeverityIcon = (severity) => {
    const iconStyle = { fontSize: '20px' };
    switch (severity) {
      case 'error': return <FiAlertCircle style={{ ...iconStyle, color: '#ef4444' }} />;
      case 'warning': return <FiAlertTriangle style={{ ...iconStyle, color: '#f59e0b' }} />;
      case 'info': return <FiInfo style={{ ...iconStyle, color: theme.palette.primary.main }} />;
      default: return <FiCheckCircle style={{ ...iconStyle, color: '#10b981' }} />;
    }
  };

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
            <FiDownload style={{ fontSize: '24px', color: nodeCategoryColor }} />
            Importar Fluxo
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
        {loading && <LinearProgress style={{ marginBottom: 16 }} />}

        {/* Fonte de Importação */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Fonte de Importação
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper 
                className={`${classes.importOption} ${importSource === 'file' ? 'selected' : ''}`}
                onClick={() => setImportSource('file')}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <FiUpload style={{ fontSize: '20px', color: nodeCategoryColor }} />
                  <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Arquivo JSON
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                  Importar de um arquivo JSON exportado
                </Typography>
              </Paper>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Paper 
                className={`${classes.importOption} ${importSource === 'existing' ? 'selected' : ''}`}
                onClick={() => setImportSource('existing')}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <FiCopy style={{ fontSize: '20px', color: nodeCategoryColor }} />
                  <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Fluxo Existente
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                  Copiar de um fluxo já criado
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

        {/* Upload de Arquivo */}
        {importSource === 'file' && (
          <Box className={classes.section}>
            <Typography className={classes.sectionTitle}>
              Selecionar Arquivo
            </Typography>

            <Box
              className={`${classes.uploadArea} ${dragOver ? 'dragover' : ''}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => document.getElementById('file-input').click()}
            >
              <FiUpload style={{ fontSize: 48, color: darkMode ? 'rgba(255, 255, 255, 0.3)' : '#ccc', marginBottom: 16 }} />
              <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                {importData.file ? importData.file.name : 'Arraste um arquivo JSON ou clique para selecionar'}
              </Typography>
              <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                Formatos suportados: .json
              </Typography>
              
              <input
                id="file-input"
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={(e) => handleFileSelect(e.target.files[0])}
              />
            </Box>
          </Box>
        )}

        {/* Seleção de Fluxo Existente */}
        {importSource === 'existing' && (
          <Box className={classes.section}>
            <Typography className={classes.sectionTitle}>
              Selecionar Fluxo
            </Typography>

            {flows.length === 0 ? (
              <Alert severity="info" style={{ marginTop: 16 }}>
                <AlertTitle>Nenhum fluxo disponível</AlertTitle>
                Não há outros fluxos disponíveis para importação. Crie um novo fluxo ou importe de um arquivo JSON.
              </Alert>
            ) : (
              <FormControl fullWidth variant="outlined">
                <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Fluxo</InputLabel>
                <Select
                  value={importData.selectedFlow?.id || ''}
                  onChange={(e) => {
                    const flow = flows.find(f => f.id === e.target.value);
                    if (flow) {
                      handleExistingFlowSelect(flow);
                    }
                  }}
                  label="Fluxo"
                  style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                  disabled={loading}
                >
                  {flows.map((flow) => (
                    <MenuItem key={flow.id} value={flow.id} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                      {flow.name} {flow.active !== undefined && (flow.active ? '(Ativo)' : '(Desativado)')}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
          </Box>
        )}

        {/* Modo de Importação */}
        {importData.flowData && (
          <>
            <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />
            <Box className={classes.section}>
              <Typography className={classes.sectionTitle}>
                Modo de Importação
              </Typography>

              <Grid container spacing={2}>
                {IMPORT_MODES.map((mode) => {
                  const IconComponent = mode.icon;
                  return (
                    <Grid item xs={12} md={4} key={mode.value}>
                      <Paper 
                        className={`${classes.importOption} ${importData.mode === mode.value ? 'selected' : ''}`}
                        onClick={() => setImportData(prev => ({ ...prev, mode: mode.value }))}
                      >
                        <Box display="flex" alignItems="center" gap={1} mb={1}>
                          <IconComponent style={{ fontSize: '20px', color: nodeCategoryColor }} />
                          <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                            {mode.label}
                          </Typography>
                        </Box>
                        <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                          {mode.description}
                        </Typography>
                      </Paper>
                    </Grid>
                  );
                })}
              </Grid>
            </Box>
          </>
        )}

        {/* Preview do Fluxo */}
        {preview && (
          <>
            <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />
            <Box className={classes.section}>
              <Typography className={classes.sectionTitle}>
                Preview do Fluxo
              </Typography>

              <Box className={classes.flowPreview}>
                <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  {preview.name}
                </Typography>
                
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} gutterBottom>
                  {preview.description}
                </Typography>

                <Grid container spacing={2} style={{ marginTop: 8 }}>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                      <strong>Nodes:</strong> {preview.nodeCount}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                      <strong>Conexões:</strong> {preview.edgeCount}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                      <strong>Variáveis:</strong> {Object.keys(preview.variables).length}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                      <strong>Tipos:</strong> {Object.keys(preview.nodeTypes).length}
                    </Typography>
                  </Grid>
                </Grid>

                {/* Tipos de Nodes */}
                <Box mt={2}>
                  <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Tipos de Nodes:
                  </Typography>
                  <Box display="flex" flexWrap="wrap" gap={1}>
                    {Object.entries(preview.nodeTypes).map(([type, count]) => (
                      <Chip 
                        key={type} 
                        label={`${type} (${count})`} 
                        size="small" 
                        variant="outlined" 
                      />
                    ))}
                  </Box>
                </Box>
              </Box>
            </Box>
          </>
        )}

        {/* Conflitos */}
        {conflicts.length > 0 && (
          <>
            <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />
            <Box className={classes.section}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <FiAlertTriangle style={{ fontSize: '20px', color: '#f59e0b' }} />
                    <Typography className={classes.sectionTitle} style={{ margin: 0 }}>
                      Conflitos Detectados
                    </Typography>
                    <Chip 
                      label={conflicts.length} 
                      size="small" 
                      style={{ 
                        backgroundColor: darkMode ? 'rgba(245, 158, 11, 0.2)' : '#fff3cd',
                        color: darkMode ? '#fbbf24' : '#856404'
                      }}
                    />
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <Box width="100%">
                    {conflicts.map((conflict, index) => (
                      <Alert 
                        key={index} 
                        severity={conflict.severity} 
                        style={{ marginBottom: 8 }}
                      >
                        <AlertTitle>{conflict.message}</AlertTitle>
                        {conflict.items.length > 0 && (
                          <Typography variant="body2">
                            Itens: {conflict.items.join(', ')}
                          </Typography>
                        )}
                      </Alert>
                    ))}
                  </Box>
                </AccordionDetails>
              </Accordion>
            </Box>
          </>
        )}

        {/* Opções Avançadas */}
        {importData.flowData && (
          <>
            <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />
            <Box className={classes.section}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Typography className={classes.sectionTitle} style={{ margin: 0 }}>
                    Opções Avançadas
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Box width="100%">
                    <FormControlLabel
                      control={
                        <Switch
                          checked={importData.preserveIds}
                          onChange={(e) => setImportData(prev => ({ 
                            ...prev, 
                            preserveIds: e.target.checked 
                          }))}
                        />
                      }
                      label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Preservar IDs originais dos nodes</span>}
                    />
                    
                    <FormControl fullWidth style={{ marginTop: 16 }}>
                      <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Resolução de Conflitos</InputLabel>
                      <Select
                        value={importData.resolveConflicts}
                        onChange={(e) => setImportData(prev => ({ 
                          ...prev, 
                          resolveConflicts: e.target.value 
                        }))}
                        label="Resolução de Conflitos"
                        style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                      >
                        <MenuItem value="auto">Automática</MenuItem>
                        <MenuItem value="skip">Pular conflitos</MenuItem>
                        <MenuItem value="overwrite">Sobrescrever</MenuItem>
                        <MenuItem value="rename">Renomear</MenuItem>
                      </Select>
                    </FormControl>
                  </Box>
                </AccordionDetails>
              </Accordion>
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
          onClick={handleImport} 
          variant="contained"
          disabled={!importData.flowData || loading}
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            opacity: (!importData.flowData || loading) ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (!loading && importData.flowData) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
          startIcon={loading ? null : <FiDownload style={{ fontSize: '18px' }} />}
        >
          {loading ? 'Importando...' : 'Importar Fluxo'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}