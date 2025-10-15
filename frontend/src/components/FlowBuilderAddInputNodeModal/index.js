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
  ButtonGroup,
  Slider
} from '@material-ui/core';
import {
  Close,
  Add,
  Delete,
  Input,
  TextFields,
  ExpandMore,
  Phone,
  Email,
  DateRange,
  AttachMoney,
  FormatListNumbered,
  CheckBox,
  RadioButtonChecked,
  CloudUpload,
  Visibility,
  Settings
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
  inputTypeCard: {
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
  validationRow: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(1),
    backgroundColor: '#f8f9fa',
    borderRadius: 4,
    border: '1px solid #e0e0e0'
  },
  previewBox: {
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0'
  },
  optionItem: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(1),
    backgroundColor: 'white',
    borderRadius: 4,
    border: '1px solid #e0e0e0'
  },
  accordion: {
    marginBottom: theme.spacing(2),
    '&:before': {
      display: 'none'
    }
  }
}));

const INPUT_TYPES = [
  { 
    value: 'text', 
    label: 'Texto', 
    icon: TextFields, 
    description: 'Campo de texto livre',
    validations: ['required', 'minLength', 'maxLength', 'pattern']
  },
  { 
    value: 'number', 
    label: 'Número', 
    icon: FormatListNumbered, 
    description: 'Campo numérico',
    validations: ['required', 'min', 'max', 'integer']
  },
  { 
    value: 'email', 
    label: 'Email', 
    icon: Email, 
    description: 'Campo de email com validação',
    validations: ['required', 'email']
  },
  { 
    value: 'phone', 
    label: 'Telefone', 
    icon: Phone, 
    description: 'Campo de telefone com máscara',
    validations: ['required', 'phone']
  },
  { 
    value: 'date', 
    label: 'Data', 
    icon: DateRange, 
    description: 'Seletor de data',
    validations: ['required', 'minDate', 'maxDate']
  },
  { 
    value: 'currency', 
    label: 'Moeda', 
    icon: AttachMoney, 
    description: 'Campo monetário formatado',
    validations: ['required', 'min', 'max']
  },
  { 
    value: 'select', 
    label: 'Seleção', 
    icon: RadioButtonChecked, 
    description: 'Lista de opções (uma escolha)',
    validations: ['required']
  },
  { 
    value: 'multiselect', 
    label: 'Múltipla Seleção', 
    icon: CheckBox, 
    description: 'Lista de opções (múltiplas escolhas)',
    validations: ['required', 'minItems', 'maxItems']
  },
  { 
    value: 'file', 
    label: 'Arquivo', 
    icon: CloudUpload, 
    description: 'Upload de arquivo',
    validations: ['required', 'fileType', 'maxSize']
  }
];

const VALIDATION_TYPES = {
  required: { label: 'Obrigatório', type: 'boolean' },
  minLength: { label: 'Comprimento mínimo', type: 'number' },
  maxLength: { label: 'Comprimento máximo', type: 'number' },
  pattern: { label: 'Padrão (regex)', type: 'text' },
  min: { label: 'Valor mínimo', type: 'number' },
  max: { label: 'Valor máximo', type: 'number' },
  integer: { label: 'Apenas números inteiros', type: 'boolean' },
  email: { label: 'Formato de email válido', type: 'boolean' },
  phone: { label: 'Formato de telefone válido', type: 'boolean' },
  minDate: { label: 'Data mínima', type: 'date' },
  maxDate: { label: 'Data máxima', type: 'date' },
  minItems: { label: 'Mínimo de itens', type: 'number' },
  maxItems: { label: 'Máximo de itens', type: 'number' },
  fileType: { label: 'Tipos de arquivo permitidos', type: 'text' },
  maxSize: { label: 'Tamanho máximo (MB)', type: 'number' }
};

