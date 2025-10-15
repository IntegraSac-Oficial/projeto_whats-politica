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
  Close,
  CloudUpload,
  GetApp,
  Visibility,
  ExpandMore,
  CheckCircle,
  Error,
  Warning,
  Info,
  FileCopy,
  Merge,
  SwapHoriz,
  Add
} from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';
import { toast } from 'react-toastify';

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
  uploadArea: {
    border: '2px dashed #ccc',
    borderRadius: 8,
    padding: theme.spacing(4),
    textAlign: 'center',
    cursor: 'pointer',
    transition: 'all 0.2s',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: '#f5f5f5'
    },
    '&.dragover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.primary.light + '20'
    }
  },
  flowPreview: {
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0',
    marginBottom: theme.spacing(2)
  },
  nodeItem: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    padding: theme.spacing(1),
    backgroundColor: 'white',
    borderRadius: 4,
    border: '1px solid #e0e0e0',
    marginBottom: theme.spacing(1)
  },
  importOption: {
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
  conflictItem: {
    padding: theme.spacing(1),
    backgroundColor: '#fff3cd',
    borderRadius: 4,
    border: '1px solid #ffeaa7',
    marginBottom: theme.spacing(1)
  },
  accordion: {
    marginBottom: theme.spacing(2),
    '&:before': {
      display: 'none'
    }
  }
}));

const IMPORT_MODES = [
  {
    value: 'merge',
    label: 'Mesclar',
    icon: Merge,
    description: 'Adiciona os nodes do fluxo importado ao fluxo atual'
  },
  {
    value: 'replace',
    label: 'Substituir',
    icon: SwapHoriz,
    description: 'Substitui completamente o fluxo atual pelo importado'
  },
  {
    value: 'copy',
    label: 'Criar Cópia',
    icon: FileCopy,
    description: 'Cria um novo fluxo com base no arquivo importado'
  }
];

export default function FlowBuildImportFlowModal({
  open,
  close,
  onImport,
  currentFlow,
  flows = []
}) {
  const classes = useStyles();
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
    const nodeTypes = {};
    flowData.nodes.forEach(node => {
      const type = node.type || 'unknown';
      nodeTypes[type] = (nodeTypes[type] || 0) + 1;
    });

    setPreview({
      name: flowData.name || 'Fluxo Importado',
      description: flowData.description || 'Sem descrição',
      nodeCount: flowData.nodes.length,
      edgeCount: flowData.edges.length,
      nodeTypes,
      variables: flowData.variables || {},
      createdAt: flowData.createdAt || new Date().toISOString()
    });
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

  const handleExistingFlowSelect = (flow) => {
    setImportData(prev => ({
      ...prev,
      selectedFlow: flow,
      flowData: flow
    }));

    generatePreview(flow);
    detectConflicts(flow);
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
      close();
      
    } catch (error) {
      toast.error('Erro ao importar fluxo: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    close();
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'error': return <Error color="error" />;
      case 'warning': return <Warning color="warning" />;
      case 'info': return <Info color="primary" />;
      default: return <CheckCircle color="success" />;
    }
  };

  return (
    <Dialog 
      open={open} 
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
          <GetApp color="primary" />
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            Importar Fluxo
          </Typography>
        </div>
        <IconButton onClick={handleClose} size="small">
          <Close />
        </IconButton>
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
                  <CloudUpload color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Arquivo JSON
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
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
                  <FileCopy color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Fluxo Existente
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Copiar de um fluxo já criado
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        <Divider />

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
              <CloudUpload style={{ fontSize: 48, color: '#ccc', marginBottom: 16 }} />
              <Typography variant="h6" gutterBottom>
                {importData.file ? importData.file.name : 'Arraste um arquivo JSON ou clique para selecionar'}
              </Typography>
              <Typography variant="body2" color="textSecondary">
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

            <FormControl fullWidth variant="outlined">
              <InputLabel>Fluxo</InputLabel>
              <Select
                value={importData.selectedFlow?.id || ''}
                onChange={(e) => {
                  const flow = flows.find(f => f.id === e.target.value);
                  handleExistingFlowSelect(flow);
                }}
                label="Fluxo"
              >
                {flows.map((flow) => (
                  <MenuItem key={flow.id} value={flow.id}>
                    {flow.name} ({flow.nodes?.length || 0} nodes)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        )}

        {/* Modo de Importação */}
        {importData.flowData && (
          <>
            <Divider />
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
                          <IconComponent color="primary" />
                          <Typography variant="subtitle2" fontWeight="bold">
                            {mode.label}
                          </Typography>
                        </Box>
                        <Typography variant="body2" color="textSecondary">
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
            <Divider />
            <Box className={classes.section}>
              <Typography className={classes.sectionTitle}>
                Preview do Fluxo
              </Typography>

              <Box className={classes.flowPreview}>
                <Typography variant="h6" gutterBottom>
                  {preview.name}
                </Typography>
                
                <Typography variant="body2" color="textSecondary" gutterBottom>
                  {preview.description}
                </Typography>

                <Grid container spacing={2} style={{ marginTop: 8 }}>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2">
                      <strong>Nodes:</strong> {preview.nodeCount}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2">
                      <strong>Conexões:</strong> {preview.edgeCount}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2">
                      <strong>Variáveis:</strong> {Object.keys(preview.variables).length}
                    </Typography>
                  </Grid>
                  <Grid item xs={6} md={3}>
                    <Typography variant="body2">
                      <strong>Tipos:</strong> {Object.keys(preview.nodeTypes).length}
                    </Typography>
                  </Grid>
                </Grid>

                {/* Tipos de Nodes */}
                <Box mt={2}>
                  <Typography variant="subtitle2" gutterBottom>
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
            <Divider />
            <Box className={classes.section}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Warning color="warning" />
                    <Typography className={classes.sectionTitle} style={{ margin: 0 }}>
                      Conflitos Detectados
                    </Typography>
                    <Chip 
                      label={conflicts.length} 
                      size="small" 
                      color="warning" 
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
            <Divider />
            <Box className={classes.section}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<ExpandMore />}>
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
                      label="Preservar IDs originais dos nodes"
                    />
                    
                    <FormControl fullWidth style={{ marginTop: 16 }}>
                      <InputLabel>Resolução de Conflitos</InputLabel>
                      <Select
                        value={importData.resolveConflicts}
                        onChange={(e) => setImportData(prev => ({ 
                          ...prev, 
                          resolveConflicts: e.target.value 
                        }))}
                        label="Resolução de Conflitos"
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

      <DialogActions style={{ padding: '16px 24px' }}>
        <Button onClick={handleClose} color="primary">
          Cancelar
        </Button>
        <Button 
          onClick={handleImport} 
          color="primary" 
          variant="contained"
          disabled={!importData.flowData || loading}
          startIcon={loading ? null : <GetApp />}
        >
          {loading ? 'Importando...' : 'Importar Fluxo'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}