export default function FlowBuilderAddInputNodeModal({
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
    inputType: 'text',
    label: '',
    placeholder: '',
    helpText: '',
    variableName: '',
    defaultValue: '',
    validations: [],
    options: [],
    required: true,
    description: '',
    ...data
  });

  const [newValidation, setNewValidation] = useState({
    type: '',
    value: ''
  });

  const [newOption, setNewOption] = useState({
    label: '',
    value: '',
    description: ''
  });

  useEffect(() => {
    if (data) {
      setNodeData({
        name: data.name || '',
        inputType: data.inputType || 'text',
        label: data.label || '',
        placeholder: data.placeholder || '',
        helpText: data.helpText || '',
        variableName: data.variableName || '',
        defaultValue: data.defaultValue || '',
        validations: data.validations || [],
        options: data.options || [],
        required: data.required !== undefined ? data.required : true,
        description: data.description || '',
        ...data
      });
    }
  }, [data]);

  const handleInputTypeChange = (inputType) => {
    setNodeData(prev => ({
      ...prev,
      inputType,
      validations: [],
      options: ['select', 'multiselect'].includes(inputType) ? prev.options : []
    }));
  };

  const handleAddValidation = () => {
    if (newValidation.type) {
      const validation = {
        type: newValidation.type,
        value: newValidation.value,
        id: Date.now()
      };
      
      setNodeData(prev => ({
        ...prev,
        validations: [...prev.validations, validation]
      }));
      
      setNewValidation({ type: '', value: '' });
    }
  };

  const handleRemoveValidation = (index) => {
    setNodeData(prev => ({
      ...prev,
      validations: prev.validations.filter((_, i) => i !== index)
    }));
  };

  const handleAddOption = () => {
    if (newOption.label && newOption.value) {
      const option = {
        ...newOption,
        id: Date.now()
      };
      
      setNodeData(prev => ({
        ...prev,
        options: [...prev.options, option]
      }));
      
      setNewOption({ label: '', value: '', description: '' });
    }
  };

  const handleRemoveOption = (index) => {
    setNodeData(prev => ({
      ...prev,
      options: prev.options.filter((_, i) => i !== index)
    }));
  };

  const getAvailableValidations = () => {
    const selectedType = INPUT_TYPES.find(type => type.value === nodeData.inputType);
    return selectedType ? selectedType.validations : [];
  };

  const handleSave = () => {
    const saveData = {
      ...nodeData,
      type: 'input',
      id: data?.id || `input_${Date.now()}`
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

  const selectedInputType = INPUT_TYPES.find(type => type.value === nodeData.inputType);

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
          <Input color="primary" />
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {data?.id ? 'Editar Campo de Entrada' : 'Configurar Campo de Entrada'}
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
            <Grid item xs={12} md={6}>
              <TextField
                label="Nome do Node"
                value={nodeData.name}
                onChange={(e) => setNodeData(prev => ({ ...prev, name: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                label="Nome da Variável"
                value={nodeData.variableName}
                onChange={(e) => setNodeData(prev => ({ ...prev, variableName: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Ex: nome_usuario"
                helperText="Nome da variável onde o valor será armazenado"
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
                placeholder="Descreva o propósito deste campo de entrada..."
              />
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Tipo de Input */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Tipo de Campo
          </Typography>

          <Grid container spacing={2}>
            {INPUT_TYPES.map((inputType) => {
              const IconComponent = inputType.icon;
              return (
                <Grid item xs={12} sm={6} md={4} key={inputType.value}>
                  <Paper 
                    className={`${classes.inputTypeCard} ${nodeData.inputType === inputType.value ? 'selected' : ''}`}
                    onClick={() => handleInputTypeChange(inputType.value)}
                  >
                    <Box display="flex" alignItems="center" gap={1} mb={1}>
                      <IconComponent color="primary" />
                      <Typography variant="subtitle2" fontWeight="bold">
                        {inputType.label}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color="textSecondary">
                      {inputType.description}
                    </Typography>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        </Box>

        <Divider />

        {/* Configurações do Campo */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Configurações do Campo
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                label="Rótulo do Campo"
                value={nodeData.label}
                onChange={(e) => setNodeData(prev => ({ ...prev, label: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Ex: Digite seu nome"
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                label="Placeholder"
                value={nodeData.placeholder}
                onChange={(e) => setNodeData(prev => ({ ...prev, placeholder: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Ex: João Silva"
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                label="Texto de Ajuda"
                value={nodeData.helpText}
                onChange={(e) => setNodeData(prev => ({ ...prev, helpText: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Informação adicional para o usuário"
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                label="Valor Padrão"
                value={nodeData.defaultValue}
                onChange={(e) => setNodeData(prev => ({ ...prev, defaultValue: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Valor inicial do campo"
              />
            </Grid>
          </Grid>
        </Box>

        {/* Opções (para select e multiselect) */}
        {['select', 'multiselect'].includes(nodeData.inputType) && (
          <>
            <Divider />
            <Box className={classes.section}>
              <Typography className={classes.sectionTitle}>
                Opções de Seleção
              </Typography>

              {/* Lista de Opções Existentes */}
              {nodeData.options.length > 0 && (
                <Paper variant="outlined" style={{ marginBottom: 16 }}>
                  <List dense>
                    {nodeData.options.map((option, index) => (
                      <ListItem key={index} divider>
                        <ListItemText
                          primary={option.label}
                          secondary={
                            <Box>
                              <Typography variant="caption" color="textSecondary">
                                Valor: {option.value}
                              </Typography>
                              {option.description && (
                                <Typography variant="caption" color="textSecondary" display="block">
                                  {option.description}
                                </Typography>
                              )}
                            </Box>
                          }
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
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Rótulo"
                      value={newOption.label}
                      onChange={(e) => setNewOption(prev => ({ ...prev, label: e.target.value }))}
                      fullWidth
                      variant="outlined"
                      size="small"
                      placeholder="Ex: Opção 1"
                    />
                  </Grid>
                  
                  <Grid item xs={12} md={4}>
                    <TextField
                      label="Valor"
                      value={newOption.value}
                      onChange={(e) => setNewOption(prev => ({ ...prev, value: e.target.value }))}
                      fullWidth
                      variant="outlined"
                      size="small"
                      placeholder="Ex: opcao_1"
                    />
                  </Grid>
                  
                  <Grid item xs={12} md={4}>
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
                  style={{ marginTop: 8 }}
                  disabled={!newOption.label || !newOption.value}
                >
                  Adicionar Opção
                </Button>
              </Paper>
            </Box>
          </>
        )}

        {/* Validações */}
        <Divider />
        <Box className={classes.section}>
          <Accordion className={classes.accordion}>
            <AccordionSummary expandIcon={<ExpandMore />}>
              <Box display="flex" alignItems="center" gap={1}>
                <Settings color="primary" />
                <Typography className={classes.sectionTitle} style={{ margin: 0 }}>
                  Validações
                </Typography>
                <Chip 
                  label={nodeData.validations.length} 
                  size="small" 
                  color="primary" 
                />
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Box width="100%">
                {/* Lista de Validações Existentes */}
                {nodeData.validations.length > 0 && (
                  <TableContainer component={Paper} variant="outlined" style={{ marginBottom: 16 }}>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Tipo de Validação</TableCell>
                          <TableCell>Valor</TableCell>
                          <TableCell width={50}>Ações</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {nodeData.validations.map((validation, index) => (
                          <TableRow key={index}>
                            <TableCell>
                              {VALIDATION_TYPES[validation.type]?.label || validation.type}
                            </TableCell>
                            <TableCell>
                              {VALIDATION_TYPES[validation.type]?.type === 'boolean' 
                                ? (validation.value ? 'Sim' : 'Não')
                                : validation.value || '-'
                              }
                            </TableCell>
                            <TableCell>
                              <IconButton 
                                size="small" 
                                onClick={() => handleRemoveValidation(index)}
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

                {/* Adicionar Nova Validação */}
                <Paper variant="outlined" style={{ padding: 16 }}>
                  <Typography variant="subtitle2" style={{ marginBottom: 12 }}>
                    Adicionar Validação
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth variant="outlined" size="small">
                        <InputLabel>Tipo de Validação</InputLabel>
                        <Select
                          value={newValidation.type}
                          onChange={(e) => setNewValidation(prev => ({ ...prev, type: e.target.value }))}
                          label="Tipo de Validação"
                        >
                          {getAvailableValidations().map((validationType) => (
                            <MenuItem key={validationType} value={validationType}>
                              {VALIDATION_TYPES[validationType]?.label || validationType}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    
                    <Grid item xs={12} md={6}>
                      {newValidation.type && VALIDATION_TYPES[newValidation.type]?.type !== 'boolean' && (
                        <TextField
                          label="Valor"
                          type={VALIDATION_TYPES[newValidation.type]?.type === 'number' ? 'number' : 'text'}
                          value={newValidation.value}
                          onChange={(e) => setNewValidation(prev => ({ ...prev, value: e.target.value }))}
                          fullWidth
                          variant="outlined"
                          size="small"
                          placeholder="Digite o valor da validação"
                        />
                      )}
                    </Grid>
                  </Grid>
                  
                  <Button
                    onClick={handleAddValidation}
                    startIcon={<Add />}
                    variant="outlined"
                    style={{ marginTop: 8 }}
                    disabled={!newValidation.type}
                  >
                    Adicionar Validação
                  </Button>
                </Paper>
              </Box>
            </AccordionDetails>
          </Accordion>
        </Box>

        {/* Preview */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Preview do Campo
          </Typography>
          
          <Box className={classes.previewBox}>
            <Typography variant="body2" fontWeight="bold" gutterBottom>
              {nodeData.label || 'Rótulo do Campo'}
            </Typography>
            
            <Box mb={1} p={1} border="1px solid #ccc" borderRadius={1} bgcolor="white">
              <Typography variant="body2" color="textSecondary">
                {nodeData.placeholder || 'Placeholder do campo...'}
              </Typography>
            </Box>
            
            {nodeData.helpText && (
              <Typography variant="caption" color="textSecondary" display="block" mb={1}>
                {nodeData.helpText}
              </Typography>
            )}
            
            <Box mt={2}>
              <Typography variant="body2" fontWeight="bold">
                Configurações:
              </Typography>
              <Typography variant="body2">
                • Tipo: {selectedInputType?.label}
              </Typography>
              <Typography variant="body2">
                • Variável: {nodeData.variableName || 'Não definida'}
              </Typography>
              <Typography variant="body2">
                • Validações: {nodeData.validations.length}
              </Typography>
              {['select', 'multiselect'].includes(nodeData.inputType) && (
                <Typography variant="body2">
                  • Opções: {nodeData.options.length}
                </Typography>
              )}
            </Box>
          </Box>
        </Box>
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
            !nodeData.variableName || 
            !nodeData.label ||
            (['select', 'multiselect'].includes(nodeData.inputType) && nodeData.options.length === 0)
          }
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}